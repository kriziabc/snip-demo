# Snip Backend

Single-file Bun backend for a tiny URL shortener.

## Run

```bash
bun start
```

## Environment

- `PORT` (default `3000`)
- `BASE_URL` for generated short links
- `RAILWAY_PUBLIC_DOMAIN` fallback for `BASE_URL` as `https://<domain>`
- `PUBLIC_DIR` to also serve static files (`/` maps to `index.html`)
