import { Hono, type Context } from "hono";
import { cors } from "hono/cors";
import { z } from "zod";
import {
  courseProgressId,
  deleteAccount,
  ensureSession,
  finishGoogle,
  getActor,
  signOut,
  startGoogle,
  type KidsEnv,
} from "./auth";
import { russianBank } from "./data/russian";
import type { GameItem, GameType } from "@tilchi-kids/domain";
import {
  createDrizzle,
  loadCurriculumBank,
  upsertLessonWithItems,
  upsertTopic,
  upsertWord,
} from "./db/curriculum-repo";
import { ProgressConflict, readStore, writeProgress } from "./db/progress";
import { getTrainingCards, recordReviews } from "./db/srs-repo";

const attemptId = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/);

const CheckSchema = z.object({
  itemId: z.string().min(1),
  answer: z.string().min(1).max(200),
  attemptId,
  phase: z.enum(["first", "helped", "reveal", "retry", "review", "review_helped"]).optional(),
});

const CompleteSchema = z.object({ attemptId });

const SettingsSchema = z.object({
  childName: z.string().trim().min(1).max(40).optional(),
  dailyGoalMin: z.number().int().min(5).max(60).optional(),
});

const MemoryRoundSchema = z.object({
  topicId: z.string().min(1).max(80),
  pairs: z.number().int().min(2).max(5),
});

const TrainingReviewSchema = z.object({
  submissionId: z.string().trim().min(1).max(128).optional(),
  reviews: z
    .array(
      z.object({
        wordId: z.string().min(1).max(80),
        rating: z.enum(["again", "hard", "easy"]),
      }),
    )
    .min(1)
    .max(30),
});

const AdminTopicSchema = z.object({
  id: z.string().min(1).max(80),
  order: z.number().int().min(1).max(999),
  titleUz: z.string().min(1).max(120),
  titleEn: z.string().min(1).max(120),
  descriptionUz: z.string().min(1).max(300),
  artUrl: z.string().min(1).max(300),
  isPublished: z.boolean().optional(),
});

const AdminWordSchema = z.object({
  id: z.string().min(1).max(80),
  topicId: z.string().min(1).max(80),
  en: z.string().min(1).max(80),
  uz: z.string().min(1).max(120),
  phoneticUz: z.string().min(1).max(120),
  exampleEn: z.string().min(1).max(240),
  exampleUz: z.string().min(1).max(240),
  visual: z.string().min(1).max(32),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  tags: z.array(z.string().min(1).max(40)).optional(),
  imageUrl: z.string().max(500).nullable().optional(),
  audioEnUrl: z.string().max(500).nullable().optional(),
  sentenceAudioEnUrl: z.string().max(500).nullable().optional(),
});

const AdminLessonSchema = z.object({
  id: z.string().min(1).max(80),
  topicId: z.string().min(1).max(80),
  order: z.number().int().min(1).max(99),
  titleUz: z.string().min(1).max(120),
  gameType: z.enum([
    "learn_card",
    "picture_pick",
    "listen_pick",
    "match_pair",
    "word_build",
    "sentence_build",
    "memory_match",
  ]),
  isPublished: z.boolean().optional(),
  items: z.array(z.record(z.string(), z.unknown())).min(1).max(30),
});

async function courseBank(c: Context<KidsEnv>, db = createDrizzle(c.env.DB)) {
  const bank = await loadCurriculumBank(db);
  return c.get("course") === "ru" ? russianBank(bank) : bank;
}

