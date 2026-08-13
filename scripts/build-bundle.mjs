#!/usr/bin/env node
/**
 * scripts/build-bundle.mjs
 *
 * Assembles the `bundle` release branch from the backend, frontend, and cli
 * source branches, then (with --push) commits and pushes the result.
 *
 * Safe to run repeatedly — every mutating step is guarded so the script is a
 * no-op when nothing has changed.
 *
 * Usage:
 *   node scripts/build-bundle.mjs          # assemble only, no push
 *   node scripts/build-bundle.mjs --push   # assemble + push bundle + main
 */

import { execSync } from 'child_process';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'fs';
import { join, resolve } from 'path';

const PUSH = process.argv.includes('--push');
const ROOT = resolve(import.meta.dirname, '..');

function run(cmd, opts = {}) {
  console.log(`$ ${cmd}`);
  return execSync(cmd, { stdio: 'inherit', cwd: ROOT, ...opts });
}

function runCapture(cmd, opts = {}) {
  return execSync(cmd, { encoding: 'utf8', cwd: ROOT, ...opts }).trim();
}

function hasStagedChanges(cwd) {
  const diff = execSync('git diff --cached --name-only', {
    encoding: 'utf8',
    cwd,
  }).trim();
  return diff.length > 0;
}

// ── 1. Update source submodules ───────────────────────────────────────────────
console.log('\n── Step 1: update source submodules ──');
run('git submodule update --init --remote backend frontend cli');

// ── 2. Build frontend ─────────────────────────────────────────────────────────
console.log('\n── Step 2: build frontend ──');
const frontendDir = join(ROOT, 'frontend');
run('npm.cmd install --prefer-offline', { cwd: frontendDir });
run('npx.cmd ng build --no-progress', { cwd: frontendDir });

const builtIndexHtml = join(
  frontendDir,
  'dist',
  'snip-frontend',
  'browser',
  'index.html'
);
if (!existsSync(builtIndexHtml)) {
  console.error('ERROR: frontend build output not found at', builtIndexHtml);
  process.exit(1);
}

// ── 3. Assemble bundle/ ───────────────────────────────────────────────────────
console.log('\n── Step 3: assemble bundle/ ──');
const bundleDir = join(ROOT, 'bundle');

// server.js
cpSync(join(ROOT, 'backend', 'server.js'), join(bundleDir, 'server.js'));

// cli.js
cpSync(join(ROOT, 'cli', 'cli.js'), join(bundleDir, 'cli.js'));

// public/ — remove stale output first, then copy fresh build
const publicDir = join(bundleDir, 'public');
if (existsSync(publicDir)) rmSync(publicDir, { recursive: true });
mkdirSync(publicDir, { recursive: true });
cpSync(
  join(frontendDir, 'dist', 'snip-frontend', 'browser'),
  publicDir,
  { recursive: true }
);

// .env — tells Bun to also serve static files from ./public
writeFileSync(join(bundleDir, '.env'), 'PUBLIC_DIR=./public\n', 'utf8');

// package.json — no "type" field so cli.js stays CJS
writeFileSync(
  join(bundleDir, 'package.json'),
  JSON.stringify(
    {
      name: 'snip-bundle',
      version: '1.0.0',
      private: true,
      scripts: { start: 'bun server.js' },
    },
    null,
    2
  ) + '\n',
  'utf8'
);

// Dockerfile
writeFileSync(
  join(bundleDir, 'Dockerfile'),
  [
    'FROM oven/bun:1-alpine',
    'WORKDIR /app',
    'COPY . .',
    'ENV PORT=3000',
    'EXPOSE 3000',
    'CMD bun server.js',
    '',
  ].join('\n'),
  'utf8'
);

// .dockerignore
writeFileSync(
  join(bundleDir, '.dockerignore'),
  ['node_modules', '.git', '', ''].join('\n'),
  'utf8'
);

// railway.json
writeFileSync(
  join(bundleDir, 'railway.json'),
  JSON.stringify({ build: { builder: 'DOCKERFILE' } }, null, 2) + '\n',
  'utf8'
);

// ── 4. Commit inside bundle/ ──────────────────────────────────────────────────
console.log('\n── Step 4: commit bundle/ ──');
run('git add -A', { cwd: bundleDir });
if (hasStagedChanges(bundleDir)) {
  run('git config user.email "actions@github.com"', { cwd: bundleDir });
  run('git config user.name "github-actions[bot]"', { cwd: bundleDir });
  const sha = runCapture('git rev-parse --short HEAD', { cwd: join(ROOT, 'backend') });
  run(`git commit -m "Build bundle from backend@${sha}"`, { cwd: bundleDir });
} else {
  console.log('bundle/: nothing to commit.');
}

if (PUSH) {
  // detached HEAD on submodule checkout — push explicitly to origin/bundle
  run('git push origin HEAD:bundle', { cwd: bundleDir });
}

// ── 5. Bump submodule pointer on main ─────────────────────────────────────────
console.log('\n── Step 5: bump submodule pointers on main ──');
if (PUSH) {
  run('git submodule update --remote bundle');
  run('git add backend frontend cli bundle');
  if (hasStagedChanges(ROOT)) {
    run('git commit -m "Bump submodule pointers"');
    run('git push origin main');
  } else {
    console.log('main: nothing to commit (all pointers already current).');
  }
} else {
  console.log('main: dry-run mode, skipped pointer bump commit.');
}

console.log('\n✓ build-bundle complete.');
