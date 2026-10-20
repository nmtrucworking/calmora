"""Copy the frontend's existing public images to R2, preserving /assets/ URLs.

Run from the repository root after setting R2_* environment variables:
  python apps/backend/scripts/sync_public_images.py --execute
"""

from __future__ import annotations

import argparse
import mimetypes
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
ASSETS = ROOT / "apps/frontend/public/assets"
EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".avif"}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--execute", action="store_true", help="Upload images; otherwise show what would be uploaded")
    args = parser.parse_args()
    files = sorted(path for path in ASSETS.rglob("*") if path.is_file() and path.suffix.lower() in EXTENSIONS)
    if not args.execute:
        for path in files:
            print(f"assets/{path.relative_to(ASSETS).as_posix()}")
        print(f"Dry run: {len(files)} images. Pass --execute to upload.")
        return
    required = ("R2_ACCOUNT_ID", "R2_BUCKET", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY")
    missing = [key for key in required if not os.getenv(key)]
    if missing:
        parser.error(f"Missing environment variables: {', '.join(missing)}")
    import boto3

    client = boto3.client(
        "s3",
        endpoint_url=f"https://{os.environ['R2_ACCOUNT_ID']}.r2.cloudflarestorage.com",
        aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
        aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
        region_name="auto",
    )
    for path in files:
        key = f"assets/{path.relative_to(ASSETS).as_posix()}"
        content_type = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        with path.open("rb") as source:
            client.put_object(
                Bucket=os.environ["R2_BUCKET"],
                Key=key,
                Body=source,
                ContentType=content_type,
                CacheControl="public, max-age=86400",
            )
        print(f"Uploaded {key}")
    print(f"Uploaded {len(files)} images.")


if __name__ == "__main__":
    main()
