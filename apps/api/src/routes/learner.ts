import { Hono } from "hono";
import { z } from "zod";
import type { KidsEnv } from "../auth";
import { writeProgress } from "../db/progress";
import { jsonBody } from "./validate";

export const StorySchema = z.object({
  storyId: z.enum([
    "story-red-apple",
    "story-hello-friend",
    "story-counting-stars",
    "story-my-garden",
    "story-little-cat",
    "story-blue-sea",
  ]),
});

export const WeeklyTargetsSchema = z.object({
  week: z.number().int().min(0).max(100_000),
  ids: z.array(z.string().min(1).max(80)).length(3),
});

export const WeeklyCompleteSchema = z.object({
  week: z.number().int().min(0).max(100_000),
});

export const learnerRoutes = new Hono<KidsEnv>()
  .post("/v1/weekly/targets", jsonBody(WeeklyTargetsSchema), async (c) => {
    const progressId = c.get("progressId");
    const body = c.req.valid("json");
    const weekly = await writeProgress(c.env.DB, progressId, (store) =>
      store.saveWeeklyTargets(progressId, body.week, body.ids),
    );
    return c.json({ weekly });
  })
  .post("/v1/weekly/complete", jsonBody(WeeklyCompleteSchema), async (c) => {
    const progressId = c.get("progressId");
    const weekly = await writeProgress(c.env.DB, progressId, (store) =>
      store.completeWeekly(progressId, c.req.valid("json").week),
    );
    return c.json({ weekly });
  })
  .post("/v1/stories/complete", jsonBody(StorySchema), async (c) => {
    const progressId = c.get("progressId");
    const completedStoryIds = await writeProgress(c.env.DB, progressId, (store) =>
      store.addCompletedStory(progressId, c.req.valid("json").storyId),
    );
    return c.json({ completedStoryIds });
  });

