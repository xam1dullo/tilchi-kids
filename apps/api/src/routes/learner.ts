import { Hono } from "hono";
import { z } from "zod";
import type { KidsEnv } from "../auth";
import { readStore, writeProgress } from "../db/progress";
import { jsonBody } from "./validate";

const nickname = z
  .string()
  .max(14)
  .refine((text) => text === "" || /^\p{L}[\p{L}\p{M}'ʻʼ‘’-]*$/u.test(text));

export const LearnerSchema = z.object({
  nickname,
  age: z.enum(["", "6–7", "8–9", "10+"]),
  interest: z.enum(["", "animals", "transport", "sea", "nature"]),
  hobby: z.enum(["", "art", "sports", "cooking", "building"]),
  hero: z.enum(["owl", "fox", "rabbit", "bear"]),
  theme: z.enum(["garden", "ocean", "berry"]),
});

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
  .patch("/v1/learner", jsonBody(LearnerSchema), async (c) => {
    const ownerId = c.get("ownerId");
    const saved = await writeProgress(c.env.DB, ownerId, (store) => store.saveLearner(ownerId, c.req.valid("json")));
    return c.json(saved);
  })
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

export async function readLearner(db: KidsEnv["Bindings"]["DB"], ownerId: string) {
  const store = await readStore(db, ownerId);
  return store.getLearner(ownerId);
}