export function createKidsApp() {
  const app = new Hono<KidsEnv>();
  const allowedOrigin = (origin: string, configured?: string) =>
    Boolean(
      origin &&
        configured
          ?.split(",")
          .map((value) => value.trim())
          .includes(origin),
    );

  app.use("/v1/*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    c.header("Referrer-Policy", "no-referrer");
    await next();
  });
  app.use(
    "/v1/*",
    cors({
      origin: (origin, c) => (allowedOrigin(origin, c.env.ALLOWED_ORIGINS) ? origin : ""),
      credentials: true,
      allowMethods: ["GET", "POST", "PATCH", "OPTIONS"],
      allowHeaders: ["Content-Type", "X-Admin-Key"],
    }),
  );
  app.use("/v1/*", async (c, next) => {
    if (
      ["POST", "PATCH"].includes(c.req.method) &&
      !allowedOrigin(c.req.header("Origin") ?? "", c.env.ALLOWED_ORIGINS)
    ) {
      return c.json({ error: "origin_not_allowed" }, 403);
    }
    await next();
  });
  app.onError((error, c) => {
    if (error instanceof ProgressConflict) return c.json({ error: "progress_busy" }, 409);
    console.error("Tilchi Kids API request failed", {
      name: error.name,
      message: error.message,
      method: c.req.method,
      path: c.req.path,
    });
    return c.json({ error: "service_unavailable" }, 503);
  });

  app.get("/v1/health", async (c) => {
    await c.env.DB.prepare("SELECT owner_id FROM kids_progress LIMIT 1").first();
    await c.env.DB.prepare("SELECT token_hash FROM kids_sessions LIMIT 1").first();
    await c.env.DB.prepare("SELECT subject FROM kids_google_identities LIMIT 1").first();
    await c.env.DB.prepare("SELECT id FROM curriculum_topics LIMIT 1").first();
    return c.json({ ok: true, service: "tilchi-kids-api" });
  });
  app.post("/v1/auth/session", ensureSession);
  app.post("/v1/auth/logout", signOut);
  app.get("/v1/auth/google/start", startGoogle);
  app.get("/v1/auth/google/callback", finishGoogle);

  // Dynamic curriculum admin endpoints (Drizzle ORM -> Cloudflare D1)
  app.use("/v1/admin/*", async (c, next) => {
    const key = c.env.ADMIN_API_KEY;
    const provided = c.req.header("X-Admin-Key");
    if (key) {
      if (provided !== key) return c.json({ error: "admin_unauthorized" }, 403);
    } else if (c.env.ENVIRONMENT !== "development") {
      return c.json({ error: "admin_disabled" }, 403);
    }
    await next();
  });

  app.post("/v1/admin/topics", async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = AdminTopicSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: "invalid_payload" }, 400);
    const db = createDrizzle(c.env.DB);
    await upsertTopic(db, parsed.data);
    return c.json({ ok: true, id: parsed.data.id });
  });

  app.post("/v1/admin/words", async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = AdminWordSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: "invalid_payload" }, 400);
    const db = createDrizzle(c.env.DB);
    await upsertWord(db, parsed.data);
    return c.json({ ok: true, id: parsed.data.id });
  });

  app.post("/v1/admin/lessons", async (c) => {
    const body = await c.req.json().catch(() => null);
    const parsed = AdminLessonSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: "invalid_payload" }, 400);
    const db = createDrizzle(c.env.DB);
    await upsertLessonWithItems(db, {
      ...parsed.data,
      gameType: parsed.data.gameType as GameType,
      items: parsed.data.items as unknown as GameItem[],
    });
    return c.json({ ok: true, id: parsed.data.id });
  });

  app.use("/v1/*", async (c, next) => {
    const courses = c.req.queries("course") ?? [];
    const course = courses[0] ?? "en";
    if (courses.length > 1 || (course !== "en" && course !== "ru")) {
      return c.json({ error: "invalid_course" }, 400);
    }
    const actor = await getActor(c);
    if (!actor) return c.json({ error: "session_required" }, 401);
    c.set("ownerId", actor.owner_id);
    c.set("course", course);
    c.set("progressId", courseProgressId(actor.owner_id, course));
    c.set("signedIn", actor.kind === "parent");
    await next();
  });

  app.post("/v1/account/delete", deleteAccount);

  app.get("/v1/path", async (c) => {
    const ownerId = c.get("progressId");
    const bank = await courseBank(c);
    const store = await readStore(c.env.DB, ownerId, bank);
    return c.json({ ...store.getPath(ownerId), course: c.get("course"), signedIn: c.get("signedIn") });
  });

  app.get("/v1/vocabulary", async (c) => {
    const ownerId = c.get("progressId");
    const bank = await courseBank(c);
    const store = await readStore(c.env.DB, ownerId, bank);
    return c.json(store.getVocabulary(ownerId));
  });

  const openLesson = async (c: Context<KidsEnv>, lessonId: string, missing: "lesson_not_found" | "topic_not_found") => {
    const progressId = c.get("progressId");
    const bank = await courseBank(c);
    const store = await readStore(c.env.DB, progressId, bank);
    const lesson = store.getPublicLesson(lessonId);
    if (!lesson) return c.json({ error: missing }, 404);
    if (c.env.ENVIRONMENT !== "development" && !store.canStartLesson(progressId, lesson.id)) {
      return c.json({ error: "free_limit_reached" }, 402);
    }
    return c.json({ lesson });
  };

  app.get("/v1/topics/:topicId/boss", (c) => openLesson(c, `boss:${c.req.param("topicId")}`, "topic_not_found"));
  app.get("/v1/lessons/:id", (c) => openLesson(c, c.req.param("id"), "lesson_not_found"));

  app.post("/v1/mini-games/memory", async (c) => {
    const parsed = MemoryRoundSchema.safeParse(await c.req.json().catch(() => null));
    if (!parsed.success) return c.json({ error: "invalid_payload" }, 400);
    const { topicId, pairs } = parsed.data;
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
  });

  app.get("/v1/training/cards", async (c) => {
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
  });

  app.post("/v1/training/review", async (c) => {
    const ownerId = c.get("progressId");
    const body = await c.req.json().catch(() => null);
    const parsed = TrainingReviewSchema.safeParse(body);
    if (!parsed.success) return c.json({ error: "invalid_payload" }, 400);
    const db = createDrizzle(c.env.DB);
    const bank = await courseBank(c, db);
    const validIds = new Set(bank.vocabulary.map((w) => w.id));
    const validReviews = parsed.data.reviews.filter((r) => validIds.has(r.wordId));
    if (validReviews.length === 0) return c.json({ error: "word_not_found" }, 404);

    const result = await recordReviews(c.env.DB, ownerId, bank, validReviews, parsed.data.submissionId);
    return c.json(result, result.ok ? 200 : 409);
  });

  app.post("/v1/lessons/:id/check", async (c) => {
    const pid = c.get("progressId");
    const body = await c.req.json().catch(() => null);
    const parsed = CheckSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "invalid_payload" }, 400);
    }
    const bank = await courseBank(c);
    const res = await writeProgress(
      c.env.DB,
      pid,
      (store) =>
        store.checkItem(
          pid,
          c.req.param("id"),
          parsed.data.itemId,
          parsed.data.answer,
          undefined,
          parsed.data.attemptId,
          parsed.data.phase,
          c.env.ENVIRONMENT === "development",
        ),
      bank,
    );
    if (!res.ok) return c.json({ error: res.error }, res.error === "free_limit_reached" ? 402 : 404);
    return c.json(res);
  });

  app.post("/v1/lessons/:id/complete", async (c) => {
    const pid = c.get("progressId");
    const body = await c.req.json().catch(() => null);
    const parsed = CompleteSchema.safeParse(body);
    if (!parsed.success) {
      return c.json({ error: "invalid_payload" }, 400);
    }
    const bank = await courseBank(c);
    const bypassFreeLimit = c.env.ENVIRONMENT === "development";
    const res = await writeProgress(
      c.env.DB,
      pid,
      (store) =>
        store.completeLesson(pid, c.req.param("id"), 0, 1, parsed.data.attemptId, undefined, true, bypassFreeLimit),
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

  app.post("/v1/parent/upgrade", (c) => c.json({ error: "billing_unavailable" }, 503));

  app.patch("/v1/parent/settings", async (c) => {
    if (!c.get("signedIn")) return c.json({ error: "parent_required" }, 403);
    const pid = c.get("progressId");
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
