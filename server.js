const links = new Map();

function withCors(headers = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    ...headers,
  };
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: withCors({ "Content-Type": "application/json; charset=utf-8" }),
  });
}

function text(message, status = 200) {
  return new Response(message, {
    status,
    headers: withCors({ "Content-Type": "text/plain; charset=utf-8" }),
  });
}

function baseUrlForShortLinks() {
  if (process.env.BASE_URL && process.env.BASE_URL.trim()) {
    return process.env.BASE_URL.trim();
  }

  if (process.env.RAILWAY_PUBLIC_DOMAIN && process.env.RAILWAY_PUBLIC_DOMAIN.trim()) {
    return `https://${process.env.RAILWAY_PUBLIC_DOMAIN.trim()}`;
  }

  const port = Number(process.env.PORT) || 3000;
  return `http://localhost:${port}`;
}

function normalizeBaseUrl(value) {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

const BASE_URL = normalizeBaseUrl(baseUrlForShortLinks());
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = process.env.PUBLIC_DIR ? process.env.PUBLIC_DIR.trim() : "";

const BASE62 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

function randomCode(length = 6) {
  let result = "";
  for (let i = 0; i < length; i += 1) {
    const index = Math.floor(Math.random() * BASE62.length);
    result += BASE62[index];
  }
  return result;
}

function generateUniqueCode() {
  let code = randomCode();
  while (links.has(code)) {
    code = randomCode();
  }
  return code;
}

function isHttpUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function buildShortUrl(code) {
  return `${BASE_URL}/${code}`;
}

function allLinks() {
  return Array.from(links.values());
}

function getStaticPath(pathname) {
  if (!PUBLIC_DIR) {
    return null;
  }

  const decoded = decodeURIComponent(pathname);
  const normalized = decoded === "/" ? "/index.html" : decoded;

  const cleaned = normalized.replace(/^\/+/, "").replace(/\\/g, "/");
  if (!cleaned || cleaned.includes("..")) {
    return null;
  }

  return `${PUBLIC_DIR}/${cleaned}`;
}

async function tryServeStatic(pathname) {
  const staticPath = getStaticPath(pathname);
  if (!staticPath) {
    return null;
  }

  const file = Bun.file(staticPath);
  if (!(await file.exists())) {
    return null;
  }

  return new Response(file, { headers: withCors() });
}

async function handleRequest(req) {
  const url = new URL(req.url);
  const { pathname } = url;

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: withCors() });
  }

  if (pathname === "/api/links" && req.method === "POST") {
    let body;
    try {
      body = await req.json();
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }

    const inputUrl = body && typeof body.url === "string" ? body.url.trim() : "";
    if (!isHttpUrl(inputUrl)) {
      return json({ error: "URL must start with http:// or https://" }, 400);
    }

    const code = generateUniqueCode();
    const link = {
      code,
      url: inputUrl,
      shortUrl: buildShortUrl(code),
      hits: 0,
      createdAt: new Date().toISOString(),
    };

    links.set(code, link);
    return json(link, 201);
  }

  if (pathname === "/api/links" && req.method === "GET") {
    return json(allLinks());
  }

  if (req.method === "GET" && pathname !== "/" && !pathname.startsWith("/api/")) {
    const code = pathname.slice(1);
    const link = links.get(code);
    if (!link) {
      const maybeStatic = await tryServeStatic(pathname);
      if (maybeStatic) {
        return maybeStatic;
      }
      return json({ error: "Not found" }, 404);
    }

    link.hits += 1;
    return new Response(null, {
      status: 302,
      headers: withCors({ Location: link.url }),
    });
  }

  if (req.method === "GET") {
    const maybeStatic = await tryServeStatic(pathname);
    if (maybeStatic) {
      return maybeStatic;
    }
  }

  return text("Not found", 404);
}

Bun.serve({
  port: PORT,
  fetch: handleRequest,
});

console.log(`snip-backend listening on http://localhost:${PORT}`);
