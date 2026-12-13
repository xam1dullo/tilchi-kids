import { Hono } from "hono";
import { ensureSession, finishGoogle, signOut, startGoogle, type KidsEnv } from "../auth";

export const authRoutes = new Hono<KidsEnv>()
  .post("/v1/auth/session", ensureSession)
  .post("/v1/auth/logout", signOut)
  .get("/v1/auth/google/start", startGoogle)
  .get("/v1/auth/google/callback", finishGoogle);
