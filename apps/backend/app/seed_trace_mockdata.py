from __future__ import annotations

import argparse
import json
from datetime import UTC, date, datetime
from pathlib import Path
from typing import Any

from sqlalchemy import delete, update
from sqlalchemy.dialects.postgresql import insert

from app.core.config import get_settings
from app.db.schema import (
    ledger_anchors,
    products,
    qr_records,
    trace_activation_attempts,
    trace_batches,
    trace_documents,
    trace_events,
    trace_units,
)
from app.db.session import get_engine
from app.modules.trace import SCHEMA_VERSION, _digest, _secret_normalized, sha256_json

SEED_DIR = Path(__file__).resolve().parent / "seed"
TRACE_MOCKDATA_FILE = SEED_DIR / "petal_pack_trace_mockdata.json"

DEPRECATED_FORBIDDEN_TERMS = (
    "cánh sen sấy tạo hình búp",
    "cánh sen tạo hình búp",
    "trà xanh thái nguyên",
    "shan tuyết",
)


def _parse_dt(raw: str | None) -> datetime | None:
    if not raw:
        return None
    return datetime.fromisoformat(raw.replace("Z", "+00:00")).astimezone(UTC)


def _parse_date(raw: str | None) -> date | None:
    if not raw:
        return None
    return date.fromisoformat(raw)


def load_and_validate_trace_mockdata(path: Path = TRACE_MOCKDATA_FILE) -> dict[str, Any]:
    payload: dict[str, Any] = json.loads(path.read_text(encoding="utf-8"))
    if payload.get("datasetId") != "senova-petal-pack-trace-mockdata":
        raise ValueError("Unexpected datasetId in petal_pack_trace_mockdata.json")

    serialized_lower = json.dumps(payload, ensure_ascii=False).lower()
    for forbidden in DEPRECATED_FORBIDDEN_TERMS:
        if forbidden in serialized_lower:
            raise ValueError(f"SSOT violation: forbidden deprecated term '{forbidden}' found in trace mockdata")

    batches = payload.get("batches")
    units = payload.get("units")
    if not isinstance(batches, list) or not batches:
        raise ValueError("batches must be a non-empty list")
    if not isinstance(units, list) or not units:
        raise ValueError("units must be a non-empty list")

    batches_by_code: dict[str, dict[str, Any]] = {}
    for batch in batches:
        code = str(batch["batchCode"])
        if code in batches_by_code:
            raise ValueError(f"Duplicate batchCode: {code}")
        if batch["productSlug"] != "petal-pack":
            raise ValueError(f"Batch {code} must target productSlug='petal-pack'")

        summary = batch["sourceSummary"]
        if summary.get("lotusRegion") != "An Giang":
            raise ValueError(f"Batch {code} must declare lotusRegion='An Giang'")
        if summary.get("teaRegion") != "Lâm Đồng":
            raise ValueError(f"Batch {code} must declare teaRegion='Lâm Đồng'")
        if "TP. Hồ Chí Minh" not in str(summary.get("facility", "")) or "TP. Hồ Chí Minh" not in str(
            summary.get("distributionRegion", "")
        ):
            raise ValueError(f"Batch {code} must declare craft & retail distribution in TP. Hồ Chí Minh")

        for ev in batch["events"]:
            expected_hash = sha256_json(ev["payload"])
            if ev["payloadHash"] != expected_hash:
                raise ValueError(
                    f"Event {ev['id']} in batch {code} has mismatched payloadHash: "
                    f"{ev['payloadHash']} != {expected_hash}"
                )

        sorted_events = sorted(batch["events"], key=lambda e: (e["occurredAt"], e["id"]))
        sorted_docs = sorted(batch["documents"], key=lambda d: d["sha256"])
        expected_batch_bundle = {
            "schemaVersion": SCHEMA_VERSION,
            "entity": {"type": "batch", "code": code, "revision": batch["anchor"]["revision"]},
            "unitState": None,
            "events": [
                {
                    "id": ev["id"],
                    "eventType": ev["eventType"],
                    "occurredAt": ev["occurredAt"],
                    "payloadHash": ev["payloadHash"],
                }
                for ev in sorted_events
            ],
            "documents": [{"documentType": doc["documentType"], "sha256": doc["sha256"]} for doc in sorted_docs],
            "previousRootHash": batch["anchor"].get("previousRootHash"),
        }
        expected_batch_root = sha256_json(expected_batch_bundle)
        if batch["anchor"]["rootHash"] != expected_batch_root:
            raise ValueError(f"Batch {code} rootHash mismatch: {batch['anchor']['rootHash']} != {expected_batch_root}")
        batches_by_code[code] = batch

    seen_public_codes: set[str] = set()
    for unit in units:
        pub = str(unit["publicCode"])
        if pub in seen_public_codes:
            raise ValueError(f"Duplicate unit publicCode: {pub}")
        seen_public_codes.add(pub)
        b_code = str(unit["batchCode"])
        if b_code not in batches_by_code:
            raise ValueError(f"Unit {pub} references unknown batchCode {b_code}")

        batch = batches_by_code[b_code]
        sorted_events = sorted(batch["events"], key=lambda e: (e["occurredAt"], e["id"]))
        sorted_docs = sorted(batch["documents"], key=lambda d: d["sha256"])
        expected_unit_bundle = {
            "schemaVersion": SCHEMA_VERSION,
            "entity": {"type": "unit", "code": pub, "revision": unit["anchor"]["revision"]},
            "unitState": {
                "status": unit["status"],
                "activatedAt": unit["activatedAt"],
                "batchCode": b_code,
            },
            "events": [
                {
                    "id": ev["id"],
                    "eventType": ev["eventType"],
                    "occurredAt": ev["occurredAt"],
                    "payloadHash": ev["payloadHash"],
                }
                for ev in sorted_events
            ],
            "documents": [{"documentType": doc["documentType"], "sha256": doc["sha256"]} for doc in sorted_docs],
            "previousRootHash": unit["anchor"].get("previousRootHash"),
        }
        expected_unit_root = sha256_json(expected_unit_bundle)
        if unit["anchor"]["rootHash"] != expected_unit_root:
            raise ValueError(f"Unit {pub} rootHash mismatch: {unit['anchor']['rootHash']} != {expected_unit_root}")

    return payload


