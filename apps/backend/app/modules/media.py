# ruff: noqa: B008
"""Authenticated image management for the public R2 media bucket."""

from __future__ import annotations

import io
from uuid import uuid4

import boto3
from fastapi import APIRouter, Depends, File, Request, UploadFile
from PIL import Image, UnidentifiedImageError

from app.core.errors import DomainError, success
from app.modules.admin import require

router = APIRouter(tags=["media"])
MAX_IMAGE_BYTES = 8 * 1024 * 1024
IMAGE_TYPES = {"JPEG": ("image/jpeg", "jpg"), "PNG": ("image/png", "png"), "WEBP": ("image/webp", "webp")}


def _storage(request: Request):
    settings = request.app.state.settings
    if not all(
        (
            settings.r2_account_id,
            settings.r2_bucket,
            settings.r2_access_key_id,
            settings.r2_secret_access_key,
            settings.r2_public_base_url,
        )
    ):
        raise DomainError(503, "MEDIA_NOT_CONFIGURED", "R2 public image storage is not configured.")
    return boto3.client(
        "s3",
        endpoint_url=f"https://{settings.r2_account_id}.r2.cloudflarestorage.com",
        aws_access_key_id=settings.r2_access_key_id,
        aws_secret_access_key=settings.r2_secret_access_key,
        region_name="auto",
    )


def _public_url(request: Request, key: str) -> str:
    return f"{request.app.state.settings.r2_public_base_url.rstrip('/')}/{key}"


@router.post("/admin/media")
async def upload_public_image(
    request: Request,
    file: UploadFile = File(...),
    identity: dict = Depends(require("catalog.write", True)),
):
    data = await file.read(MAX_IMAGE_BYTES + 1)
    if not data or len(data) > MAX_IMAGE_BYTES:
        raise DomainError(413, "IMAGE_TOO_LARGE", "Image must be 8 MB or smaller.")
    try:
        with Image.open(io.BytesIO(data)) as image:
            image.verify()
        with Image.open(io.BytesIO(data)) as image:
            kind = image.format
            width, height = image.size
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise DomainError(422, "INVALID_IMAGE", "The file is not a valid image.") from exc
    if kind not in IMAGE_TYPES or width > 8000 or height > 8000 or width < 1 or height < 1:
        raise DomainError(422, "INVALID_IMAGE", "Use a JPEG, PNG or WebP image up to 8000 pixels per side.")
    content_type, extension = IMAGE_TYPES[kind]
    key = f"public/images/{uuid4().hex}.{extension}"
    try:
        _storage(request).put_object(
            Bucket=request.app.state.settings.r2_bucket,
            Key=key,
            Body=data,
            ContentType=content_type,
            CacheControl="public, max-age=31536000, immutable",
        )
    except Exception as exc:
        request.app.state.logger.exception("r2_image_upload_failed")
        raise DomainError(503, "MEDIA_UNAVAILABLE", "Image storage is temporarily unavailable.") from exc
    request.app.state.services.admin.repository.audit(
        identity["id"],
        "media.upload",
        "media",
        key,
        {"contentType": content_type, "bytes": len(data)},
        getattr(request.state, "request_id", None),
    )
    return success({"key": key, "url": _public_url(request, key), "width": width, "height": height})


@router.get("/admin/media")
async def list_public_images(
    request: Request,
    cursor: str | None = None,
    _: dict = Depends(require("catalog.read")),
):
    params = {"Bucket": request.app.state.settings.r2_bucket, "Prefix": "public/images/", "MaxKeys": 48}
    if cursor:
        params["ContinuationToken"] = cursor
    try:
        result = _storage(request).list_objects_v2(**params)
    except Exception as exc:
        request.app.state.logger.exception("r2_image_list_failed")
        raise DomainError(503, "MEDIA_UNAVAILABLE", "Image storage is temporarily unavailable.") from exc
    images = [
        {"key": item["Key"], "url": _public_url(request, item["Key"]), "size": item["Size"]}
        for item in result.get("Contents", [])
    ]
    return success({"images": images, "nextCursor": result.get("NextContinuationToken")})
