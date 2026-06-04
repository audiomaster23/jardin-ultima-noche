"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");

const root = __dirname;
const port = Number(process.env.PORT || 8787);
const scoreFile = path.join(root, "scores-global.json");
const maxScores = 50;
const maxBody = 16 * 1024;

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8"
};

function sanitizeName(value) {
  return String(value || "")
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}\p{M} ._'~-]+/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 22) || "Jugador";
}

function readScores() {
  try {
    const parsed = JSON.parse(fs.readFileSync(scoreFile, "utf8"));
    return Array.isArray(parsed.scores) ? parsed.scores : [];
  } catch {
    return [];
  }
}

function writeScores(scores) {
  const payload = {
    updatedAt: new Date().toISOString(),
    scores: scores
      .map(normalizeScore)
      .filter(Boolean)
      .sort((a, b) => b.score - a.score || b.round - a.round || String(a.date).localeCompare(String(b.date)))
      .slice(0, maxScores)
  };
  fs.writeFileSync(scoreFile, `${JSON.stringify(payload, null, 2)}\n`);
  return payload;
}

function normalizeScore(entry) {
  const name = sanitizeName(entry && entry.name);
  const score = Math.floor(Number(entry && entry.score));
  const round = Math.floor(Number(entry && entry.round));
  const date = new Date(entry && entry.date);
  if (!Number.isFinite(score) || score < 0 || score > 100000000) return null;
  if (!Number.isFinite(round) || round < 1 || round > 10000) return null;
  return {
    name,
    score,
    round,
    date: Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString()
  };
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > maxBody) {
        reject(new Error("BODY_TOO_LARGE"));
        req.destroy();
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

async function handleScores(req, res) {
  if (req.method === "OPTIONS") {
    sendJson(res, 204, {});
    return;
  }
  if (req.method === "GET") {
    sendJson(res, 200, { scores: readScores().slice(0, maxScores) });
    return;
  }
  if (req.method === "POST") {
    try {
      const body = await readBody(req);
      const normalized = normalizeScore(JSON.parse(body || "{}"));
      if (!normalized) {
        sendJson(res, 400, { error: "Score inválido" });
        return;
      }
      const payload = writeScores([...readScores(), normalized]);
      sendJson(res, 201, { ok: true, scores: payload.scores });
    } catch (error) {
      sendJson(res, error.message === "BODY_TOO_LARGE" ? 413 : 400, { error: "Solicitud inválida" });
    }
    return;
  }
  sendJson(res, 405, { error: "Método no permitido" });
}

function safeFileFromUrl(urlPath) {
  const pathname = decodeURIComponent(urlPath.split("?")[0]);
  if (pathname === "/favicon.ico") return path.join(root, "icon.svg");
  const relative = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const file = path.normalize(path.join(root, relative));
  if (!file.startsWith(root)) return null;
  return file;
}

function serveStatic(req, res) {
  const file = safeFileFromUrl(req.url);
  if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("No encontrado");
    return;
  }
  const ext = path.extname(file);
  res.writeHead(200, {
    "Content-Type": mimeTypes[ext] || "application/octet-stream",
    "Cache-Control": ext === ".html" ? "no-store" : "public, max-age=300"
  });
  fs.createReadStream(file).pipe(res);
}

function localUrls() {
  const urls = [`http://localhost:${port}/index.html`];
  Object.values(os.networkInterfaces()).flat().forEach((item) => {
    if (item && item.family === "IPv4" && !item.internal) {
      urls.push(`http://${item.address}:${port}/index.html`);
    }
  });
  return urls;
}

const server = http.createServer((req, res) => {
  if (req.url.startsWith("/api/scores")) {
    handleScores(req, res);
    return;
  }
  serveStatic(req, res);
});

server.listen(port, "::", () => {
  console.log("Jardín Última Noche listo.");
  console.log("Abre en esta Mac:");
  console.log(`  http://localhost:${port}/index.html`);
  console.log("Para amigos en la misma WiFi:");
  localUrls().slice(1).forEach((url) => console.log(`  ${url}`));
  console.log("Cierra esta ventana para detener el servidor.");
});
