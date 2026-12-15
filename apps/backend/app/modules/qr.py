from __future__ import annotations

import base64
import json
from copy import deepcopy
from datetime import datetime
from pathlib import Path
from typing import Any, Literal
from urllib.parse import urlencode
from uuid import uuid4

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

from app.core.errors import DomainError, success
from app.modules.common import now_utc, parse_datetime, sanitize_text
from app.seed.cutover import CUTOVER_VERSION, build_cutover_contents, build_cutover_override

QrStatus = Literal["active", "paused", "expired", "revoked"]


class ScanRequest(BaseModel):
    source: str | None = Field(default="qr", max_length=100)
    path: str | None = Field(default=None, max_length=500)
    referrer: str | None = Field(default=None, max_length=500)
    campaign: str | None = Field(default=None, max_length=100)


class QrRepository:
    def __init__(self, seed_dir: Path):
        self.records = _load(seed_dir / "qr_records.json")
        for record in self.records:
            if record.get("code") in {"PP-2601-A", "CL-2601-A", "GS-2601-A"} and record.get("contentVersion") == "v1":
                record["contentVersion"] = CUTOVER_VERSION
        existing_codes = {str(item.get("code", "")).upper() for item in self.records}
        trace_mock_path = seed_dir / "petal_pack_trace_mockdata.json"
        if trace_mock_path.exists():
            trace_mock = json.loads(trace_mock_path.read_text(encoding="utf-8"))
            for batch in trace_mock.get("batches", []):
                b_code = str(batch["batchCode"]).upper()
                if b_code not in existing_codes and batch.get("publicVisibility"):
                    self.records.append(
                        {
                            "code": b_code,
                            "productSlug": batch["productSlug"],
                            "batchCode": b_code,
                            "contentVersion": batch.get("contentVersion", "v1"),
                            "flowType": "batch-trace",
                            "status": "active",
                            "traceUrl": f"/trace/{b_code}",
                        }
                    )
                    existing_codes.add(b_code)
            for unit in trace_mock.get("units", []):
                u_code = str(unit["publicCode"]).upper()
                if u_code not in existing_codes:
                    self.records.append(
                        {
                            "code": u_code,
                            "productSlug": "petal-pack",
                            "batchCode": unit["batchCode"],
                            "contentVersion": "v1",
                            "flowType": "unit-trace",
                            "status": "revoked" if unit.get("status") == "void" else "active",
                            "traceUrl": f"/trace/{u_code}",
                        }
                    )
                    existing_codes.add(u_code)
        self.contents = [*_load(seed_dir / "qr_experience_content.json"), *build_cutover_contents(seed_dir)]
        self.overrides = [*_load(seed_dir / "qr_batch_overrides.json"), build_cutover_override(seed_dir)]

    def get_record(self, code: str) -> dict[str, Any] | None:
        item = next((value for value in self.records if value.get("code") == code.strip().upper()), None)
        return deepcopy(item) if item else None

    def get_content(self, slug: str, version: str, locale: str) -> dict[str, Any] | None:
        item = next(
            (
                value
                for value in self.contents
                if value.get("productSlug") == slug
                and value.get("version") == version
                and value.get("locale", "vi") == locale
            ),
            None,
        )
        return deepcopy(item) if item else None

    def get_override(self, batch: str | None, slug: str, version: str) -> dict[str, Any] | None:
        if not batch:
            return None
        item = next(
            (
                value
                for value in self.overrides
                if value.get("batchCode") == batch.strip().upper()
                and value.get("productSlug") == slug
                and value.get("contentVersion") == version
            ),
            None,
        )
        return deepcopy(item) if item else None


