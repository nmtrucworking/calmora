from __future__ import annotations

import hashlib
from datetime import UTC, date, datetime

from fastapi import FastAPI, Request
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.errors import DomainError, install_error_handlers
from app.ledger import DatabaseLedger, EvmLedger
from app.modules.qr import QrService
from app.modules.trace import (
    PRODUCT_ROLES,
    PUBLIC_STATUS,
    _event_title,
    canonical_json,
    sha256_json,
)
from app.modules.trace import (
    router as trace_router,
)


class RecordRepository:
    def get_record(self, code: str):
        if code.upper() != "TRACEABC123":
            return None
        return {
            "code": "TRACEABC123",
            "productSlug": "petal-pack",
            "batchCode": "PP-20260721-B01",
            "contentVersion": "v2",
            "flowType": "unit-trace",
            "status": "active",
            "traceUrl": "/trace/TRACEABC123",
        }


class Analytics:
    def store(self, entry):
        del entry


def test_canonical_hash_is_deterministic_and_prefixed():
    first = {"z": [3, 2, 1], "a": {"value": "senova", "nullable": None}}
    second = {"a": {"nullable": None, "value": "senova"}, "z": [3, 2, 1]}
    expected_json = '{"a":{"nullable":null,"value":"senova"},"z":[3,2,1]}'

    assert canonical_json(first) == expected_json
    assert canonical_json(second) == expected_json
    assert sha256_json(first) == f"sha256:{hashlib.sha256(expected_json.encode()).hexdigest()}"


def test_all_internal_unit_states_have_safe_public_copy_status():
    assert set(PUBLIC_STATUS) == {
        "generated",
        "printed",
        "packed",
        "distributed",
        "activated",
        "recheck",
        "suspicious",
        "compromised",
        "recalled",
        "void",
    }
    assert PUBLIC_STATUS["suspicious"][0] == "suspicious"
    assert all("counterfeit" not in message.lower() for _, message in PUBLIC_STATUS.values())


def test_qr_resolver_routes_trace_codes_without_breaking_experience_flow():
    result = QrService(RecordRepository(), Analytics()).resolve("traceabc123")

    assert result["flowType"] == "unit-trace"
    assert result["traceUrl"] == "/trace/TRACEABC123"
    assert result["redirectUrl"] is None


def test_database_ledger_returns_a_confirmed_local_receipt_without_payload_data():
    receipt = DatabaseLedger("database-local").anchor(
        entity_type="unit",
        entity_id="internal-unit-id",
        revision=2,
        root_hash="sha256:" + "a" * 64,
        previous_root_hash=None,
    )

    assert receipt.network == "database-local"
    assert receipt.transaction_id.startswith("db:")
    assert receipt.contract_address is None


def test_evm_adapter_converts_prefixed_sha256_roots_to_bytes32():
    root = "sha256:" + "ab" * 32

    assert EvmLedger._bytes32(root) == bytes.fromhex("ab" * 32)
    assert EvmLedger._bytes32(None) == bytes(32)


def test_qr_resolver_routes_batch_trace_codes():
    class BatchQrRepo:
        def get_record(self, code: str):
            return {
                "code": code.upper(),
                "productSlug": "classic",
                "batchCode": "CL-202612-B01",
                "contentVersion": "v2",
                "flowType": "batch-trace",
                "status": "active",
                "traceUrl": "/trace/CL-202612-B01",
            }

    result = QrService(BatchQrRepo(), Analytics()).resolve("cl-202612-b01")
    assert result["flowType"] == "batch-trace"
    assert result["traceUrl"] == "/trace/CL-202612-B01"
    assert result["redirectUrl"] is None


def test_event_title_prefers_payload_title_and_product_roles_cover_catalog():
    assert _event_title({"event_type": "lotus_received", "payload_json": {"title": "Tiếp nhận sen Đồng Tháp"}}) == (
        "Tiếp nhận sen Đồng Tháp"
    )
    assert _event_title({"event_type": "drying_completed", "payload_json": {}}) == "Drying Completed"
    assert PRODUCT_ROLES == {"petal-pack": "Mở", "classic": "Giữ", "gift-set": "Trao"}


