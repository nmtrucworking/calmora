# Senova frontend

React, TypeScript and Vite application for the Senova public site, product experiences and admin interface. It is developed as part of the [Calmora repository](../../README.md).

Run both frontend and backend from the repository root with `npm run dev`. To work on the frontend alone:

```bash
npm ci
cp .env.example .env
npm run dev
```

Local URL: http://127.0.0.1:5173. Set `VITE_API_BASE_URL` in `.env` to the running FastAPI origin. The admin requires the API and an account created by backend bootstrap.

`npm run check` runs ESLint, brand color checks, Vitest and the production build. `npm run preview` serves a built `dist` directory.

Public imagery can use a Cloudflare R2 custom domain through `VITE_R2_PUBLIC_BASE_URL`. Existing `/assets/...` paths are preserved and resolved to that domain when it is set. See the [R2 guide](../backend/docs/public-images-r2.md) before enabling it in production.

Documentation: [development](docs/development.md), [architecture](docs/architecture.md), [routes](docs/routes.md), [design system](docs/design-system.md), [deployment](docs/deployment.md).
