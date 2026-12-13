import { Hono } from "hono";
import type { KidsEnv } from "../auth";

export const healthRoutes = new Hono<KidsEnv>().get("/v1/health", async (c) => {
  await c.env.DB.prepare("SELECT owner_id FROM kids_progress LIMIT 1").first();
  await c.env.DB.prepare("SELECT token_hash FROM kids_sessions LIMIT 1").first();
  await c.env.DB.prepare("SELECT subject FROM kids_google_identities LIMIT 1").first();
  await c.env.DB.prepare("SELECT id FROM curriculum_topics LIMIT 1").first();
  return c.json({ ok: true, service: "tilchi-kids-api" });
});
