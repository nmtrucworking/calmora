# Public images on Cloudflare R2

## Provisioning

1. Create an R2 bucket for Senova public media and connect a public **custom domain** in Cloudflare R2 bucket settings. Do not use the rate-limited `r2.dev` address for production.
2. Create an R2 API token scoped to object read/write on that bucket. Set `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_PUBLIC_BASE_URL` on the backend. `R2_PUBLIC_BASE_URL` is the HTTPS custom-domain URL without a trailing slash.
3. Copy current site images with `python apps/backend/scripts/sync_public_images.py --execute` from the repository root. The script uploads each file in `apps/frontend/public/assets` using an `assets/...` key. It prints the keys before uploading when run without `--execute`.
4. Set `VITE_R2_PUBLIC_BASE_URL` to the same custom-domain URL when building the frontend. Authored `/assets/...` image paths then resolve to the R2 custom domain. Existing local assets remain a development fallback when this value is empty.
5. In admin, open a product, upload a JPEG/PNG/WebP (8 MB maximum) or browse the R2 library, select the image, then save the product. Uploaded objects use immutable unique keys under `public/images/`.

The backend exposes `POST /api/v1/admin/media` and `GET /api/v1/admin/media`. Both require an admin session. Upload also requires `catalog.write` and a CSRF token; browsing requires `catalog.read`. The public custom domain serves images directly, while bucket listing remains authenticated. Image bytes are checked with Pillow before upload; the declared filename and MIME type are not trusted.

The upload endpoint caps the request at 10 MiB and image data at 8 MiB. Other API requests keep the existing body limit. R2 credentials are never sent to the browser. If R2 is not configured, media endpoints return `MEDIA_NOT_CONFIGURED`.

Cloudflare setup references: [R2 public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/) and [boto3 R2 endpoint](https://developers.cloudflare.com/r2/examples/aws/boto3/).
