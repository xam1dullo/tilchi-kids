#!/usr/bin/env node
// Browserless smoke check: boots the API in local workerd with local D1 and
// verifies POST /v1/auth/session + GET /v1/path both answer HTTP 200.
// Usage: node scripts/smoke.mjs   (run the local D1 migrations first)
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const apiDir = fileURLToPath(new URL("..", import.meta.url));
const port = process.env.SMOKE_PORT ?? "8799";
const base = "http://127.0.0.1:" + port;
const server = spawn("pnpm", ["exec", "wrangler", "dev", "--env", "dev", "--local", "--port", port, "--ip", "127.0.0.1"], {
  cwd: apiDir,
  stdio: ["ignore", "pipe", "pipe"],
  detached: true,
});
let log = "";
server.stdout.on("data", (chunk) => { log += chunk; });
server.stderr.on("data", (chunk) => { log += chunk; });

const stop = () => {
  try { process.kill(-server.pid, "SIGTERM"); } catch { /* already gone */ }
};

async function waitForHealth(timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error("wrangler dev exited early");
    try {
      const res = await fetch(base + "/v1/health");
      if (res.status < 500) return;
    } catch { /* not listening yet */ }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("wrangler dev did not start within " + timeoutMs + "ms");
}

let code = 0;
try {
  await waitForHealth(60000);
  const session = await fetch(base + "/v1/auth/session", {
    method: "POST",
    headers: { "content-type": "application/json", origin: process.env.SMOKE_ORIGIN ?? "http://localhost:5176" },
    body: "{}",
  });
  console.log("POST /v1/auth/session ->", session.status);
  if (session.status !== 200) throw new Error("session failed: " + (await session.text()));
  const cookie = session.headers.getSetCookie().map((line) => line.split(";")[0]).join("; ");
  const path = await fetch(base + "/v1/path", { headers: cookie ? { cookie } : {} });
  console.log("GET /v1/path ->", path.status);
  if (path.status !== 200) throw new Error("path failed: " + (await path.text()));
  console.log("smoke: ok");
} catch (error) {
  code = 1;
  console.error("smoke: failed:", error instanceof Error ? error.message : error);
  console.error(log.slice(-4000));
} finally {
  stop();
}
process.exit(code);
