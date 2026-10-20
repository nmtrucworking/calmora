from __future__ import annotations

import asyncio
import io
from types import SimpleNamespace

import pytest
from fastapi import UploadFile
from PIL import Image

from app.core.config import Settings
from app.core.errors import DomainError
from app.modules import media


class FakeR2:
    def __init__(self):
        self.objects = {}

    def put_object(self, **kwargs):
        self.objects[kwargs["Key"]] = kwargs

    def list_objects_v2(self, **kwargs):
        return {"Contents": [{"Key": key, "Size": len(value["Body"])} for key, value in self.objects.items()]}


class FakeRepository:
    def __init__(self):
        self.events = []

    def audit(self, *args):
        self.events.append(args)


def request():
    repository = FakeRepository()
    settings = Settings(
        app_env="test",
        r2_account_id="account",
        r2_bucket="images",
        r2_access_key_id="key",
        r2_secret_access_key="secret",
        r2_public_base_url="https://media.example.com",
    )
    app = SimpleNamespace(
        state=SimpleNamespace(settings=settings, services=SimpleNamespace(admin=SimpleNamespace(repository=repository)))
    )
    return SimpleNamespace(app=app, state=SimpleNamespace(request_id="test-request")), repository


def png_bytes():
    buffer = io.BytesIO()
    Image.new("RGB", (24, 12), "#f6e4c4").save(buffer, format="PNG")
    return buffer.getvalue()


def test_upload_and_browse_public_r2_images(monkeypatch):
    r2 = FakeR2()
    monkeypatch.setattr(media, "_storage", lambda _: r2)
    incoming, repository = request()
    uploaded = asyncio.run(
        media.upload_public_image(
            incoming, UploadFile(filename="picture.png", file=io.BytesIO(png_bytes())), {"id": "admin-1"}
        )
    )
    image = uploaded["data"]
    assert image["url"].startswith("https://media.example.com/public/images/")
    assert image["width"] == 24 and image["height"] == 12
    assert r2.objects[image["key"]]["ContentType"] == "image/png"
    assert repository.events[0][1] == "media.upload"
    listed = asyncio.run(media.list_public_images(incoming, None, {"id": "admin-1"}))
    assert listed["data"]["images"][0]["url"] == image["url"]


def test_upload_rejects_invalid_image(monkeypatch):
    r2 = FakeR2()
    monkeypatch.setattr(media, "_storage", lambda _: r2)
    incoming, _ = request()
    with pytest.raises(DomainError) as error:
        asyncio.run(
            media.upload_public_image(
                incoming, UploadFile(filename="fake.png", file=io.BytesIO(b"not an image")), {"id": "admin-1"}
            )
        )
    assert error.value.code == "INVALID_IMAGE"
    assert not r2.objects
