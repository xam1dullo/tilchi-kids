import { Hono } from "hono";
import type { KidsEnv } from "../auth";
import { createDrizzle } from "../db/curriculum-repo";
import { readStore } from "../db/progress";
import { getTrainingCards, recordReviews } from "../db/srs-repo";
import { TrainingReviewSchema } from "./schemas";
import { courseBank } from "./shared";
import { jsonBody } from "./validate";

export const trainingRoutes = new Hono<KidsEnv>()
  .get("/v1/training/cards", async (c) => {
    const ownerId = c.get("progressId");
    const db = createDrizzle(c.env.DB);
    const bank = await courseBank(c, db);
    const store = await readStore(c.env.DB, ownerId, bank);
    const topicId = c.req.query("topicId") || undefined;
    const limitParam = Number(c.req.query("limit") || 12);
    const limit = Number.isFinite(limitParam) ? limitParam : 12;
    const { profile } = store.getPath(ownerId);
    const deck = await getTrainingCards(db, ownerId, bank, profile.mistakeWordIds, {
      topicId,
      reviewOnly: c.req.query("reviewOnly") === "true",
      learned: new Set(
        store
          .getVocabulary(ownerId)
          .words.filter((w) => w.learned)
          .map((w) => w.id),
      ),
      limit,
    });
    return c.json(deck);
  })
  .post("/v1/training/review", jsonBody(TrainingReviewSchema), async (c) => {
    const ownerId = c.get("progressId");
    const data = c.req.valid("json");
    const db = createDrizzle(c.env.DB);
    const bank = await courseBank(c, db);
    const validIds = new Set(bank.vocabulary.map((w) => w.id));
    const validReviews = data.reviews.filter((r) => validIds.has(r.wordId));
    if (validReviews.length === 0) return c.json({ error: "word_not_found" }, 404);

    const result = await recordReviews(c.env.DB, ownerId, bank, validReviews, data.submissionId);
    return c.json(result, result.ok ? 200 : 409);
  });