def test_admin_trace_read_endpoints_enforce_trace_permissions_and_expose_batch_and_bulk_contracts():
    class StubAdminRepo:
        def __init__(self):
            self.denied = []

        def audit(self, *args):
            self.denied.append(args)

    class StubAdminService:
        def __init__(self, permissions: list[str]):
            self.permissions = permissions
            self.repository = StubAdminRepo()

        def authenticate(self, request: Request):
            del request
            return {"id": "admin-1", "email": "admin@senova.test", "permissions": self.permissions}

        def verify_csrf(self, request: Request):
            if request.headers.get("X-CSRF-Token") != "valid-csrf":
                raise DomainError(403, "CSRF_INVALID", "Invalid CSRF")

    class StubTraceRepository:
        def list_batches(self, **kwargs):
            return [{"id": "b-1", "batchCode": "PP-202612-01", "filters": kwargs}]

        def get_batch_detail(self, batch_id: str):
            return {"id": batch_id, "batchCode": "PP-202612-01", "events": [], "anchors": []}

        def list_units(self, **kwargs):
            return [{"id": "u-1", "publicCode": "UNITABC12345", "filters": kwargs}]

        def bulk_transition_units(self, public_codes: list[str], action: str, dry_run: bool, actor_id: str):
            return {
                "action": action,
                "dryRun": dry_run,
                "totalRequested": len(public_codes),
                "validCount": len(public_codes),
                "invalidCount": 0,
                "updatedCount": 0 if dry_run else len(public_codes),
                "validCodes": public_codes,
                "invalid": [],
                "actor": actor_id,
            }

    class StubTraceService:
        def __init__(self):
            self.repository = StubTraceRepository()
            self.settings = Settings(app_env="test")

        def batch_trace(self, batch_code: str):
            return {
                "batchCode": batch_code.upper(),
                "productSlug": "petal-pack",
                "product": {"slug": "petal-pack", "name": "Senova Petal Pack", "role": "Mở"},
                "status": "approved",
                "productionDate": date(2026, 12, 1).isoformat(),
                "packagedAt": datetime(2026, 12, 2, tzinfo=UTC).isoformat(),
                "bestBefore": None,
                "publicMessage": None,
                "sourceSummary": {"lotusRegion": "Đồng Tháp"},
                "timeline": [],
                "proof": {"status": "confirmed", "network": "database-local", "rootHash": "sha256:abc", "match": True},
                "content": {"experiencePath": "/experience/petal-pack", "contentVersion": "v2"},
            }

        def batch_proof(self, batch_code: str):
            return {"entityType": "batch", "entityBatchCode": batch_code.upper(), "match": True}

        def list_outbox(self, status: str | None = None, limit: int = 100):
            return [{"id": "job-1", "status": status or "pending", "limit": limit}]

    class ServicesHolder:
        def __init__(self, permissions: list[str]):
            self.admin = StubAdminService(permissions)
            self.trace = StubTraceService()

    def make_app(permissions: list[str]) -> FastAPI:
        app = FastAPI()
        install_error_handlers(app)
        app.state.services = ServicesHolder(permissions)
        app.include_router(trace_router, prefix="/api/v1")
        return app

    with TestClient(make_app(["catalog.read"])) as unauthorized_client:
        denied = unauthorized_client.get("/api/v1/admin/trace/batches")
        assert denied.status_code == 403
        assert denied.json()["error"]["code"] == "PERMISSION_DENIED"

    with TestClient(make_app(["trace.units.write", "trace.ledger.write"])) as client:
        public_batch = client.get("/api/v1/trace/batches/pp-202612-01")
        assert public_batch.status_code == 200
        assert public_batch.json()["data"]["proof"]["match"] is True
        assert client.get("/api/v1/trace/batches/pp-202612-01/proof").status_code == 200

        assert client.get("/api/v1/admin/trace/batches?status=approved").status_code == 200
        assert client.get("/api/v1/admin/trace/batches/b-1").status_code == 200
        assert client.get("/api/v1/admin/trace/units?riskLevel=flagged").status_code == 200
        assert client.get("/api/v1/admin/trace/outbox").status_code == 200

        dry = client.post(
            "/api/v1/admin/trace/units/bulk-transition",
            json={"action": "mark-printed", "publicCodes": ["UNITABC12345"], "dryRun": True},
            headers={"X-CSRF-Token": "valid-csrf"},
        )
        assert dry.status_code == 200
        assert dry.json()["data"]["dryRun"] is True
        assert dry.json()["data"]["validCount"] == 1
