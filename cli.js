'use strict';

const BASE_URL = process.env.SNIP_API || 'http://localhost:3000';

function usage() {
  console.log(
    [
      'Usage:',
      '  snip add <url>    Shorten a URL',
      '  snip ls           List all short links',
      '  snip open <code>  Open a short link in the browser',
      '  snip help         Show this message',
    ].join('\n')
  );
}

async function cmdAdd(url) {
  if (!url) {
    process.stderr.write('Error: URL is required\n');
    process.exit(1);
  }
  let res;
  try {
    res = await fetch(`${BASE_URL}/api/links`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });
  } catch (err) {
    process.stderr.write(`Error: could not reach backend – ${err.message}\n`);
    process.exit(1);
  }
  if (!res.ok) {
    let msg = res.statusText;
    try { msg = (await res.json()).error || msg; } catch {}
    process.stderr.write(`Error: ${msg}\n`);
    process.exit(1);
  }
  const link = await res.json();
  process.stdout.write(`${link.shortUrl}\n`);
}

async function cmdLs() {
  let res;
  try {
    res = await fetch(`${BASE_URL}/api/links`);
  } catch (err) {
    process.stderr.write(`Error: could not reach backend – ${err.message}\n`);
    process.exit(1);
  }
  if (!res.ok) {
    process.stderr.write(`Error: ${res.statusText}\n`);
    process.exit(1);
  }
  const links = await res.json();
  if (links.length === 0) {
    process.stdout.write('No links yet.\n');
    return;
  }
  const maxCode = Math.max(4, ...links.map((l) => l.code.length));
  const maxHits = Math.max(4, ...links.map((l) => String(l.hits).length));
  const header = `${'CODE'.padEnd(maxCode)}  ${'HITS'.padStart(maxHits)}  URL`;
  const sep = `${'-'.repeat(maxCode)}  ${'-'.repeat(maxHits)}  ${'-'.repeat(40)}`;
  process.stdout.write(`${header}\n${sep}\n`);
  for (const l of links) {
    process.stdout.write(
      `${l.code.padEnd(maxCode)}  ${String(l.hits).padStart(maxHits)}  ${l.url}\n`
    );
  }
}

async function cmdOpen(code) {
  if (!code) {
    process.stderr.write('Error: code is required\n');
    process.exit(1);
  }
  let res;
  try {
    res = await fetch(`${BASE_URL}/${code}`, { redirect: 'manual' });
  } catch (err) {
    process.stderr.write(`Error: could not reach backend – ${err.message}\n`);
    process.exit(1);
  }
  const location = res.headers.get('location');
  if (!location) {
    process.stderr.write(`Error: code '${code}' not found or backend did not redirect\n`);
    process.exit(1);
  }
  const { execSync } = require('child_process');
  const cmd =
    process.platform === 'win32'
      ? `start "" "${location}"`
      : process.platform === 'darwin'
      ? `open "${location}"`
      : `xdg-open "${location}"`;
  try {
    execSync(cmd, { stdio: 'ignore', shell: true });
  } catch {}
  process.stdout.write(`Opening ${location}\n`);
}

const [, , subcmd, arg] = process.argv;

(async () => {
  switch (subcmd) {
    case 'add':
      await cmdAdd(arg);
      break;
    case 'ls':
      await cmdLs();
      break;
    case 'open':
      await cmdOpen(arg);
      break;
    case 'help':
    case undefined:
      usage();
      break;
    default:
      process.stderr.write(`Unknown command: ${subcmd}\n`);
      usage();
      process.exit(1);
  }
})();
