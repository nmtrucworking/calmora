from __future__ import annotations

import json
from pathlib import Path

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from app.seed_trace_mockdata import TRACE_MOCKDATA_FILE, load_and_validate_trace_mockdata
from tests.test_api import MemoryRepository


def test_petal_pack_trace_mockdata_ssot_hashes_and_frontend_parity() -> None:
    payload = load_and_validate_trace_mockdata()
    assert payload["datasetId"] == "senova-petal-pack-trace-mockdata"

    batch_codes = [b["batchCode"] for b in payload["batches"]]
    assert batch_codes == ["PP-2601-A", "PP-2612-HCM01", "PP-2509-RCL"]

    commercial_batches = [b for b in payload["batches"] if b["status"] == "distributed"]
    assert len(commercial_batches) == 2
    for batch in commercial_batches:
        summary = batch["sourceSummary"]
        assert summary["lotusRegion"] == "An Giang"
        assert summary["teaRegion"] == "Lâm Đồng"
        assert "búp sen" in summary["teaType"].lower()
        assert "nguyên bông" in summary["teaType"].lower()
        assert "TP. Hồ Chí Minh" in summary["facility"]
        assert "TP. Hồ Chí Minh" in summary["distributionRegion"]
        assert len(batch["events"]) == 7
        assert batch["events"][-1]["eventType"] == "retail_distributed_hcm"
        assert len(batch["documents"]) == 4
        assert batch["anchor"]["status"] == "confirmed"
        assert batch["anchor"]["rootHash"].startswith("sha256:")

    unit_codes = {u["publicCode"] for u in payload["units"]}
    assert "U7K9M4C8Q2" in unit_codes
    assert len(unit_codes) == 9

    frontend_mock_path = (
        Path(__file__).resolve().parents[3]
        / "apps"
        / "frontend"
        / "src"
        / "features"
        / "trace"
        / "data"
        / "petalPackTraceMock.json"
    )
    assert frontend_mock_path.is_file()
    backend_raw = json.loads(TRACE_MOCKDATA_FILE.read_text(encoding="utf-8"))
    frontend_raw = json.loads(frontend_mock_path.read_text(encoding="utf-8"))
    assert backend_raw == frontend_raw


def test_production_simulation_http_endpoints_serve_qr_batches_units_and_activation() -> None:
    settings = Settings(
        app_env="test",
        database_url="",
        receipt_secret="simulation-test-receipt-secret-012345",
        enable_trace_simulation_seed=True,
    )
    app = create_app(settings=settings, repository=MemoryRepository())
    with TestClient(app) as client:
        qr_unit = client.get("/api/qr/u7k9m4c8q2")
        assert qr_unit.status_code == 200
        qr_unit_data = qr_unit.json()["data"]
        assert qr_unit_data["flowType"] == "unit-trace"
        assert qr_unit_data["traceUrl"] == "/trace/U7K9M4C8Q2"
        assert qr_unit_data["ticket"]

        qr_batch = client.get("/api/qr/PP-2612-HCM01")
        assert qr_batch.status_code == 200
        assert qr_batch.json()["data"]["flowType"] == "batch-trace"
        assert qr_batch.json()["data"]["traceUrl"] == "/trace/PP-2612-HCM01"

        batch_resp = client.get("/api/v1/trace/batches/PP-2601-A")
        assert batch_resp.status_code == 200
        batch_data = batch_resp.json()["data"]
        assert batch_data["sourceSummary"]["lotusRegion"] == "An Giang"
        assert batch_data["sourceSummary"]["teaRegion"] == "Lâm Đồng"
        assert "TP. Hồ Chí Minh" in batch_data["sourceSummary"]["distributionRegion"]
        assert batch_data["proof"]["match"] is True
        assert len(batch_data["timeline"]) == 7

        unit_before = client.get("/api/v1/trace/units/U7K9M4C8Q2")
        assert unit_before.status_code == 200
        assert unit_before.json()["data"]["verification"]["status"] == "valid-unactivated"

        bad_act = client.post(
            "/api/v1/trace/units/U7K9M4C8Q2/activate",
            json={"secretCode": "WRONG-SECRET-000"},
            headers={"Idempotency-Key": "sim-bad-key-0001"},
        )
        assert bad_act.status_code == 400
        assert bad_act.json()["error"]["code"] == "SECRET_CODE_INVALID"

        good_act = client.post(
            "/api/v1/trace/units/U7K9M4C8Q2/activate",
            json={"secretCode": "senv-2601-hcm9"},
            headers={"Idempotency-Key": "sim-good-key-0001"},
        )
        assert good_act.status_code == 200
        assert good_act.json()["data"]["result"] == "activated"

        repeat_act = client.post(
            "/api/v1/trace/units/U7K9M4C8Q2/activate",
            json={"secretCode": "SENV-2601-HCM9"},
            headers={"Idempotency-Key": "sim-good-key-0002"},
        )
        assert repeat_act.status_code == 200
        assert repeat_act.json()["data"]["result"] == "already-activated"

        unit_after = client.get("/api/v1/trace/units/U7K9M4C8Q2")
        assert unit_after.json()["data"]["verification"]["status"] == "activated"
        assert unit_after.json()["data"]["proof"]["match"] is True
