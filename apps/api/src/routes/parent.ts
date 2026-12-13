import { Hono } from "hono";
import type { KidsEnv } from "../auth";
import { writeProgress } from "../db/progress";
import { SettingsSchema } from "./schemas";
import { jsonBody } from "./validate";

export const parentRoutes = new Hono<KidsEnv>()
  .post("/v1/parent/upgrade", (c) => c.json({ error: "billing_unavailable" }, 503))
  .patch(
    "/v1/parent/settings",
    // Guests get 403 before the body is validated, as before.
    async (c, next) => {
      if (!c.get("signedIn")) return c.json({ error: "parent_required" }, 403);
      await next();
    },
    jsonBody(SettingsSchema),
    async (c) => {
      const pid = c.get("progressId");
      const profile = await writeProgress(c.env.DB, pid, (store) => store.updateSettings(pid, c.req.valid("json")));
      return c.json({ profile });
    },
  );
