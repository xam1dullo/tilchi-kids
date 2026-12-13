import { parseAgeBand } from "@tilchi-kids/domain";
import { Hono, type Context } from "hono";
import type { KidsEnv } from "../auth";
import { readStore, writeProgress } from "../db/progress";
import { CheckSchema, CompleteSchema } from "./schemas";
import { courseBank } from "./shared";
import { jsonBody } from "./validate";

const openLesson = async (c: Context<KidsEnv>, lessonId: string, missing: "lesson_not_found" | "topic_not_found") => {
  const progressId = c.get("progressId");
  const bank = await courseBank(c);
  const store = await readStore(c.env.DB, progressId, bank);
  const ageBand = parseAgeBand(c.req.query("ageBand"));
  const lesson = store.getPublicLesson(lessonId, progressId, ageBand);
  if (!lesson) return c.json({ error: missing }, 404);
  if (c.env.ENVIRONMENT !== "development" && !store.canStartLesson(progressId, lesson.id)) {
    return c.json({ error: "free_limit_reached" }, 402);
  }
  return c.json({ lesson });
};

export const lessonRoutes = new Hono<KidsEnv>()
  .get("/v1/topics/:topicId/boss", (c) => openLesson(c, `boss:${c.req.param("topicId")}`, "topic_not_found"))
  .get("/v1/lessons/:id", (c) => openLesson(c, c.req.param("id"), "lesson_not_found"))
  .post("/v1/lessons/:id/check", jsonBody(CheckSchema), async (c) => {
    const pid = c.get("progressId");
    const data = c.req.valid("json");
    const bank = await courseBank(c);
    const res = await writeProgress(
      c.env.DB,
      pid,
      (store) =>
        store.checkItem(
          pid,
          c.req.param("id"),
          data.itemId,
          data.answer,
          undefined,
          data.attemptId,
          data.phase,
          c.env.ENVIRONMENT === "development",
        ),
      bank,
    );
    if (!res.ok) return c.json({ error: res.error }, res.error === "free_limit_reached" ? 402 : 404);
    return c.json(res);
  })
  .post("/v1/lessons/:id/complete", jsonBody(CompleteSchema), async (c) => {
    const pid = c.get("progressId");
    const data = c.req.valid("json");
    const bank = await courseBank(c);
    const bypassFreeLimit = c.env.ENVIRONMENT === "development";
    const res = await writeProgress(
      c.env.DB,
      pid,
      (store) =>
        store.completeLesson(pid, c.req.param("id"), 0, 1, data.attemptId, undefined, true, bypassFreeLimit),
      bank,
    );
    if (!res.ok) {
      return c.json(
        { error: res.error },
        res.error === "free_limit_reached" ? 402 : res.error === "practice_incomplete" ? 409 : 404,
      );
    }
    return c.json(res);
  });
