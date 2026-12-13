import { Hono } from "hono";
import type { KidsEnv } from "../auth";
import { writeProgress } from "../db/progress";
import { MemoryRoundSchema } from "./schemas";
import { courseBank } from "./shared";
import { jsonBody } from "./validate";

export const miniGameRoutes = new Hono<KidsEnv>().post(
  "/v1/mini-games/memory",
  jsonBody(MemoryRoundSchema),
  async (c) => {
    const { topicId, pairs } = c.req.valid("json");
    const bank = await courseBank(c);
    if (!bank.topics.some((topic) => topic.id === topicId)) {
      return c.json({ error: "topic_not_found" }, 404);
    }
    if (bank.vocabulary.filter((word) => word.topicId === topicId).length < pairs) {
      return c.json({ error: "not_enough_words" }, 400);
    }
    const ownerId = c.get("progressId");
    const result = await writeProgress(
      c.env.DB,
      ownerId,
      (store) => store.recordMemoryRound(ownerId, topicId, pairs),
      bank,
    );
    return c.json(result);
  },
);