def import_trace_mockdata(*, reset_activations: bool = False) -> dict[str, int]:
    settings = get_settings()
    counts = {
        "batches": 0,
        "events": 0,
        "documents": 0,
        "units": 0,
        "anchors": 0,
        "qrRecords": 0,
        "resetUnits": 0,
    }
    if not settings.enable_trace_simulation_seed and not reset_activations:
        return counts

    data = load_and_validate_trace_mockdata()
    pepper = settings.trace_secret_pepper
    now = datetime.now(UTC)
    batch_id_by_code: dict[str, str] = {}

    with get_engine().begin() as db:
        has_petal_product = (
            db.execute(
                products.select().with_only_columns(products.c.id).where(products.c.id == "petal-pack")
            ).scalar_one_or_none()
            is not None
        )
        product_fk = "petal-pack" if has_petal_product else None

        for batch in data["batches"]:
            stmt = (
                insert(trace_batches)
                .values(
                    id=batch["id"],
                    batch_code=batch["batchCode"],
                    product_slug=batch["productSlug"],
                    content_version=batch["contentVersion"],
                    status=batch["status"],
                    production_date=_parse_date(batch["productionDate"]),
                    packaged_at=_parse_dt(batch["packagedAt"]),
                    best_before=_parse_date(batch["bestBefore"]),
                    source_summary=batch["sourceSummary"],
                    public_visibility=bool(batch["publicVisibility"]),
                    revision=int(batch["revision"]),
                    version=int(batch["version"]),
                    recall_reason=batch.get("recallReason"),
                    public_message=batch.get("publicMessage"),
                    created_at=_parse_dt(batch["packagedAt"]) or now,
                    updated_at=now,
                )
                .on_conflict_do_nothing(index_elements=[trace_batches.c.batch_code])
                .returning(trace_batches.c.id)
            )
            inserted_batch = db.execute(stmt).scalar_one_or_none()
            if inserted_batch is not None:
                counts["batches"] += 1
                resolved_batch_id = str(inserted_batch)
            else:
                resolved_batch_id = str(
                    db.execute(
                        trace_batches.select()
                        .with_only_columns(trace_batches.c.id)
                        .where(trace_batches.c.batch_code == batch["batchCode"])
                    ).scalar_one()
                )
            batch_id_by_code[str(batch["batchCode"])] = resolved_batch_id

            for ev in batch["events"]:
                occ = _parse_dt(ev["occurredAt"]) or now
                ev_stmt = (
                    insert(trace_events)
                    .values(
                        id=ev["id"],
                        entity_type="batch",
                        entity_id=resolved_batch_id,
                        event_type=ev["eventType"],
                        status=ev["status"],
                        occurred_at=occ,
                        recorded_at=occ,
                        location_code=ev["locationCode"],
                        actor_org=ev["actorOrg"],
                        payload_json=ev["payload"],
                        payload_hash=ev["payloadHash"],
                        approved_at=occ,
                        created_at=occ,
                    )
                    .on_conflict_do_nothing(index_elements=[trace_events.c.id])
                    .returning(trace_events.c.id)
                )
                counts["events"] += int(db.execute(ev_stmt).first() is not None)

            for doc in batch["documents"]:
                issued = _parse_dt(doc["issuedAt"]) or now
                doc_stmt = (
                    insert(trace_documents)
                    .values(
                        id=doc["id"],
                        batch_id=resolved_batch_id,
                        document_type=doc["documentType"],
                        storage_key=doc["storageKey"],
                        sha256=doc["sha256"],
                        issued_by=doc["issuedBy"],
                        issued_at=issued,
                        visibility=doc["visibility"],
                        created_at=issued,
                    )
                    .on_conflict_do_nothing(index_elements=[trace_documents.c.id])
                    .returning(trace_documents.c.id)
                )
                counts["documents"] += int(db.execute(doc_stmt).first() is not None)

            anc = batch["anchor"]
            conf_at = _parse_dt(anc["confirmedAt"]) or now
            anc_stmt = (
                insert(ledger_anchors)
                .values(
                    id=anc["id"],
                    entity_type="batch",
                    entity_id=resolved_batch_id,
                    revision=int(anc["revision"]),
                    schema_version=anc["schemaVersion"],
                    root_hash=anc["rootHash"],
                    previous_root_hash=anc.get("previousRootHash"),
                    network=anc["network"],
                    transaction_id=anc["transactionId"],
                    block_number=anc["blockNumber"],
                    status=anc["status"],
                    submitted_at=conf_at,
                    confirmed_at=conf_at,
                    retry_count=0,
                    created_at=conf_at,
                    updated_at=conf_at,
                )
                .on_conflict_do_nothing(constraint="uq_ledger_anchor")
                .returning(ledger_anchors.c.id)
            )
            counts["anchors"] += int(db.execute(anc_stmt).first() is not None)

            qr_batch_stmt = (
                insert(qr_records)
                .values(
                    code=batch["batchCode"],
                    product_id=product_fk,
                    flow_type="batch-trace",
                    trace_batch_id=resolved_batch_id,
                    data={
                        "code": batch["batchCode"],
                        "productSlug": batch["productSlug"],
                        "batchCode": batch["batchCode"],
                        "contentVersion": batch["contentVersion"],
                        "flowType": "batch-trace",
                        "status": "active",
                        "traceUrl": f"/trace/{batch['batchCode']}",
                    },
                    created_at=now,
                    updated_at=now,
                )
                .on_conflict_do_nothing(index_elements=[qr_records.c.code])
                .returning(qr_records.c.code)
            )
            counts["qrRecords"] += int(db.execute(qr_batch_stmt).first() is not None)

        for unit in data["units"]:
            batch_id = batch_id_by_code[str(unit["batchCode"])]
            digest = _digest(_secret_normalized(str(unit["demoSecretCode"])), pepper)
            u_created = _parse_dt(unit["printedAt"]) or now
            u_stmt = (
                insert(trace_units)
                .values(
                    id=unit["id"],
                    batch_id=batch_id,
                    public_code=unit["publicCode"],
                    secret_digest=digest,
                    status=unit["status"],
                    risk_level=unit["riskLevel"],
                    risk_score=int(unit["riskScore"]),
                    scan_count=int(unit["scanCount"]),
                    unique_client_count=int(unit["uniqueClientCount"]),
                    printed_at=_parse_dt(unit.get("printedAt")),
                    packed_at=_parse_dt(unit.get("packedAt")),
                    distributed_at=_parse_dt(unit.get("distributedAt")),
                    activated_at=_parse_dt(unit.get("activatedAt")),
                    version=int(unit["version"]),
                    created_at=u_created,
                    updated_at=now,
                )
                .on_conflict_do_nothing(index_elements=[trace_units.c.public_code])
                .returning(trace_units.c.id)
            )
            inserted_unit_id = db.execute(u_stmt).scalar_one_or_none()
            inserted_unit = inserted_unit_id is not None
            counts["units"] += int(inserted_unit)
            if inserted_unit_id is not None:
                resolved_unit_id = str(inserted_unit_id)
            else:
                resolved_unit_id = str(
                    db.execute(
                        trace_units.select()
                        .with_only_columns(trace_units.c.id)
                        .where(trace_units.c.public_code == unit["publicCode"])
                    ).scalar_one()
                )

            if not inserted_unit:
                # Keep secret_digest aligned with active production TRACE_SECRET_PEPPER
                db.execute(
                    update(trace_units)
                    .where(trace_units.c.public_code == unit["publicCode"])
                    .values(secret_digest=digest)
                )
                if reset_activations:
                    db.execute(
                        delete(trace_activation_attempts).where(trace_activation_attempts.c.unit_id == resolved_unit_id)
                    )
                    db.execute(
                        delete(ledger_anchors).where(
                            ledger_anchors.c.entity_type == "unit",
                            ledger_anchors.c.entity_id == resolved_unit_id,
                            ledger_anchors.c.revision > int(unit["version"]),
                        )
                    )
                    db.execute(
                        update(trace_units)
                        .where(trace_units.c.id == resolved_unit_id)
                        .values(
                            status=unit["status"],
                            risk_level=unit["riskLevel"],
                            risk_score=int(unit["riskScore"]),
                            activated_at=_parse_dt(unit.get("activatedAt")),
                            first_activation_request_id=None,
                            version=int(unit["version"]),
                            updated_at=now,
                        )
                    )
                    counts["resetUnits"] += 1

            u_anc = unit["anchor"]
            u_conf = _parse_dt(u_anc["confirmedAt"]) or now
            u_anc_stmt = (
                insert(ledger_anchors)
                .values(
                    id=u_anc["id"],
                    entity_type="unit",
                    entity_id=resolved_unit_id,
                    revision=int(u_anc["revision"]),
                    schema_version=u_anc["schemaVersion"],
                    root_hash=u_anc["rootHash"],
                    previous_root_hash=u_anc.get("previousRootHash"),
                    network=u_anc["network"],
                    transaction_id=u_anc["transactionId"],
                    block_number=u_anc["blockNumber"],
                    status=u_anc["status"],
                    submitted_at=u_conf,
                    confirmed_at=u_conf,
                    retry_count=0,
                    created_at=u_conf,
                    updated_at=u_conf,
                )
                .on_conflict_do_nothing(constraint="uq_ledger_anchor")
                .returning(ledger_anchors.c.id)
            )
            counts["anchors"] += int(db.execute(u_anc_stmt).first() is not None)

            qr_unit_stmt = (
                insert(qr_records)
                .values(
                    code=unit["publicCode"],
                    product_id=product_fk,
                    flow_type="unit-trace",
                    trace_batch_id=batch_id,
                    trace_unit_id=resolved_unit_id,
                    data={
                        "code": unit["publicCode"],
                        "productSlug": "petal-pack",
                        "batchCode": unit["batchCode"],
                        "contentVersion": "v1",
                        "flowType": "unit-trace",
                        "status": "revoked" if unit["status"] == "void" else "active",
                        "traceUrl": f"/trace/{unit['publicCode']}",
                    },
                    created_at=now,
                    updated_at=now,
                )
                .on_conflict_do_nothing(index_elements=[qr_records.c.code])
                .returning(qr_records.c.code)
            )
            counts["qrRecords"] += int(db.execute(qr_unit_stmt).first() is not None)

    return counts


def main() -> None:
    parser = argparse.ArgumentParser(description="Import or reset Senova Petal Pack production simulation trace data.")
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Reset demo units back to their initial unactivated/scenario states for live demonstrations.",
    )
    args = parser.parse_args()
    print(json.dumps(import_trace_mockdata(reset_activations=args.reset), ensure_ascii=False))


if __name__ == "__main__":
    main()
