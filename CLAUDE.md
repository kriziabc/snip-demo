# Snip Demo — Agent Rules

> Keep this file in sync with `.github/copilot-instructions.md` (same content, different path).

## What this repo is

One GitHub repo. Every layer lives on its own **orphan branch** (independent history,
files at the branch root). `main` is the **superproject**: it mounts all layers as
Git submodule gitlinks and holds the build script + CI workflows.

## Layout & tech stack

| Branch | Folder on `main` | Tech | Role |
|--------|-----------------|------|------|
| `backend` | `backend/` | Bun, zero npm deps | HTTP API, in-memory Map storage |
| `frontend` | `frontend/` | Angular 19, standalone components | Web UI |
| `cli` | `cli/` | Node (CJS), zero npm deps | Terminal client |
| `bundle` | `bundle/` | **generated** | Release: server + built UI + CLI in one Bun process |
| `main` | — | Node build script, GitHub Actions | Superproject |

## API contract (change everywhere or nowhere)

| Method | Path | Body | Response |
|--------|------|------|----------|
| `POST` | `/api/links` | `{ "url": "https://…" }` | `201 { code, url, shortUrl, hits, createdAt }` · `400` on bad input |
| `GET` | `/api/links` | — | `200` array |
| `GET` | `/:code` | — | `302` → original URL (+1 hit) · `404` unknown |

Storage is **in-memory by design** — restarts wipe all links. Do not add a database.

## Key commands

```bash
# Run all layers locally (from a main checkout with submodules populated)
cd backend  && bun start                        # :3000
cd frontend && npm install && npx ng serve      # :4200
cd cli      && node cli.js ls                   # reads :3000

# Build and release bundle (from repo root on main)
node scripts/build-bundle.mjs           # dry-run, no push
node scripts/build-bundle.mjs --push    # assemble → push bundle branch → bump main pointer

# Clone with submodules (always)
git clone --recurse-submodules https://github.com/kriziabc/snip-demo.git
```

## Edit → push → pointer-bump workflow

```bash
cd backend          # or frontend / cli
# make changes, then:
git add -A && git commit -m "..." && git push

cd ..               # back to superproject (main)
git submodule update --remote backend
git add backend && git commit -m "Bump backend submodule" && git push
node scripts/build-bundle.mjs --push   # rebuild bundle and bump its pointer too
```

Layer commit and pointer-bump commit are **two separate records** — this is intentional.

## Do / Don't

| # | Rule |
|---|------|
| ✅ | Edit source files inside `backend/`, `frontend/`, or `cli/` — those are full git checkouts |
| ✅ | Run `node scripts/build-bundle.mjs --push` to update the release |
| ✅ | Keep `CLAUDE.md` and `.github/copilot-instructions.md` identical |
| ❌ | **Never hand-edit `bundle/`** — it is 100 % generated output overwritten on every build |
| ❌ | **Never add `"type": "module"`** to any `package.json` near `cli.js` — it must stay CommonJS |
| ❌ | **Never rename the Angular project** from `snip-frontend` — the build output path `dist/snip-frontend/browser/` is hard-coded in the build script |
| ❌ | **Do not add persistent storage** to the backend — in-memory is the demo's teaching point |
| ❌ | **Do not add a `push:` trigger** to `bundle.yml` — it is schedule-only on purpose (the file only exists on `main`; a push trigger would never fire for `backend`/`frontend`/`cli` pushes) |
| ❌ | **Do not change the `paths:` filter in `docker.yml`** from `bundle` to a glob — `bundle` here is the **submodule gitlink** (a `160000` tree entry), not a directory of files; the workflow fires exactly when a new bundle release is pinned |
