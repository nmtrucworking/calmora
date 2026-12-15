from __future__ import annotations

import argparse
import csv
import json
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[3]
MOCKDATA_PATH = REPO_ROOT / "apps" / "backend" / "app" / "seed" / "petal_pack_trace_mockdata.json"
DEFAULT_JSON_OUT = REPO_ROOT / "docs" / "petal-pack-production-qr-manifest.json"
DEFAULT_CSV_OUT = REPO_ROOT / "docs" / "petal-pack-production-qr-manifest.csv"


def build_manifest(public_origin: str = "https://senova.vn") -> dict[str, Any]:
    origin = public_origin.rstrip("/")
    raw = json.loads(MOCKDATA_PATH.read_text(encoding="utf-8"))
    batches_by_code = {str(b["batchCode"]): b for b in raw["batches"]}

    batch_entries: list[dict[str, Any]] = []
    for batch in raw["batches"]:
        b_code = str(batch["batchCode"])
        summary = batch["sourceSummary"]
        batch_entries.append(
            {
                "entityType": "batch",
                "code": b_code,
                "sku": batch["sku"],
                "status": batch["status"],
                "qrPayloadUrl": f"{origin}/q/{b_code}",
                "directDossierUrl": f"{origin}/trace/{b_code}",
                "ritualExperienceUrl": f"{origin}/experience/petal-pack?batch={b_code}",
                "lotusOrigin": f"{summary['lotusRegion']} · {summary['lotusSubregion']}",
                "teaOrigin": f"{summary['teaRegion']} · {summary['teaSubregion']}",
                "atelierAndMarket": f"{summary['facility']} -> {summary['distributionRegion']}",
                "sha256RootHash": batch["anchor"]["rootHash"],
            }
        )

    unit_entries: list[dict[str, Any]] = []
    for unit in raw["units"]:
        u_code = str(unit["publicCode"])
        b_code = str(unit["batchCode"])
        batch = batches_by_code[b_code]
        unit_entries.append(
            {
                "entityType": "unit",
                "publicCode": u_code,
                "underSealSecretCode": unit["demoSecretCode"],
                "batchCode": b_code,
                "sku": batch["sku"],
                "internalStatus": unit["status"],
                "qrPayloadUrl": f"{origin}/q/{u_code}",
                "directDossierUrl": f"{origin}/trace/{u_code}",
                "retailPointHcm": unit["retailPointHcm"],
                "scenarioNote": unit["scenarioNote"],
                "sha256RootHash": unit["anchor"]["rootHash"],
            }
        )

    return {
        "manifestId": "senova-petal-pack-production-qr-manifest",
        "publicSiteOrigin": origin,
        "generatedFrom": "apps/backend/app/seed/petal_pack_trace_mockdata.json",
        "supplyChainSummary": {
            "lotus": "Búp sen sấy khô nguyên bông An Giang (10.5216°N, 105.1259°E)",
            "tea": "Trà xanh Lâm Đồng · Bảo Lộc – Cầu Đất (11.5479°N, 107.8077°E)",
            "craftAndRetail": (
                "Senova Craft & QA Atelier (FACILITY-HCM-01) & Bán lẻ nội thành TP. Hồ Chí Minh (10.7769°N, 106.7009°E)"
            ),
        },
        "batchQrLabels": batch_entries,
        "unitSecuritySeals": unit_entries,
    }


def export_files(public_origin: str, json_out: Path, csv_out: Path) -> None:
    manifest = build_manifest(public_origin)
    json_out.parent.mkdir(parents=True, exist_ok=True)
    json_out.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    csv_fields = [
        "entityType",
        "code",
        "underSealSecretCode",
        "batchCode",
        "sku",
        "status",
        "qrPayloadUrl",
        "directDossierUrl",
        "locationOrRetailHcm",
        "sha256RootHash",
    ]
    with csv_out.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=csv_fields)
        writer.writeheader()
        for b in manifest["batchQrLabels"]:
            writer.writerow(
                {
                    "entityType": "batch",
                    "code": b["code"],
                    "underSealSecretCode": "",
                    "batchCode": b["code"],
                    "sku": b["sku"],
                    "status": b["status"],
                    "qrPayloadUrl": b["qrPayloadUrl"],
                    "directDossierUrl": b["directDossierUrl"],
                    "locationOrRetailHcm": b["atelierAndMarket"],
                    "sha256RootHash": b["sha256RootHash"],
                }
            )
        for u in manifest["unitSecuritySeals"]:
            writer.writerow(
                {
                    "entityType": "unit",
                    "code": u["publicCode"],
                    "underSealSecretCode": u["underSealSecretCode"],
                    "batchCode": u["batchCode"],
                    "sku": u["sku"],
                    "status": u["internalStatus"],
                    "qrPayloadUrl": u["qrPayloadUrl"],
                    "directDossierUrl": u["directDossierUrl"],
                    "locationOrRetailHcm": u["retailPointHcm"],
                    "sha256RootHash": u["sha256RootHash"],
                }
            )


def main() -> None:
    parser = argparse.ArgumentParser(description="Export production QR label manifest for Senova Petal Pack.")
    parser.add_argument("--origin", default="https://senova.vn", help="Canonical public frontend origin.")
    parser.add_argument("--json-out", type=Path, default=DEFAULT_JSON_OUT)
    parser.add_argument("--csv-out", type=Path, default=DEFAULT_CSV_OUT)
    args = parser.parse_args()
    export_files(args.origin, args.json_out, args.csv_out)
    print(f"Exported JSON -> {args.json_out}")
    print(f"Exported CSV  -> {args.csv_out}")


if __name__ == "__main__":
    main()
