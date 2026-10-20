from __future__ import annotations

import base64
import hashlib
import hmac
import json
import re
from typing import Any, Literal
from uuid import uuid4

from fastapi import APIRouter, Header, Query, Request
from pydantic import BaseModel

from app.core.errors import DomainError, success
from app.modules.common import now_utc, sanitize_payload

SubmissionKind = Literal["feedback", "pre-order", "sample-interest", "contact", "partners"]


class SubmissionRequest(BaseModel):
    kind: SubmissionKind
    payload: dict[str, Any]


class SubmissionService:
    def __init__(self, repository: Any, catalog: Any, receipt_secret: str):
        self.repository = repository
        self.catalog = catalog
        self.receipt_secret = receipt_secret.encode()

    def create(self, submission: SubmissionRequest, idempotency_key: str | None) -> dict[str, str]:
        if idempotency_key and not re.fullmatch(r"[A-Za-z0-9._:-]{8,128}", idempotency_key):
            raise DomainError(400, "INVALID_IDEMPOTENCY_KEY", "Idempotency-Key must contain 8-128 safe characters.")
        payload = sanitize_payload(submission.payload)
        if payload.get("website"):
            raise DomainError(400, "SPAM_DETECTED", "Submission was rejected.")
        self._validate(submission.kind, payload)
        if submission.kind == "pre-order":
            payload["items"] = [self.catalog.snapshot_item(item) for item in payload["items"]]
            product_variants = [(item["productId"], item["variantId"]) for item in payload["items"]]
            if len(set(product_variants)) != len(product_variants):
                raise DomainError(422, "DUPLICATE_ITEM", "Combine duplicate product variants into one line.")
            payload.pop("itemCount", None)
        timestamp = now_utc().isoformat()
        entry = {
            "id": f"{submission.kind}-{now_utc().strftime('%Y%m%d')}-{uuid4().hex[:8]}",
            "kind": submission.kind,
            "payload": payload,
            "status": "new",
            "createdAt": timestamp,
            "updatedAt": timestamp,
        }
        stored, inserted = self.repository.insert_submission(
            entry, f"{submission.kind}:{idempotency_key}" if idempotency_key else None
        )
        if not inserted and stored["payload"] != payload:
            raise DomainError(409, "IDEMPOTENCY_CONFLICT", "This key has already been used for a different request.")
        return {"id": stored["id"], "receiptToken": self._receipt_token(stored["id"])}

    def status(self, submission_id: str, receipt_token: str) -> dict[str, Any]:
        if not hmac.compare_digest(receipt_token, self._receipt_token(submission_id)):
            raise DomainError(404, "SUBMISSION_NOT_FOUND", "Submission was not found.")
        entry = self.repository.get_submission(submission_id)
        if not entry:
            raise DomainError(404, "SUBMISSION_NOT_FOUND", "Submission was not found.")
        result = {key: entry[key] for key in ("id", "kind", "status", "createdAt", "updatedAt")}
        if entry["kind"] == "pre-order":
            result["items"] = entry["payload"].get("items", [])
        return result

    def _receipt_token(self, submission_id: str) -> str:
        digest = hmac.new(self.receipt_secret, submission_id.encode(), hashlib.sha256).digest()
        return base64.urlsafe_b64encode(digest).decode().rstrip("=")

    @staticmethod
    def _validate(kind: SubmissionKind, payload: dict[str, Any]) -> None:
        required = {
            "feedback": ["contentViewed", "optInConsent", "productSlug"],
            "sample-interest": [
                "name",
                "email",
                "role",
                "primaryProduct",
                "sampleFormat",
                "useCase",
                "validationTopics",
                "evidenceConsent",
            ],
            "contact": ["name", "email", "topic", "message"],
            "partners": ["name", "email", "organization", "message"],
            "pre-order": ["name", "email", "phone", "zalo", "policyConsent", "items"],
        }
        missing = [field for field in required[kind] if not payload.get(field)]
        if missing:
            raise DomainError(422, "VALIDATION_ERROR", f"Missing required fields: {', '.join(missing)}")
        if kind == "feedback":
            is_quick_feedback = bool(payload.get("mostMemorable")) and isinstance(payload.get("clarityScore"), int)
            is_detailed_feedback = all(
                payload.get(field) for field in ("sensoryFeedback", "acceptablePriceRange", "purchaseIntentPurpose")
            )
            if not is_quick_feedback and not is_detailed_feedback:
                raise DomainError(422, "VALIDATION_ERROR", "Feedback answers are incomplete.")
            clarity_score = payload.get("clarityScore")
            if clarity_score is not None and (isinstance(clarity_score, bool) or not 1 <= clarity_score <= 5):
                raise DomainError(422, "VALIDATION_ERROR", "clarityScore must be between 1 and 5.")
        email = payload.get("email")
        if email and not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", str(email)):
            raise DomainError(422, "VALIDATION_ERROR", "Email is invalid.")
        if kind == "pre-order" and (
            not isinstance(payload.get("items"), list) or not 1 <= len(payload["items"]) <= 100
        ):
            raise DomainError(
                422, "VALIDATION_ERROR", "Pre-order items must be a non-empty array of at most 100 items."
            )
        if kind == "pre-order" and payload.get("schemaVersion") == 2:
            if payload.get("deliveryMethod") != "SHIP":
                raise DomainError(422, "DELIVERY_METHOD_INVALID", "A supported delivery method is required.")
            if payload.get("paymentPreference") not in {"COD_AFTER_CONFIRMATION", "BANK_TRANSFER_AFTER_CONFIRMATION"}:
                raise DomainError(422, "PAYMENT_METHOD_INVALID", "Select COD or bank transfer after confirmation.")
            address = payload.get("shippingAddress")
            required_address = ("recipientName", "recipientPhone", "province", "ward", "street")
            if (
                not isinstance(address, dict)
                or address.get("country") != "VN"
                or any(
                    not isinstance(address.get(field), str) or not address[field].strip() for field in required_address
                )
            ):
                raise DomainError(422, "ADDRESS_REQUIRED", "A complete Vietnam delivery address is required.")
            if any(
                len(address[field]) > limit
                for field, limit in {
                    "recipientName": 120,
                    "recipientPhone": 30,
                    "province": 100,
                    "ward": 100,
                    "street": 250,
                }.items()
            ):
                raise DomainError(422, "ADDRESS_TOO_LONG", "Delivery address exceeds the allowed length.")
            if address.get("district") is not None and (
                not isinstance(address["district"], str) or len(address["district"]) > 100
            ):
                raise DomainError(422, "ADDRESS_TOO_LONG", "Legacy district exceeds the allowed length.")
            for phone in (payload.get("phone"), payload.get("zalo"), address["recipientPhone"]):
                digits = re.sub(r"\D", "", str(phone))
                if not 9 <= len(digits) <= 15 or not re.fullmatch(r"\+?[0-9 .-]+", str(phone)):
                    raise DomainError(422, "PHONE_INVALID", "Provide a valid phone or Zalo number.")
            if len(str(payload.get("giftMessage") or "")) > 500 or len(str(payload.get("notes") or "")) > 2000:
                raise DomainError(422, "VALIDATION_ERROR", "Gift message or notes exceed the allowed length.")
        if len(json.dumps(payload, ensure_ascii=False).encode()) > 64 * 1024:
            raise DomainError(413, "PAYLOAD_TOO_LARGE", "Submission payload exceeds 64 KiB.")


router = APIRouter(tags=["submissions"])


@router.post("/submissions")
async def create(
    submission: SubmissionRequest,
    request: Request,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
):
    services = request.app.state.services
    services.rate_limiter.check(
        f"submissions:{request.client.host if request.client else 'unknown'}",
        request.app.state.settings.submission_rate_limit_per_minute,
    )
    return success(services.submissions.create(submission, idempotency_key))


@router.get("/submissions/{submission_id}")
async def get_status(
    submission_id: str,
    request: Request,
    receipt_token: str = Query(alias="receiptToken", min_length=20, max_length=128),
):
    services = request.app.state.services
    result = services.submissions.status(submission_id, receipt_token)
    if result["kind"] == "pre-order" and services.commerce is not None:
        result["quote"] = services.commerce.get_quote(submission_id)
        result["order"] = services.commerce.get_order_by_submission(submission_id)
    return success(result)
