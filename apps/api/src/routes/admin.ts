import { Hono } from "hono";
import type { GameItem, GameType } from "@tilchi-kids/domain";
import type { KidsEnv } from "../auth";
import { createDrizzle, invalidateCurriculumCache, upsertLessonWithItems, upsertTopic, upsertWord } from "../db/curriculum-repo";
import { AdminLessonSchema, AdminTopicSchema, AdminWordSchema } from "./schemas";
import { jsonBody } from "./validate";

async function secretsMatch(provided: string | undefined, expected: string) {
  if (!provided) return false;
  const encoder = new TextEncoder();
  const [left, right] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const subtle = crypto.subtle as SubtleCrypto & {
    timingSafeEqual?: (a: ArrayBuffer, b: ArrayBuffer) => boolean;
  };
  if (subtle.timingSafeEqual) return subtle.timingSafeEqual(left, right);
  const a = new Uint8Array(left);
  const b = new Uint8Array(right);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

// Dynamic curriculum admin endpoints (Drizzle ORM -> Cloudflare D1)
export const adminRoutes = new Hono<KidsEnv>()
  .use("/v1/admin/*", async (c, next) => {
    const key = c.env.ADMIN_API_KEY;
    const provided = c.req.header("X-Admin-Key");
    const limiter = c.env.AUTH_LIMITER;
    if (limiter) {
      const { success } = await limiter.limit({ key: `admin:${c.req.header("CF-Connecting-IP") ?? "unknown"}` });
      if (!success) return c.json({ error: "rate_limited" }, 429);
    }
    if (key) {
      if (!(await secretsMatch(provided, key))) return c.json({ error: "admin_unauthorized" }, 403);
    } else if (c.env.ENVIRONMENT !== "development") {
      return c.json({ error: "admin_disabled" }, 403);
    }
    await next();
  })
  .post("/v1/admin/topics", jsonBody(AdminTopicSchema), async (c) => {
    const data = c.req.valid("json");
    const db = createDrizzle(c.env.DB);
    await upsertTopic(db, data);
    invalidateCurriculumCache(c.env.DB);
    return c.json({ ok: true, id: data.id });
  })
  .post("/v1/admin/words", jsonBody(AdminWordSchema), async (c) => {
    const data = c.req.valid("json");
    const db = createDrizzle(c.env.DB);
    await upsertWord(db, data);
    invalidateCurriculumCache(c.env.DB);
    return c.json({ ok: true, id: data.id });
  })
  .post("/v1/admin/lessons", jsonBody(AdminLessonSchema), async (c) => {
    const data = c.req.valid("json");
    const db = createDrizzle(c.env.DB);
    await upsertLessonWithItems(db, {
      ...data,
      gameType: data.gameType as GameType,
      items: data.items as unknown as GameItem[],
    });
    invalidateCurriculumCache(c.env.DB);
    return c.json({ ok: true, id: data.id });
  });
