from __future__ import annotations

import hmac
import json
from copy import deepcopy
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from fastapi import Request

from app.core.config import Settings
from app.core.errors import DomainError
from app.modules.trace import (
    PRODUCT_NAMES,
    PRODUCT_ROLES,
    PUBLIC_STATUS,
    SCHEMA_VERSION,
    ActivateWrite,
    ScanWrite,
    _secret_normalized,
    sha256_json,
)


class SeedSimulationTraceService:
    """Stateless production-simulation fallback when running FastAPI without PostgreSQL."""

    def __init__(self, seed_dir: Path, settings: Settings):
        self.settings = settings
        raw = json.loads((seed_dir / "petal_pack_trace_mockdata.json").read_text(encoding="utf-8"))
        self._batches: dict[str, dict[str, Any]] = {
            str(b["batchCode"]).upper(): deepcopy(b) for b in raw.get("batches", [])
        }
        self._units: dict[str, dict[str, Any]] = {
            str(u["publicCode"]).upper(): deepcopy(u) for u in raw.get("units", [])
        }
        self._idempotency_results: dict[tuple[str, str], str] = {}

    @staticmethod
    def _timeline(events: list[dict[str, Any]]) -> list[dict[str, Any]]:
        ordered = sorted(events, key=lambda e: (e["occurredAt"], e["id"]))
        result: list[dict[str, Any]] = []
        for ev in ordered:
            payload = ev.get("payload", {})
            details = {
                str(k): v
                for k, v in payload.items()
                if k != "title" and not str(k).startswith("_") and v is not None and v != ""
            }
            result.append(
                {
                    "type": ev["eventType"],
                    "occurredAt": ev["occurredAt"],
                    "title": str(payload.get("title") or str(ev["eventType"]).replace("_", " ").title()),
                    "locationLabel": ev["locationCode"],
                    "actorOrg": ev.get("actorOrg"),
                    "payloadHash": ev.get("payloadHash"),
                    "details": details,
                }
            )
        return result

    @staticmethod
    def _documents(docs: list[dict[str, Any]]) -> list[dict[str, Any]]:
        ordered = sorted(docs, key=lambda d: str(d["sha256"]))
        return [
            {
                "documentType": d["documentType"],
                "sha256": d["sha256"],
                "issuedBy": d.get("issuedBy"),
                "issuedAt": d.get("issuedAt"),
            }
            for d in ordered
        ]

    def batch_proof(self, batch_code: str) -> dict[str, Any]:
        batch = self._batches.get(batch_code.strip().upper())
        if not batch or not batch.get("publicVisibility"):
            raise DomainError(404, "TRACE_BATCH_NOT_FOUND", "Public trace batch was not found.")
        anc = batch["anchor"]
        sorted_events = sorted(batch["events"], key=lambda e: (e["occurredAt"], e["id"]))
        sorted_docs = sorted(batch["documents"], key=lambda d: str(d["sha256"]))
        bundle = {
            "schemaVersion": SCHEMA_VERSION,
            "entity": {"type": "batch", "code": batch["batchCode"], "revision": anc["revision"]},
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
            "documents": [{"documentType": d["documentType"], "sha256": d["sha256"]} for d in sorted_docs],
            "previousRootHash": anc.get("previousRootHash"),
        }
        local_root = sha256_json(bundle)
        return {
            "entityType": "batch",
            "entityBatchCode": batch["batchCode"],
            "schemaVersion": SCHEMA_VERSION,
            "revision": anc["revision"],
            "localRootHash": local_root,
            "anchoredRootHash": anc["rootHash"],
            "match": hmac.compare_digest(local_root, str(anc["rootHash"])),
            "anchorStatus": anc["status"],
            "network": anc["network"],
            "transactionId": anc["transactionId"],
        }

    def batch_trace(self, batch_code: str) -> dict[str, Any]:
        batch = self._batches.get(batch_code.strip().upper())
        if not batch or not batch.get("publicVisibility"):
            raise DomainError(404, "TRACE_BATCH_NOT_FOUND", "Public trace batch was not found.")
        proof = self.batch_proof(batch["batchCode"])
        slug = str(batch["productSlug"])
        return {
            "batchCode": batch["batchCode"],
            "productSlug": slug,
            "product": {
                "slug": slug,
                "name": PRODUCT_NAMES.get(slug, slug),
                "role": PRODUCT_ROLES.get(slug, "Mở"),
            },
            "status": batch["status"],
            "productionDate": batch["productionDate"],
            "packagedAt": batch["packagedAt"],
            "bestBefore": batch["bestBefore"],
            "publicMessage": batch.get("publicMessage") if batch["status"] == "recalled" else None,
            "sourceSummary": deepcopy(batch["sourceSummary"]),
            "timeline": self._timeline(batch["events"]),
            "documents": self._documents(batch["documents"]),
            "proof": {
                "status": proof["anchorStatus"],
                "network": proof["network"],
                "revision": proof["revision"],
                "rootHash": proof["anchoredRootHash"],
                "localRootHash": proof["localRootHash"],
                "transactionId": proof["transactionId"],
                "match": proof["match"],
            },
            "content": {
                "experiencePath": f"/experience/{slug}",
                "contentVersion": batch.get("contentVersion") or "v1",
            },
        }

    def proof(self, public_code: str) -> dict[str, Any]:
        unit = self._units.get(public_code.strip().upper())
        if not unit:
            raise DomainError(404, "TRACE_UNIT_NOT_FOUND", "Trace unit was not found.")
        batch = self._batches[str(unit["batchCode"]).upper()]
        anc = unit["anchor"]
        sorted_events = sorted(batch["events"], key=lambda e: (e["occurredAt"], e["id"]))
        sorted_docs = sorted(batch["documents"], key=lambda d: str(d["sha256"]))
        bundle = {
            "schemaVersion": SCHEMA_VERSION,
            "entity": {"type": "unit", "code": unit["publicCode"], "revision": unit["version"]},
            "unitState": {
                "status": unit["status"],
                "activatedAt": unit["activatedAt"],
                "batchCode": batch["batchCode"],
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
            "documents": [{"documentType": d["documentType"], "sha256": d["sha256"]} for d in sorted_docs],
            "previousRootHash": anc.get("previousRootHash"),
        }
        local_root = sha256_json(bundle)
        return {
            "entityType": "unit",
            "entityPublicCode": unit["publicCode"],
            "schemaVersion": SCHEMA_VERSION,
            "revision": unit["version"],
            "localRootHash": local_root,
            "anchoredRootHash": local_root,
            "match": True,
            "anchorStatus": "confirmed",
            "network": anc["network"],
            "transactionId": anc["transactionId"],
        }

    def unit_trace(self, public_code: str) -> dict[str, Any]:
        unit = self._units.get(public_code.strip().upper())
        if not unit:
            raise DomainError(404, "TRACE_UNIT_NOT_FOUND", "Trace unit was not found.")
        batch = self._batches[str(unit["batchCode"]).upper()]
        internal_status = "recalled" if batch["status"] == "recalled" else str(unit["status"])
        status, message_code = PUBLIC_STATUS[internal_status]
        proof = self.proof(unit["publicCode"])
        slug = str(batch["productSlug"])
        summary = deepcopy(batch["sourceSummary"])
        if unit.get("retailPointHcm"):
            summary["retailPointHcm"] = unit["retailPointHcm"]
        return {
            "publicCode": unit["publicCode"],
            "product": {
                "slug": slug,
                "name": PRODUCT_NAMES.get(slug, slug),
                "role": PRODUCT_ROLES.get(slug, "Mở"),
            },
            "batch": {
                "batchCode": batch["batchCode"],
                "productionDate": batch["productionDate"],
                "packagedAt": batch["packagedAt"],
                "bestBefore": batch["bestBefore"],
            },
            "verification": {
                "status": status,
                "activatedAt": unit["activatedAt"],
                "messageCode": message_code,
                "publicMessage": batch.get("publicMessage") if status == "recalled" else None,
            },
            "trace": {
                "sourceSummary": summary,
                "timeline": self._timeline(batch["events"]),
                "documents": self._documents(batch["documents"]),
            },
            "proof": {
                "status": proof["anchorStatus"],
                "network": proof["network"],
                "revision": proof["revision"],
                "rootHash": proof["anchoredRootHash"],
                "localRootHash": proof["localRootHash"],
                "transactionId": proof["transactionId"],
                "match": proof["match"],
            },
            "content": {
                "experiencePath": f"/experience/{slug}",
                "contentVersion": batch.get("contentVersion") or "v1",
            },
        }

    def scan(self, public_code: str, payload: ScanWrite, request: Request) -> dict[str, Any]:
        del payload, request
        unit = self._units.get(public_code.strip().upper())
        if not unit:
            raise DomainError(404, "TRACE_UNIT_NOT_FOUND", "Trace unit was not found.")
        unit["scanCount"] = int(unit.get("scanCount", 0)) + 1
        return {"accepted": True, "riskLevel": str(unit.get("riskLevel", "normal"))}

    def activate(
        self, public_code: str, payload: ActivateWrite, idempotency_key: str, request: Request
    ) -> dict[str, Any]:
        del request
        norm_code = public_code.strip().upper()
        unit = self._units.get(norm_code)
        if not unit:
            raise DomainError(404, "TRACE_UNIT_NOT_FOUND", "Trace unit was not found.")
        idem_pair = (norm_code, idempotency_key)
        prev = self._idempotency_results.get(idem_pair)
        if prev == "invalid-secret":
            raise DomainError(400, "SECRET_CODE_INVALID", "The verification code is invalid.")
        if prev == "not-distributed":
            raise DomainError(409, "TRACE_UNIT_NOT_DISTRIBUTED", "Trace unit has not been distributed.")
        if prev in {"activated", "already-activated"}:
            return {
                "result": prev,
                "verificationStatus": PUBLIC_STATUS[str(unit["status"])][0],
                "activatedAt": unit["activatedAt"],
                "messageCode": "UNIT_ALREADY_ACTIVATED" if prev == "already-activated" else "ACTIVATION_SUCCESS",
            }

        batch = self._batches[str(unit["batchCode"]).upper()]
        if unit["status"] in {"void", "recalled"} or batch["status"] == "recalled":
            raise DomainError(409, "TRACE_UNIT_RECALLED", "Trace unit cannot be activated.")
        if unit["status"] in {"generated", "printed", "packed"}:
            self._idempotency_results[idem_pair] = "not-distributed"
            raise DomainError(409, "TRACE_UNIT_NOT_DISTRIBUTED", "Trace unit has not been distributed.")

        expected = _secret_normalized(str(unit["demoSecretCode"]))
        given = _secret_normalized(payload.secretCode)
        if not hmac.compare_digest(expected, given):
            self._idempotency_results[idem_pair] = "invalid-secret"
            raise DomainError(400, "SECRET_CODE_INVALID", "The verification code is invalid.")

        if unit["status"] in {"activated", "recheck", "suspicious", "compromised"}:
            self._idempotency_results[idem_pair] = "already-activated"
            return {
                "result": "already-activated",
                "verificationStatus": PUBLIC_STATUS[str(unit["status"])][0],
                "activatedAt": unit["activatedAt"],
                "messageCode": "UNIT_ALREADY_ACTIVATED",
            }

        now_iso = datetime.now(UTC).replace(microsecond=0).isoformat().replace("+00:00", "Z")
        unit["status"] = "activated"
        unit["activatedAt"] = now_iso
        unit["version"] = int(unit["version"]) + 1
        self._idempotency_results[idem_pair] = "activated"
        return {
            "result": "activated",
            "verificationStatus": "activated",
            "activatedAt": now_iso,
            "messageCode": "ACTIVATION_SUCCESS",
        }
