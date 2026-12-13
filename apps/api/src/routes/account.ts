import { Hono } from "hono";
import { deleteAccount, type KidsEnv } from "../auth";

export const accountRoutes = new Hono<KidsEnv>().post("/v1/account/delete", deleteAccount);
