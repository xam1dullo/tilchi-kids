import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { dirname, extname, resolve, sep } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { getRequestListener } from "@hono/node-server";
import type { Bindings } from "./apps/api/src/auth";
import type { KidsDatabase, KidsPreparedStatement } from "./apps/api/src/db/progress";
import { createKidsApp } from "./apps/api/src/index";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? "0.0.0.0";
const MIGRATIONS_DIR = resolve(__dirname, "apps/api/migrations");
const MIGRATIONS = [
  "0001_init.sql",
  "0002_accounts_progress.sql",
  "0003_curriculum_srs.sql",
  "0004_c1_1_prompt.sql",
];
const WEB_ROOT = resolve(__dirname, "apps/web");
const DIST_DIR = resolve(WEB_ROOT, "dist");

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

function openSqlite(): DatabaseSync {
  const configured = process.env.SQLITE_PATH;
  const dbPath = configured === ":memory:" ? ":memory:" : resolve(__dirname, configured || ".data/tilchi-kids.sqlite");
  if (dbPath !== ":memory:") {
    mkdirSync(dirname(dbPath), { recursive: true });
  }
  const sqlite = new DatabaseSync(dbPath);
  sqlite.exec("PRAGMA foreign_keys = ON");
  sqlite.exec("PRAGMA journal_mode = WAL");
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS _local_migrations (
      name TEXT PRIMARY KEY,
      applied_at INTEGER NOT NULL
    )
  `);
  const check = sqlite.prepare("SELECT 1 FROM _local_migrations WHERE name = ?");
  const mark = sqlite.prepare("INSERT INTO _local_migrations (name, applied_at) VALUES (?, ?)");
  for (const name of MIGRATIONS) {
    if (check.get(name)) continue;
    const sql = readFileSync(resolve(MIGRATIONS_DIR, name), "utf8");
    sqlite.exec("BEGIN");
    try {
      sqlite.exec(sql);
      mark.run(name, Date.now());
      sqlite.exec("COMMIT");
    } catch (error) {
      sqlite.exec("ROLLBACK");
      throw error;
    }
  }
  return sqlite;
}

function createNodeD1(sqlite: DatabaseSync): KidsDatabase {
  return {
    prepare(sqlText: string) {
      const query = sqlite.prepare(sqlText);
      const statement = (params: (string | number | null)[]): KidsPreparedStatement => ({
        bind: (...values) => statement(values),
        first: async <T>() => (query.get(...params) ?? null) as T | null,
        all: async <T = Record<string, unknown>>() => ({
          results: query.all(...params) as T[],
        }),
        raw: async <T = unknown[]>() => {
          const rows = query.all(...params) as Record<string, unknown>[];
          return rows.map((row) => Object.values(row)) as T[];
        },
        run: async () => ({ meta: { changes: Number(query.run(...params).changes) } }),
      });
      return statement([]);
    },
    batch: async <T = unknown>(statements: KidsPreparedStatement[]) => {
      sqlite.exec("BEGIN");
      try {
        const out: { results: T[] }[] = [];
        for (const stmt of statements) out.push(await stmt.all<T>());
        sqlite.exec("COMMIT");
        return out;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

function requestOrigin(request: Request): string | null {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host")?.trim();
  if (!host) return null;
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const proto = forwardedProto || (request.url.startsWith("https://") ? "https" : "http");
  return `${proto}://${host}`;
}

function buildEnv(request: Request, db: KidsDatabase): Bindings {
  const origin = requestOrigin(request);
  const origins = new Set<string>([
    `http://localhost:${PORT}`,
    `http://127.0.0.1:${PORT}`,
    ...(process.env.ALLOWED_ORIGINS?.split(",").map((s) => s.trim()).filter(Boolean) ?? []),
  ]);
  if (origin) origins.add(origin);
  return {
    DB: db,
    ENVIRONMENT: "development",
    ALLOWED_ORIGINS: [...origins].join(","),
    APP_ORIGIN: process.env.APP_ORIGIN || origin || `http://localhost:${PORT}`,
    API_ORIGIN: process.env.API_ORIGIN || origin || `http://localhost:${PORT}`,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    ADMIN_API_KEY: process.env.ADMIN_API_KEY,
  };
}

function sendStatic(req: IncomingMessage, res: ServerResponse): boolean {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === "/") pathname = "/index.html";
  const candidate = resolve(DIST_DIR, `.${pathname}`);
  const insideDist = candidate === DIST_DIR || candidate.startsWith(`${DIST_DIR}${sep}`);
  if (!insideDist) return false;

  let filePath = candidate;
  if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
    if (extname(pathname)) return false;
    filePath = resolve(DIST_DIR, "index.html");
  }
  if (!existsSync(filePath)) return false;

  const contentType = MIME_TYPES[extname(filePath).toLowerCase()] ?? "application/octet-stream";
  const data = readFileSync(filePath);
  res.writeHead(200, { "Content-Type": contentType });
  res.end(req.method === "HEAD" ? undefined : data);
  return true;
}

async function start() {
  const sqlite = openSqlite();
  const db = createNodeD1(sqlite);
  const apiApp = createKidsApp();
  const apiListener = getRequestListener((request) => apiApp.fetch(request, buildEnv(request, db)));

  const isProduction = process.env.NODE_ENV === "production" && existsSync(resolve(DIST_DIR, "index.html"));
  let viteMiddlewares: ((req: IncomingMessage, res: ServerResponse, next: () => void) => void) | null = null;

  if (!isProduction) {
    const { createRequire } = await import("node:module");
    const { pathToFileURL } = await import("node:url");
    const webRequire = createRequire(resolve(WEB_ROOT, "package.json"));
    const viteEntry = webRequire.resolve("vite");
    const { createServer: createViteServer } = await import(pathToFileURL(viteEntry).href);
    const vite = await createViteServer({
      root: WEB_ROOT,
      configFile: resolve(WEB_ROOT, "vite.config.ts"),
      server: {
        middlewareMode: true,
        hmr: false,
        allowedHosts: true,
      },
      appType: "spa",
    });
    viteMiddlewares = vite.middlewares;
  }

  const server = createServer((req, res) => {
    const urlPath = (req.url ?? "/").split("?")[0] ?? "/";
    if (urlPath === "/v1" || urlPath.startsWith("/v1/")) {
      void apiListener(req, res);
      return;
    }
    if (viteMiddlewares) {
      viteMiddlewares(req, res, () => {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not found");
      });
      return;
    }
    if (!sendStatic(req, res)) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
    }
  });

  server.listen(PORT, HOST, () => {
    console.log(`Tilchi Kids server listening on http://${HOST}:${PORT} (${isProduction ? "production" : "development"})`);
  });
}

start().catch((error) => {
  console.error("Failed to start Tilchi Kids server", error);
  process.exit(1);
});
