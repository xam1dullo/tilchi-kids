import { Hono } from "hono";
import { cors } from "hono/cors";
import { z } from "zod";
import { ensureSession, finishGoogle, getActor, signOut, startGoogle, type KidsEnv } from "./auth";
import { ProgressConflict, readStore, writeProgress } from "./db/progress";

const attemptId = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);

const CheckSchema = z.object({
  itemId: z.string().min(1),
  answer: z.string().min(1).max(100),
  attemptId,
  phase: z.enum(["first", "helped", "reveal", "retry", "review", "review_helped"]).optional(),
});

const CompleteSchema = z.object({ attemptId });

const SettingsSchema = z.object({
  childName: z.string().trim().min(1).max(40).optional(),
  dailyGoalMin: z.number().int().min(5).max(60).optional(),
});

export function createKidsApp() {
  const app = new Hono<KidsEnv>();
  const allowedOrigin = (origin: string, configured?: string) =>
    Boolean(origin && configured?.split(",").map((value) => value.trim()).includes(origin));

  app.use("/v1/*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    c.header("Referrer-Policy", "no-referrer");
    await next();
  });
  app.use("/v1/*", cors({
    origin: (origin, c) => allowedOrigin(origin, c.env.ALLOWED_ORIGINS) ? origin : "",
    credentials: true,
    allowMethods: ["GET", "POST", "PATCH", "OPTIONS"],
    allowHeaders: ["Content-Type"],
  }));
  app.use("/v1/*", async (c, next) => {
    if (["POST", "PATCH"].includes(c.req.method) && !allowedOrigin(c.req.header("Origin") ?? "", c.env.ALLOWED_ORIGINS)) {
      return c.json({ error: "origin_not_allowed" }, 403);
    }
    await next();
  });
  app.onError((error, c) => {
    if (error instanceof ProgressConflict) return c.json({ error: "progress_busy" }, 409);
    console.error("Tilchi Kids API request failed", error.name);
    return c.json({ error: "service_unavailable" }, 503);
  });

  app.get("/v1/health", async (c) => {
    await c.env.DB.prepare("SELECT owner_id FROM kids_progress LIMIT 1").first();
    await c.env.DB.prepare("SELECT token_hash FROM kids_sessions LIMIT 1").first();
    await c.env.DB.prepare("SELECT subject FROM kids_google_identities LIMIT 1").first();
    return c.json({ ok: true, service: "tilchi-kids-api" });
  });
  app.post("/v1/auth/session", ensureSession);
  app.post("/v1/auth/logout", signOut);
  app.get("/v1/auth/google/start", startGoogle);
  app.get("/v1/auth/google/callback", finishGoogle);

  app.use("/v1/*", async (c, next) => {
    const actor = await getActor(c);
    if (!actor) return c.json({ error: "session_required" }, 401);
    c.set("ownerId", actor.owner_id);
    c.set("signedIn", actor.kind === "parent");
    await next();
  });

  app.get("/v1/path", async (c) => {
    const ownerId = c.get("ownerId");
    const store = await readStore(c.env.DB, ownerId);
    return c.json({ ...store.getPath(ownerId), signedIn: c.get("signedIn") });
  });

  app.get("/v1/vocabulary", async (c) => {
    const ownerId = c.get("ownerId");
    const store = await readStore(c.env.DB, ownerId);
    return c.json(store.getVocabulary(ownerId));
  });

  app.get("/v1/lessons/:id", async (c) => {
    const ownerId = c.get("ownerId");
    const store = await readStore(c.env.DB, ownerId);
    const lesson = store.getPublicLesson(c.req.param("id"));
    if (!lesson) return c.json({ error: "lesson_not_found" }, 404);
    if (!store.canStartLesson(ownerId)) return c.json({ error: "free_limit_reached" }, 402);
    return c.json({ lesson });
  });

  app.post("/v1/lessons/:id/check", async (c) => {
    const pid = c.get("ownerId");
    const body = await c.req.json().catch(() => null);
    const parsed = CheckSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "invalid_payload" }, 400);
    }
    const res = await writeProgress(c.env.DB, pid, (store) => store.checkItem(
      pid,
      c.req.param("id"),
      parsed.data.itemId,
      parsed.data.answer,
      undefined,
      parsed.data.attemptId,
      parsed.data.phase,
    ));
    if (!res.ok) return c.json({ error: res.error }, 404);
    return c.json(res);
  });

  app.post("/v1/lessons/:id/complete", async (c) => {
    const pid = c.get("ownerId");
    const body = await c.req.json().catch(() => null);
    const parsed = CompleteSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "invalid_payload" }, 400);
    }
    const res = await writeProgress(c.env.DB, pid, (store) => store.completeLesson(
      pid,
      c.req.param("id"),
      0,
      1,
      parsed.data.attemptId,
      undefined,
      true,
    ));
    if (!res.ok) {
      return c.json(
        { error: res.error },
        res.error === "free_limit_reached" ? 402 : res.error === "practice_incomplete" ? 409 : 404,
      );
    }
    return c.json(res);
  });

  app.post("/v1/parent/upgrade", (c) => c.json({ error: "billing_unavailable" }, 503));

  app.patch("/v1/parent/settings", async (c) => {
    if (!c.get("signedIn")) return c.json({ error: "parent_required" }, 403);
    const pid = c.get("ownerId");
    const body = await c.req.json().catch(() => null);
    const parsed = SettingsSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "invalid_payload" }, 400);
    }
    const profile = await writeProgress(c.env.DB, pid, (store) => store.updateSettings(pid, parsed.data));
    return c.json({ profile });
  });

  return app;
}

const app = createKidsApp();
export default app;
