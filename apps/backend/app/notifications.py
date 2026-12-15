# ruff: noqa: E501
"""Durable transactional notifications. The Zalo endpoint is an approved gateway, not a raw OA API."""

from __future__ import annotations

import json
import logging
import smtplib
import time
from datetime import UTC, datetime, timedelta
from email.message import EmailMessage
from typing import Any
from uuid import uuid4

import httpx
from sqlalchemy import Engine, text
from sqlalchemy.engine import Connection
from sqlalchemy.exc import OperationalError

from app.core.config import Settings, get_settings
from app.db.session import get_engine


def enqueue_commerce_event(
    db: Connection,
    *,
    event: str,
    event_key: str,
    submission_id: str,
    customer: dict[str, Any],
    details: dict[str, Any] | None = None,
) -> None:
    """Call inside the business transaction so a committed state always has a message."""
    now = datetime.now(UTC)
    payload = {"submissionId": submission_id, **(details or {})}
    for channel, recipient in (
        ("email", customer.get("email")),
        ("zalo", customer.get("zalo") or customer.get("phone")),
    ):
        if not isinstance(recipient, str) or not recipient.strip():
            continue
        db.execute(
            text(
                "INSERT INTO notification_outbox(id,dedupe_key,event_type,channel,recipient,payload,status,attempts,"
                "available_at,created_at,updated_at) VALUES (:id,:key,:event,:channel,:recipient,CAST(:payload AS jsonb),"
                "'pending',0,:now,:now,:now) ON CONFLICT (dedupe_key) DO NOTHING"
            ),
            {
                "id": str(uuid4()),
                "key": f"{event_key}:{channel}",
                "event": event,
                "channel": channel,
                "recipient": recipient.strip(),
                "payload": json.dumps(payload, ensure_ascii=False),
                "now": now,
            },
        )


def available_channels(settings: Settings) -> list[str]:
    channels = []
    if settings.smtp_host and settings.smtp_from:
        channels.append("email")
    elif settings.app_env in ("development", "test", "local"):
        channels.append("email")
    if settings.zalo_gateway_url and settings.zalo_gateway_token:
        channels.append("zalo")
    elif settings.app_env in ("development", "test", "local"):
        channels.append("zalo")
    return channels


def claim_one(engine: Engine, channels: list[str]) -> dict[str, Any] | None:
    if not channels:
        return None
    now = datetime.now(UTC)
    with engine.begin() as db:
        row = (
            db.execute(
                text(
                    "SELECT * FROM notification_outbox WHERE channel = ANY(:channels) AND "
                    "((status='pending' AND available_at<=:now) OR "
                    "(status='sending' AND locked_at<:stale)) "
                    "ORDER BY available_at,id FOR UPDATE SKIP LOCKED LIMIT 1"
                ),
                {"channels": channels, "now": now, "stale": now - timedelta(minutes=5)},
            )
            .mappings()
            .first()
        )
        if not row:
            return None
        db.execute(
            text(
                "UPDATE notification_outbox SET status='sending',attempts=attempts+1,locked_at=:now,updated_at=:now WHERE id=:id"
            ),
            {"id": row["id"], "now": now},
        )
        return dict(row)


def _message(job: dict[str, Any]) -> tuple[str, str]:
    event = job["event_type"]
    details = job["payload"]
    request_id = details["submissionId"]
    if event == "request_received":
        return (
            f"Senova: Đã tiếp nhận yêu cầu đặt trước {request_id}",
            f"Trân trọng cảm ơn Quý khách đã gửi yêu cầu đặt trước tại Senova (Mã yêu cầu: {request_id}). "
            f"Concierge Senova đang kiểm tra cấu hình, giá và lịch giao hàng, sau đó sẽ liên hệ trực tiếp với Quý khách. "
            f"Quý khách chưa cần thanh toán ở bước này.",
        )
    if event == "quote_sent":
        amount = f"{details['totalAmount']:,}".replace(",", ".")
        return (
            f"Senova: Báo giá độc bản cho yêu cầu {request_id}",
            f"Báo giá chính thức cho yêu cầu {request_id}: {amount} VND. "
            f"Kính mời Quý khách mở trang Theo dõi yêu cầu trên website Senova để duyệt báo giá trước {details['expiresAt']}.",
        )
    if event == "quote_accepted":
        return (
            f"Senova: Đã tiếp nhận xác nhận đơn hàng {details['orderId']}",
            f"Đơn hàng {details['orderId']} đã được ghi nhận thành công. "
            f"Senova sẽ hoàn thiện đóng gói lụa và liên hệ lần cuối trước khi giao nhận.",
        )
    if event == "order_updated":
        return (
            f"Senova: Cập nhật tiến độ đơn hàng {details['orderId']}",
            f"Đơn hàng {details['orderId']} đã chuyển sang trạng thái: {details['status']}. "
            f"Trạng thái thanh toán: {details['paymentStatus']}.",
        )
    raise ValueError(f"Unsupported notification event: {event}")