class QrService:
    def __init__(self, repository: QrRepository, analytics: Any):
        self.repository = repository
        self.analytics = analytics

    @staticmethod
    def status(record: dict[str, Any], current_time: datetime | None = None) -> QrStatus:
        current_time = current_time or now_utc()
        status = record.get("status", "active")
        if status in ("paused", "revoked"):
            return status
        expires_at = parse_datetime(record.get("expiresAt"))
        if expires_at and expires_at < current_time:
            return "expired"
        active_from = parse_datetime(record.get("activeFrom"))
        return "paused" if active_from and active_from > current_time else "active"

    @staticmethod
    def _base36_encode(number: int) -> str:
        if number == 0:
            return "0"
        digits = "0123456789abcdefghijklmnopqrstuvwxyz"
        res = []
        while number:
            res.append(digits[number % 36])
            number //= 36
        return "".join(reversed(res))

    @classmethod
    def create_ticket(cls, code: str, product_slug: str, batch_code: str, now: int | None = None) -> str:
        timestamp = now or int(datetime.now().timestamp() * 1000)
        norm_code = code.strip().upper()
        norm_batch = (batch_code or code).strip().upper()
        message = f"{norm_code}:{product_slug}:{timestamp}:senova-qr-access-v1"
        hash_val = 0
        for ch in message:
            hash_val = ((hash_val << 5) - hash_val + ord(ch)) & 0xFFFFFFFF
            if hash_val >= 0x80000000:
                hash_val -= 0x100000000
        checksum = cls._base36_encode(abs(hash_val))
        payload = json.dumps({"c": norm_code, "p": product_slug, "b": norm_batch, "t": timestamp, "s": checksum})
        return base64.urlsafe_b64encode(payload.encode("utf-8")).decode("utf-8").rstrip("=")

    def resolve(self, code: str) -> dict[str, Any]:
        record = self.repository.get_record(code)
        if not record:
            raise DomainError(404, "QR_NOT_FOUND", "QR code is not recognized.")
        status = self.status(record)
        flow_type = record.get("flowType", "experience")
        result = {
            key: record.get(key)
            for key in ("code", "productSlug", "batchCode", "contentVersion", "destination", "traceUrl")
        }
        result.update({"contentViewed": f"{record['productSlug']}-scan", "flowType": flow_type, "status": status})
        if status == "active":
            if flow_type in {"unit-trace", "batch-trace"}:
                trace_url = record.get("traceUrl")
                if not trace_url or not trace_url.startswith("/trace/"):
                    raise DomainError(500, "QR_DESTINATION_INVALID", "QR trace destination is not allowed.")
                batch = record.get("batchCode") or record["code"]
                slug = record.get("productSlug") or "petal-pack"
                ticket = self.create_ticket(record["code"], slug, batch)
                params = {
                    "batch": batch,
                    "code": record["code"],
                    "source": "qr",
                    "content": result["contentViewed"],
                    "version": record.get("contentVersion", "v1"),
                    "ticket": ticket,
                }
                destination = record.get("destination") or f"/experience/{slug}"
                result.update(
                    {
                        "destination": destination,
                        "redirectUrl": f"{destination}?{urlencode(params)}",
                        "traceUrl": trace_url,
                        "ticket": ticket,
                    }
                )
                return result
            destination = record.get("destination", "")
            if not destination.startswith("/experience/"):
                raise DomainError(500, "QR_DESTINATION_INVALID", "QR destination is not allowed.")
            batch = record.get("batchCode") or record["code"]
            ticket = self.create_ticket(record["code"], record["productSlug"], batch)
            params = {
                "batch": batch,
                "source": "qr",
                "content": result["contentViewed"],
                "version": record.get("contentVersion", "v1"),
                "ticket": ticket,
            }
            result["ticket"] = ticket
            result["redirectUrl"] = f"{destination}?{urlencode(params)}"
        else:
            result["message"] = f"QR code is {status}."
        return result

    def experience(self, slug: str, version: str, locale: str, batch: str | None) -> dict[str, Any]:
        content = self.repository.get_content(slug, version, locale)
        if not content:
            raise DomainError(404, "QR_CONTENT_NOT_FOUND", "QR experience content was not found.")
        override = self.repository.get_override(batch, slug, version)
        if override and override.get("guidanceOverride"):
            content["guidance"] = override["guidanceOverride"]
        content["batchNotice"] = override.get("notice") if override else None
        return content

    def scan(self, code: str, payload: ScanRequest, user_agent: str | None) -> None:
        record = self.repository.get_record(code)
        if not record:
            raise DomainError(404, "QR_NOT_FOUND", "QR code is not recognized.")
        status = self.status(record)
        self.analytics.store(
            {
                "id": str(uuid4()),
                "eventName": "qr_scan" if status == "active" else "qr_inactive",
                "code": record["code"],
                "productSlug": record["productSlug"],
                "batchCode": record.get("batchCode"),
                "contentVersion": record.get("contentVersion", "v1"),
                "contentViewed": f"{record['productSlug']}-scan",
                "source": sanitize_text(payload.source or "qr"),
                "campaign": sanitize_text(payload.campaign or record.get("campaign")),
                "path": sanitize_text(payload.path),
                "referrer": sanitize_text(payload.referrer),
                "userAgent": sanitize_text(user_agent),
                "status": status,
                "createdAt": now_utc().isoformat(),
            }
        )


def _load(path: Path) -> list[dict[str, Any]]:
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else []


router = APIRouter(tags=["qr"])


@router.get("/qr/experience/{product_slug}")
async def experience(
    product_slug: str, request: Request, version: str = "v1", batch: str | None = None, locale: str = "vi"
):
    return success(request.app.state.services.qr.experience(product_slug, version, locale, batch))


@router.get("/qr/{code}")
async def resolve(code: str, request: Request):
    return success(request.app.state.services.qr.resolve(code))


@router.post("/qr/{code}/scan")
async def scan(code: str, payload: ScanRequest, request: Request):
    request.app.state.services.rate_limiter.check(f"qr_scan:{request.client.host if request.client else 'unknown'}", 60)
    request.app.state.services.qr.scan(code, payload, request.headers.get("user-agent"))
    return success({"accepted": True})
