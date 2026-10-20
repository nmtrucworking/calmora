# Frontend development

Run the full stack from the [repository root](../../../README.md):

```bash
npm run dev
```

This starts PostgreSQL, runs backend migrations and seed import, then serves the website at `http://127.0.0.1:5173` and API at `http://127.0.0.1:8000`. Node.js 22+, Python 3.12+ and Docker Desktop are required for this default workflow. Root `npm run check` runs frontend and backend quality gates.

For frontend-only work, copy `.env.example` to `.env`, then run `npm ci` and `npm run dev` inside `apps/frontend`. The API origin comes from `VITE_API_BASE_URL`; without a running API, some public content uses local fallback data and admin operations will be unavailable.

The frontend quality gate is `npm run check` in `apps/frontend`: TypeScript/build, lint and tests. Admin requests send an HttpOnly session cookie and the CSRF token header. Public images resolve through `VITE_R2_PUBLIC_BASE_URL` when configured; see the [R2 guide](../../backend/docs/public-images-r2.md).
