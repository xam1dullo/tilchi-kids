import { Hono } from "hono";
import type { KidsEnv } from "../auth";
import { readStore } from "../db/progress";
import { readLearner } from "./learner";
import { courseBank } from "./shared";

export const pathRoutes = new Hono<KidsEnv>()
  .get("/v1/path", async (c) => {
    const ownerId = c.get("progressId");
    const bank = await courseBank(c);
    const store = await readStore(c.env.DB, ownerId, bank);
    const learner = await readLearner(c.env.DB, c.get("ownerId"));
    return c.json({
      ...store.getPath(ownerId),
      course: c.get("course"),
      signedIn: c.get("signedIn"),
      ...(learner ? { learner: learner.learner, learnerUpdatedAt: learner.updatedAt } : {}),
      completedStoryIds: store.getCompletedStoryIds(ownerId),
      ...(store.getWeekly(ownerId) ? { weekly: store.getWeekly(ownerId) } : {}),
    });
  })
  .get("/v1/vocabulary", async (c) => {
    const ownerId = c.get("progressId");
    const bank = await courseBank(c);
    const store = await readStore(c.env.DB, ownerId, bank);
    return c.json(store.getVocabulary(ownerId));
  });
