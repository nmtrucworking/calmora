# ruff: noqa: E501
from __future__ import annotations

import json
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import uuid4

from sqlalchemy import Engine, text

from app.core.errors import DomainError
from app.notifications import enqueue_commerce_event


def _public_quote(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "status": row["status"],
        "version": row["version"],
        "items": row["items"],
        "subtotalAmount": row["subtotal_amount"],
        "shippingAmount": row["shipping_amount"],
        "totalAmount": row["total_amount"],
        "currency": row["currency"],
        "note": row["note"],
        "expiresAt": row["expires_at"].isoformat(),
        "expired": row["expires_at"] <= datetime.now(UTC),
    }


def _public_order(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": row["id"],
        "status": row["status"],
        "paymentMethod": row["payment_method"],
        "paymentStatus": row["payment_status"],
        "totalAmount": row["total_amount"],
        "currency": row["currency"],
        "createdAt": row["created_at"].isoformat(),
        "updatedAt": row["updated_at"].isoformat(),
    }


class CommerceRepository:
    def __init__(self, engine: Engine | Any):
        self._engine_source = engine

    @property
    def engine(self) -> Engine:
        return self._engine_source if isinstance(self._engine_source, Engine) else self._engine_source.engine

    def get_quote(self, submission_id: str) -> dict[str, Any] | None:
        with self.engine.connect() as db:
            row = (
                db.execute(text("SELECT * FROM commerce_quotes WHERE submission_id=:id"), {"id": submission_id})
                .mappings()
                .first()
            )
        return _public_quote(dict(row)) if row else None

    def get_order_by_submission(self, submission_id: str) -> dict[str, Any] | None:
        with self.engine.connect() as db:
            row = (
                db.execute(text("SELECT * FROM orders WHERE submission_id=:id"), {"id": submission_id})
                .mappings()
                .first()
            )
        return _public_order(dict(row)) if row else None

    def send_quote(
        self,
        submission_id: str,
        actor_id: str,
        prices: dict[str, int],
        shipping_amount: int,
        note: str,
        expires_days: int,
    ) -> dict[str, Any]:
        now = datetime.now(UTC)
        with self.engine.begin() as db:
            submission = (
                db.execute(text("SELECT kind,payload FROM submissions WHERE id=:id FOR UPDATE"), {"id": submission_id})
                .mappings()
                .first()
            )
            if not submission or submission["kind"] != "pre-order":
                raise DomainError(404, "REQUEST_NOT_FOUND", "Preorder request was not found.")
            if db.execute(text("SELECT 1 FROM orders WHERE submission_id=:id"), {"id": submission_id}).first():
                raise DomainError(409, "ORDER_EXISTS", "This request already has an order.")
            existing = (
                db.execute(
                    text("SELECT status,version FROM commerce_quotes WHERE submission_id=:id FOR UPDATE"),
                    {"id": submission_id},
                )
                .mappings()
                .first()
            )
            if existing and existing["status"] != "sent":
                raise DomainError(409, "QUOTE_LOCKED", "This quote can no longer be changed.")
            request_items = submission["payload"].get("items") or []
            if not submission["payload"].get("shippingAddress"):
                raise DomainError(422, "ADDRESS_REQUIRED", "Collect a complete delivery address before quoting.")
            expected_keys = {f"{item['productId']}:{item['variantId']}" for item in request_items}
            if not request_items or set(prices) != expected_keys:
                raise DomainError(422, "QUOTE_ITEMS_MISMATCH", "Quote every requested product variant exactly once.")
            items = []
            subtotal = 0
            for item in request_items:
                key = f"{item['productId']}:{item['variantId']}"
                unit_price = prices[key]
                if (
                    isinstance(unit_price, bool)
                    or not isinstance(unit_price, int)
                    or unit_price <= 0
                    or unit_price > 1_000_000_000
                ):
                    raise DomainError(422, "INVALID_PRICE", "Every unit price must be a positive VND amount.")
                line_total = unit_price * item["quantity"]
                subtotal += line_total
                items.append({**item, "unitPrice": unit_price, "lineTotal": line_total})
            if subtotal + shipping_amount > 100_000_000_000:
                raise DomainError(422, "INVALID_TOTAL", "Quote total exceeds the allowed amount.")
            values = {
                "id": submission_id,
                "items": json.dumps(items, ensure_ascii=False),
                "subtotal": subtotal,
                "shipping": shipping_amount,
                "total": subtotal + shipping_amount,
                "note": note,
                "expiry": now + timedelta(days=expires_days),
                "actor": actor_id,
                "now": now,
            }
            if existing:
                db.execute(
                    text(
                        "UPDATE commerce_quotes SET status='sent',version=version+1,items=CAST(:items AS jsonb),"
                        "subtotal_amount=:subtotal,shipping_amount=:shipping,total_amount=:total,note=:note,"
                        "expires_at=:expiry,created_by=:actor,updated_at=:now WHERE submission_id=:id"
                    ),
                    values,
                )
            else:
                db.execute(
                    text(
                        "INSERT INTO commerce_quotes(submission_id,status,version,items,subtotal_amount,shipping_amount,"
                        "total_amount,currency,stock_confirmed,note,expires_at,created_by,created_at,updated_at) "
                        "VALUES (:id,'sent',1,CAST(:items AS jsonb),:subtotal,:shipping,:total,'VND',true,:note,:expiry,:actor,:now,:now)"
                    ),
                    values,
                )
            db.execute(
                text("UPDATE submissions SET status='qualified',updated_at=:now WHERE id=:id"),
                {"id": submission_id, "now": now},
            )
            row = (
                db.execute(text("SELECT * FROM commerce_quotes WHERE submission_id=:id"), {"id": submission_id})
                .mappings()
                .one()
            )
            enqueue_commerce_event(
                db,
                event="quote_sent",
                event_key=f"quote:{submission_id}:{row['version']}",
                submission_id=submission_id,
                customer=submission["payload"],
                details={"totalAmount": row["total_amount"], "expiresAt": row["expires_at"].isoformat()},
            )
        return _public_quote(dict(row))

    def accept_quote(self, submission_id: str, version: int, payment_method: str) -> dict[str, Any]:
        now = datetime.now(UTC)
        with self.engine.begin() as db:
            quote = (
                db.execute(
                    text("SELECT * FROM commerce_quotes WHERE submission_id=:id FOR UPDATE"), {"id": submission_id}
                )
                .mappings()
                .first()
            )
            if not quote:
                raise DomainError(404, "QUOTE_NOT_FOUND", "Quote was not found.")
            existing = (
                db.execute(text("SELECT * FROM orders WHERE submission_id=:id"), {"id": submission_id})
                .mappings()
                .first()
            )
            if existing:
                if existing["quote_version"] == version and existing["payment_method"] == payment_method:
                    return _public_order(dict(existing))
                raise DomainError(409, "ORDER_EXISTS", "The request has already been accepted with different terms.")
            if quote["status"] != "sent" or quote["version"] != version or quote["expires_at"] <= now:
                raise DomainError(
                    409, "QUOTE_NOT_CURRENT", "The quote has expired or changed. Refresh before accepting."
                )
            order_id = f"SNV-{now.strftime('%Y%m%d')}-{uuid4().hex[:8].upper()}"
            submission = (
                db.execute(text("SELECT payload FROM submissions WHERE id=:id"), {"id": submission_id}).mappings().one()
            )
            request_payload = submission["payload"]
            snapshot = {
                "items": quote["items"],
                "shippingAmount": quote["shipping_amount"],
                "note": quote["note"],
                "shippingAddress": request_payload["shippingAddress"],
                "customer": {key: request_payload.get(key) for key in ("name", "email", "phone", "zalo")},
                "giftMessage": request_payload.get("giftMessage"),
                "deliveryPreference": request_payload.get("deliveryPreference"),
            }
            db.execute(
                text(
                    "INSERT INTO orders(id,submission_id,quote_version,status,payment_method,payment_status,total_amount,"
                    "currency,snapshot,created_at,updated_at) VALUES (:order_id,:id,:version,'pending_confirmation',"
                    ":method,'unpaid',:total,'VND',CAST(:snapshot AS jsonb),:now,:now)"
                ),
                {
                    "order_id": order_id,
                    "id": submission_id,
                    "version": version,
                    "method": payment_method,
                    "total": quote["total_amount"],
                    "snapshot": json.dumps(snapshot, ensure_ascii=False),
                    "now": now,
                },
            )
            db.execute(
                text("UPDATE commerce_quotes SET status='accepted',updated_at=:now WHERE submission_id=:id"),
                {"id": submission_id, "now": now},
            )
            db.execute(
                text("UPDATE submissions SET status='closed',updated_at=:now WHERE id=:id"),
                {"id": submission_id, "now": now},
            )
            db.execute(
                text(
                    "INSERT INTO order_events(id,order_id,from_status,to_status,note,created_at) VALUES (:event,:order_id,NULL,'pending_confirmation','Customer accepted quote',:now)"
                ),
                {"event": str(uuid4()), "order_id": order_id, "now": now},
            )
            row = db.execute(text("SELECT * FROM orders WHERE id=:id"), {"id": order_id}).mappings().one()
            enqueue_commerce_event(
                db,
                event="quote_accepted",
                event_key=f"order:{order_id}:created",
                submission_id=submission_id,
                customer=request_payload,
                details={"orderId": order_id},
            )
        return _public_order(dict(row))

    def list_orders(self, status: str | None = None, limit: int = 100) -> list[dict[str, Any]]:
        where = "WHERE o.status=:status" if status else ""
        with self.engine.connect() as db:
            rows = (
                db.execute(
                    text(
                        f"SELECT o.*,s.payload->>'name' customer_name,s.payload->>'email' customer_email "
                        f"FROM orders o JOIN submissions s ON s.id=o.submission_id {where} "
                        "ORDER BY o.created_at DESC LIMIT :limit"
                    ),
                    {"status": status, "limit": limit},
                )
                .mappings()
                .all()
            )
        return [
            {
                **_public_order(dict(row)),
                "submissionId": row["submission_id"],
                "customerName": row["customer_name"],
                "customerEmail": row["customer_email"],
            }
            for row in rows
        ]

    def update_order(
        self, order_id: str, actor_id: str, status: str, payment_status: str | None, note: str
    ) -> dict[str, Any]:
        transitions = {
            "pending_confirmation": {"confirmed", "cancelled"},
            "confirmed": {"preparing", "cancelled"},
            "preparing": {"shipped", "cancelled"},
            "shipped": {"delivered"},
            "delivered": set(),
            "cancelled": set(),
        }
        now = datetime.now(UTC)
        with self.engine.begin() as db:
            current = (
                db.execute(text("SELECT * FROM orders WHERE id=:id FOR UPDATE"), {"id": order_id}).mappings().first()
            )
            if not current:
                raise DomainError(404, "ORDER_NOT_FOUND", "Order was not found.")
            if status != current["status"] and status not in transitions[current["status"]]:
                raise DomainError(409, "INVALID_ORDER_TRANSITION", "Order status transition is not allowed.")
            next_payment = payment_status or current["payment_status"]
            if next_payment == "paid" and status == "cancelled":
                raise DomainError(409, "REFUND_REQUIRED", "Record the refund before cancelling a paid order.")
            if current["payment_status"] == "paid" and next_payment == "unpaid":
                raise DomainError(409, "INVALID_PAYMENT_TRANSITION", "Paid orders cannot become unpaid.")
            if next_payment == "refunded" and current["payment_status"] != "paid":
                raise DomainError(409, "INVALID_PAYMENT_TRANSITION", "Only paid orders can be refunded.")
            if status == "delivered" and next_payment != "paid":
                raise DomainError(409, "PAYMENT_NOT_RECORDED", "Record payment before completing delivery.")
            db.execute(
                text("UPDATE orders SET status=:status,payment_status=:payment,updated_at=:now WHERE id=:id"),
                {"id": order_id, "status": status, "payment": next_payment, "now": now},
            )
            db.execute(
                text(
                    "INSERT INTO order_events(id,order_id,actor_id,from_status,to_status,note,created_at) "
                    "VALUES (:event,:id,:actor,:previous,:status,:note,:now)"
                ),
                {
                    "event": str(uuid4()),
                    "id": order_id,
                    "actor": actor_id,
                    "previous": current["status"],
                    "status": status,
                    "note": note,
                    "now": now,
                },
            )
            row = db.execute(text("SELECT * FROM orders WHERE id=:id"), {"id": order_id}).mappings().one()
            if status != current["status"] or next_payment != current["payment_status"]:
                customer = current["snapshot"]["customer"]
                enqueue_commerce_event(
                    db,
                    event="order_updated",
                    event_key=f"order:{order_id}:{now.isoformat()}",
                    submission_id=current["submission_id"],
                    customer=customer,
                    details={"orderId": order_id, "status": status, "paymentStatus": next_payment},
                )
        return _public_order(dict(row))
