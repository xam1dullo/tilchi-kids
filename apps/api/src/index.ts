import { Hono } from "hono";
import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import { courseProgressId, getActor, type KidsEnv } from "./auth";
import { ProgressConflict } from "./db/progress";
import { accountRoutes } from "./routes/account";
import { adminRoutes } from "./routes/admin";
import { authRoutes } from "./routes/auth";
import { healthRoutes } from "./routes/health";
import { learnerRoutes } from "./routes/learner";
import { lessonRoutes } from "./routes/lessons";
import { miniGameRoutes } from "./routes/mini-games";
import { parentRoutes } from "./routes/parent";
import { pathRoutes } from "./routes/path";
import { trainingRoutes } from "./routes/training";
import { parseBodyAsJson } from "./routes/validate";

export function createKidsApp() {
  const allowedOrigin = (origin: string, configured?: string) =>
    Boolean(
      origin &&
        configured
          ?.split(",")
          .map((value) => value.trim())
          .includes(origin),
    );

  // Chained so the route schema accumulates into AppType for the RPC client.
  const routes = new Hono<KidsEnv>()
    .use("/v1/*", async (c, next) => {
      c.header("Cache-Control", "no-store");
      c.header("Referrer-Policy", "no-referrer");
      await next();
    })
    .use(
      "/v1/*",
      cors({
        origin: (origin, c) => (allowedOrigin(origin, c.env.ALLOWED_ORIGINS) ? origin : ""),
        credentials: true,
        allowMethods: ["GET", "POST", "PATCH", "OPTIONS"],
        allowHeaders: ["Content-Type", "X-Admin-Key"],
      }),
    )
    .use("/v1/*", async (c, next) => {
      if (
        ["POST", "PATCH"].includes(c.req.method) &&
        !allowedOrigin(c.req.header("Origin") ?? "", c.env.ALLOWED_ORIGINS)
      ) {
        return c.json({ error: "origin_not_allowed" }, 403);
      }
      await next();
    })
    .use("/v1/*", parseBodyAsJson)
    .onError((error, c) => {
      if (error instanceof ProgressConflict) return c.json({ error: "progress_busy" }, 409);
      // zValidator raises a 400 HTTPException for malformed JSON bodies.
      if (error instanceof HTTPException && error.status === 400) {
        return c.json({ error: "invalid_payload" }, 400);
      }
      console.error("Tilchi Kids API request failed", {
        name: error.name,
        message: error.message,
        method: c.req.method,
        path: c.req.path,
      });
      return c.json({ error: "service_unavailable" }, 503);
    })
    .route("/", healthRoutes)
    .route("/", authRoutes)
    .route("/", adminRoutes)
    .use("/v1/*", async (c, next) => {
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
    })
    .route("/", accountRoutes)
    .route("/", pathRoutes)
    .route("/", lessonRoutes)
    .route("/", miniGameRoutes)
    .route("/", trainingRoutes)
    .route("/", parentRoutes)
    .route("/", learnerRoutes);

  return routes;
}

const app = createKidsApp();
export type AppType = typeof app;

export async function pruneExpiredSessions(db: KidsEnv["Bindings"]["DB"], nowMs = Date.now()) {
  await db.prepare("DELETE FROM kids_sessions WHERE expires_at <= ?").bind(nowMs).run();
}

export default {
  fetch: app.fetch,
  scheduled: async (_event: unknown, env: KidsEnv["Bindings"]) => {
    await pruneExpiredSessions(env.DB);
  },
};
