import { Hono } from "hono";
import type { GameItem, GameType } from "@tilchi-kids/domain";
import type { KidsEnv } from "../auth";
import { createDrizzle, upsertLessonWithItems, upsertTopic, upsertWord } from "../db/curriculum-repo";
import { AdminLessonSchema, AdminTopicSchema, AdminWordSchema } from "./schemas";
import { jsonBody } from "./validate";

// Dynamic curriculum admin endpoints (Drizzle ORM -> Cloudflare D1)
export const adminRoutes = new Hono<KidsEnv>()
  .use("/v1/admin/*", async (c, next) => {
    const key = c.env.ADMIN_API_KEY;
    const provided = c.req.header("X-Admin-Key");
    if (key) {
      if (provided !== key) return c.json({ error: "admin_unauthorized" }, 403);
    } else if (c.env.ENVIRONMENT !== "development") {
      return c.json({ error: "admin_disabled" }, 403);
    }
    await next();
  })
  .post("/v1/admin/topics", jsonBody(AdminTopicSchema), async (c) => {
    const data = c.req.valid("json");
    const db = createDrizzle(c.env.DB);
    await upsertTopic(db, data);
    return c.json({ ok: true, id: data.id });
  })
  .post("/v1/admin/words", jsonBody(AdminWordSchema), async (c) => {
    const data = c.req.valid("json");
    const db = createDrizzle(c.env.DB);
    await upsertWord(db, data);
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
    return c.json({ ok: true, id: data.id });
  });
