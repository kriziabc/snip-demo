# Snip Demo

One-backend, two-clients URL shortener demonstrating a **branch-per-layer + Git submodules** architecture.

## Layout

| Branch / folder | Tech | Description |
|---|---|---|
| `backend` / `backend/` | Bun, zero-deps | HTTP API server with in-memory storage |
| `frontend` / `frontend/` | Angular 19 | Web UI talking to the API |
| `cli` / `cli/` | Node, zero-deps | Terminal client |
| `bundle` / `bundle/` | generated | Release branch: API + built UI + CLI in one process |
| `main` | — | Superproject (this branch) |

Each layer lives on its own **orphan branch** (independent history, files at the branch root). `main` mounts them all as submodules via gitlinks.

## API contract

| Method | Path | Body | Response |
|---|---|---|---|
| `POST` | `/api/links` | `{ "url": "https://…" }` | `201 { code, url, shortUrl, hits, createdAt }` · `400` on bad input |
| `GET`  | `/api/links` | — | `200` array of all links |
| `GET`  | `/:code`     | — | `302` → original URL (+1 hit) · `404` if unknown |

Storage is in-memory — restarts clear all links, by design.

## Clone

Always clone with `--recurse-submodules`, otherwise submodule folders will be empty:

```bash
git clone --recurse-submodules https://github.com/kriziabc/snip-demo.git
cd snip-demo
```

## Run all three layers

Open three terminals from the `main` checkout:

```bash
# Terminal 1 — backend (port 3000)
cd backend && bun start

# Terminal 2 — frontend (port 4200)
cd frontend && npm install && npx ng serve

# Terminal 3 — CLI
cd cli && node cli.js ls
```

## Update workflow

After changing code in any layer branch:

```bash
cd backend                            # (or frontend / cli)
# ... edit, then:
git add -A && git commit -m "..." && git push

cd ..                                 # back to superproject
git submodule update --remote backend
git add backend && git commit -m "Bump backend submodule" && git push
node scripts/build-bundle.mjs --push  # rebuild and release the bundle
```

Layer commit and pointer-bump commit are two separate records. In exchange, `main` is always a pinned, reproducible snapshot.