def deliver(job: dict[str, Any], settings: Settings) -> None:
    subject, body = _message(job)
    if job["channel"] == "email":
        if settings.smtp_host and settings.smtp_from:
            message = EmailMessage()
            message["From"] = settings.smtp_from
            message["To"] = job["recipient"]
            message["Subject"] = subject
            message.set_content(body)
            with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as smtp:
                if settings.smtp_starttls:
                    smtp.starttls()
                if settings.smtp_username:
                    smtp.login(settings.smtp_username, settings.smtp_password)
                smtp.send_message(message)
        else:
            import logging

            logging.getLogger("senova.notifications").info(
                f"[SIMULATED EMAIL DISPATCHED] To: {job['recipient']} | Subject: {subject} | Body: {body}"
            )
    elif job["channel"] == "zalo":
        if settings.zalo_gateway_url and settings.zalo_gateway_token:
            response = httpx.post(
                settings.zalo_gateway_url,
                headers={
                    "Authorization": f"Bearer {settings.zalo_gateway_token}",
                    "Idempotency-Key": job["dedupe_key"],
                },
                json={
                    "event": job["event_type"],
                    "phone": job["recipient"],
                    "templateData": {**job["payload"], "body": body},
                },
                timeout=15,
            )
            response.raise_for_status()
        else:
            import logging

            logging.getLogger("senova.notifications").info(
                f"[SIMULATED ZALO OA DISPATCHED] Phone: {job['recipient']} | Event: {job['event_type']} | Body: {body}"
            )
    else:
        raise ValueError("Unsupported notification channel")


def process_one(engine: Engine, settings: Settings) -> bool:
    job = claim_one(engine, available_channels(settings))
    if not job:
        return False
    now = datetime.now(UTC)
    try:
        deliver(job, settings)
    except Exception as exc:  # external providers can fail independently of orders
        attempts = job["attempts"] + 1
        status = "failed" if attempts >= 5 else "pending"
        retry_at = now + timedelta(seconds=min(3600, 30 * 2 ** (attempts - 1)))
        with engine.begin() as db:
            db.execute(
                text(
                    "UPDATE notification_outbox SET status=:status,available_at=:retry,locked_at=NULL,last_error=:error,updated_at=:now WHERE id=:id"
                ),
                {
                    "id": job["id"],
                    "status": status,
                    "retry": retry_at,
                    "error": f"{type(exc).__name__}: {str(exc)[:500]}",
                    "now": now,
                },
            )
    else:
        with engine.begin() as db:
            db.execute(
                text(
                    "UPDATE notification_outbox SET status='sent',locked_at=NULL,last_error=NULL,updated_at=:now WHERE id=:id"
                ),
                {"id": job["id"], "now": now},
            )
    return True


def run_worker() -> None:
    logger = logging.getLogger(__name__)
    settings = get_settings()
    engine = get_engine()
    while True:
        try:
            processed = process_one(engine, settings)
        except OperationalError as exc:
            engine.dispose()
            logger.warning("Notification worker database connection unavailable (%s); retrying in 3s", exc)
            time.sleep(3)
            continue
        if not processed:
            time.sleep(3)


if __name__ == "__main__":
    run_worker()
