# Calmora / Senova Backend

FastAPI backend cho website Calmora và trải nghiệm sản phẩm Senova. Phiên bản hiện tại cung cấp catalog, QR experience, form submission và analytics ingestion; dữ liệu vận hành được lưu bằng PostgreSQL.

## Chạy local

Khuyến nghị chạy toàn bộ website, API và PostgreSQL từ [root repository](../../README.md) bằng `npm run dev`. Lệnh này cài dependency khi cần, tạo `.env` còn thiếu, chạy migration/seed và khởi động hai web server. `npm run check` chạy quality gate của cả hai ứng dụng.

Nếu chỉ làm việc với backend, dùng các lệnh bên dưới sau khi đã cấp PostgreSQL và `DATABASE_URL`. File `.env.example` chứa URL trùng với PostgreSQL trong `compose.yaml` tại root. Chạy `docker compose up -d db` từ root để bật database này.

```powershell
cd apps/backend
python -m pip install -r requirements.txt
Copy-Item .env.example .env
python -m uvicorn app.main:app --reload --port 8000 --env-file .env
```

Trước khi khởi động, tạo database PostgreSQL và cập nhật `DATABASE_URL` trong `.env`. Có thể dùng PostgreSQL local, Render Postgres hoặc Supabase Postgres; backend kết nối trực tiếp bằng Psycopg và không cần SDK Supabase.

Khởi tạo hoặc nâng cấp schema và import seed idempotent trước khi chạy app:

```powershell
python -m alembic upgrade head
python -m app.seed_import
```

Tạo admin đầu tiên bằng CLI sau khi migration (không commit mật khẩu):

```powershell
$env:ADMIN_EMAIL="admin@example.com"
$env:ADMIN_NAME="Administrator"
$env:ADMIN_PASSWORD="use-a-secret-with-at-least-12-characters"
python -m app.bootstrap_admin
Remove-Item Env:ADMIN_PASSWORD
```

Khi deploy, có thể cấu hình `ADMIN_EMAIL`, `ADMIN_NAME` và `ADMIN_PASSWORD` trong environment.
Backend sẽ tự tạo admin khi khởi động nếu email chưa tồn tại. Sau lần deploy đầu tiên,
xóa cả `ADMIN_EMAIL` và `ADMIN_PASSWORD` khỏi environment; bootstrap không ghi đè mật khẩu của
tài khoản hiện hữu.

Admin API dùng session cookie HttpOnly 8 giờ. Frontend phải gửi `credentials: include`; các mutation đồng thời gửi giá trị cookie `senova_admin_csrf` trong header `X-CSRF-Token`. Chạy bootstrap lại với cùng email không ghi đè tài khoản hiện hữu.

Content workflow nằm dưới `/api/v1/admin/content-*`; public read dùng `GET /api/v1/content/{contentKey}` và chỉ trả revision đang publish. Revision đã publish không thể sửa trực tiếp; cần tạo revision draft mới.

QR content admin nằm dưới `/api/v1/admin/qr-contents` và `/admin/qr-overrides`. Public experience chỉ đọc content `published` cùng override `active`; thao tác activate QR bị từ chối nếu product/version/locale chưa publish.

Ứng dụng chỉ kiểm tra kết nối lúc startup; không tự tạo hoặc thay đổi schema. Migration production phải chạy như một bước deploy riêng.

API mặc định ở `http://localhost:8000`, Swagger UI ở `http://localhost:8000/docs`.

## Deploy trên Render

Cấu hình Web Service với các giá trị sau:

- Root Directory: `apps/backend`
- Build Command: `./render-build.sh`
- Start Command: `python -m uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Health Check Path: `/api/v1/health`

Build script cài dependency, chạy Alembic migration và import seed idempotent trước khi Render khởi động web process. File `.python-version` ghim runtime ở Python 3.12, cùng phiên bản với CI.

Nếu một nền tảng bị cấu hình chạy thẳng web process trên database hoàn toàn trống, startup có một lớp bảo vệ khởi tạo schema và seed dưới PostgreSQL advisory lock. Lớp bảo vệ này chỉ xử lý lần khởi tạo đầu tiên; các migration của những release tiếp theo vẫn phải chạy qua build/pre-deploy command.

## Kiểm thử

```powershell
cd apps/backend
python -m pytest -q
```

Quality gate đầy đủ (bao gồm script quản lý ảnh R2):

```powershell
python -m ruff format --check app migrations tests scripts
python -m ruff check app migrations tests scripts
python -m mypy app
python -m pytest -q
```

## Versioning và submission receipt

- Các route public hiện tại vẫn hoạt động dưới `/api` trong giai đoạn chuyển đổi.
- Contract versioned được expose song song dưới `/api/v1`. Chưa có ngày sunset cho `/api`; mọi deprecation phải được thông báo ít nhất một release trước.
- `POST /api/submissions` trả cả `id` và `receiptToken`. Tra cứu public bắt buộc gọi `GET /api/submissions/{id}?receiptToken=...`; response không chứa payload/PII.
- `pre-order` bắt buộc có `phone` và `items[]`. Backend chỉ nhận `productId`, `variantId`, `quantity` rồi tự snapshot tên product/variant từ catalog; label/price từ client bị bỏ qua.
- Lead status canonical là `new → contacted → qualified → closed`. Mapping legacy được khóa trong `app/modules/lead_status.py`; migration dữ liệu được thực hiện ở BE-106 và phải báo lỗi với giá trị lạ.

Xem contract và ghi chú vận hành tại [`docs/02-current-implementation.md`](./docs/02-current-implementation.md).

## Ảnh public trên Cloudflare R2

Admin có thể upload, tìm và duyệt ảnh public qua API media. Cấu hình bucket, custom domain và các biến `R2_*` theo [hướng dẫn R2](./docs/public-images-r2.md). Chỉ bật upload trên môi trường đã đặt đủ thông tin R2; không commit access key vào repository.
