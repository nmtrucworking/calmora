# ruff: noqa: B008, E501
from __future__ import annotations

from datetime import UTC, datetime
from typing import Any, Literal

from fastapi import APIRouter, Depends, Query, Request
from pydantic import BaseModel, Field
from sqlalchemy import text

from app.core.errors import DomainError, success
from app.modules.admin import require

router = APIRouter(tags=["commerce"])


class QuoteWrite(BaseModel):
    unitPrices: dict[str, int] = Field(min_length=1, max_length=100)
    shippingAmount: int = Field(ge=0, le=1_000_000_000)
    stockConfirmed: bool
    note: str = Field(default="", max_length=2000)
    expiresDays: int = Field(default=7, ge=1, le=30)


class QuoteAccept(BaseModel):
    receiptToken: str = Field(min_length=20, max_length=128)
    quoteVersion: int = Field(ge=1)
    paymentMethod: Literal["COD", "BANK_TRANSFER"]


class OrderUpdate(BaseModel):
    status: Literal["pending_confirmation", "confirmed", "preparing", "shipped", "delivered", "cancelled"]
    paymentStatus: Literal["unpaid", "paid", "refunded"] | None = None
    note: str = Field(default="", max_length=2000)


def commerce_repository(request: Request):
    repository = request.app.state.services.commerce
    if repository is None:
        raise DomainError(503, "COMMERCE_UNAVAILABLE", "Commerce persistence is unavailable.")
    return repository


@router.post("/admin/submissions/{submission_id}/quote")
async def send_quote(
    submission_id: str,
    payload: QuoteWrite,
    request: Request,
    identity: dict[str, Any] = Depends(require("submissions.write", True)),
):
    if not payload.stockConfirmed:
        raise DomainError(422, "STOCK_CONFIRMATION_REQUIRED", "Confirm availability before sending a quote.")
    quote = commerce_repository(request).send_quote(
        submission_id,
        identity["id"],
        payload.unitPrices,
        payload.shippingAmount,
        payload.note,
        payload.expiresDays,
    )
    request.app.state.services.admin.repository.audit(
        identity["id"],
        "commerce.quote_sent",
        "submission",
        submission_id,
        {"version": quote["version"], "totalAmount": quote["totalAmount"]},
        getattr(request.state, "request_id", None),
    )
    return success(quote)


@router.get("/admin/submissions/{submission_id}/quote")
async def get_admin_quote(
    submission_id: str,
    request: Request,
    _: dict[str, Any] = Depends(require("submissions.read")),
):
    return success(commerce_repository(request).get_quote(submission_id))


@router.post("/submissions/{submission_id}/accept-quote")
async def accept_quote(submission_id: str, payload: QuoteAccept, request: Request):
    services = request.app.state.services
    services.rate_limiter.check(
        f"quote-accept:{request.client.host if request.client else 'unknown'}",
        request.app.state.settings.submission_rate_limit_per_minute,
    )
    receipt = services.submissions.status(submission_id, payload.receiptToken)
    if receipt["kind"] != "pre-order":
        raise DomainError(404, "QUOTE_NOT_FOUND", "Quote was not found.")
    order = commerce_repository(request).accept_quote(submission_id, payload.quoteVersion, payload.paymentMethod)
    return success(order)


@router.get("/admin/orders")
async def list_orders(
    request: Request,
    status: str | None = Query(default=None),
    _: dict[str, Any] = Depends(require("submissions.read")),
):
    if status and status not in {"pending_confirmation", "confirmed", "preparing", "shipped", "delivered", "cancelled"}:
        raise DomainError(422, "INVALID_STATUS", "Unknown order status.")
    return success(commerce_repository(request).list_orders(status))


@router.patch("/admin/orders/{order_id}")
async def update_order(
    order_id: str,
    payload: OrderUpdate,
    request: Request,
    identity: dict[str, Any] = Depends(require("submissions.write", True)),
):
    order = commerce_repository(request).update_order(
        order_id,
        identity["id"],
        payload.status,
        payload.paymentStatus,
        payload.note,
    )
    request.app.state.services.admin.repository.audit(
        identity["id"],
        "commerce.order_updated",
        "order",
        order_id,
        {"status": order["status"], "paymentStatus": order["paymentStatus"]},
        getattr(request.state, "request_id", None),
    )
    return success(order)


@router.get("/admin/notifications")
async def list_notifications(
    request: Request,
    _: dict[str, Any] = Depends(require("submissions.read")),
):
    with commerce_repository(request).engine.connect() as db:
        rows = (
            db.execute(
                text(
                    "SELECT id,event_type,channel,recipient,status,attempts,last_error,created_at,updated_at "
                    "FROM notification_outbox ORDER BY created_at DESC LIMIT 100"
                )
            )
            .mappings()
            .all()
        )
    return success(
        [
            {
                "id": row["id"],
                "eventType": row["event_type"],
                "channel": row["channel"],
                "recipient": row["recipient"],
                "status": row["status"],
                "attempts": row["attempts"],
                "lastError": row["last_error"],
                "createdAt": row["created_at"].isoformat(),
                "updatedAt": row["updated_at"].isoformat(),
            }
            for row in rows
        ]
    )


@router.post("/admin/notifications/{notification_id}/retry")
async def retry_notification(
    notification_id: str,
    request: Request,
    identity: dict[str, Any] = Depends(require("submissions.write", True)),
):
    with commerce_repository(request).engine.begin() as db:
        row = db.execute(
            text(
                "UPDATE notification_outbox SET status='pending',attempts=0,available_at=:now,last_error=NULL,updated_at=:now "
                "WHERE id=:id AND status='failed' RETURNING id"
            ),
            {"id": notification_id, "now": datetime.now(UTC)},
        ).first()
        if not row:
            raise DomainError(409, "NOTIFICATION_NOT_RETRYABLE", "Only failed notifications can be retried.")
    request.app.state.services.admin.repository.audit(
        identity["id"],
        "commerce.notification_retry",
        "notification",
        notification_id,
        {},
        getattr(request.state, "request_id", None),
    )
    return success({"id": notification_id, "status": "pending"})
