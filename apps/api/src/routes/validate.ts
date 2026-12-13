import { zValidator } from "@hono/zod-validator";
import type { MiddlewareHandler } from "hono";
import type { z } from "zod";
import type { KidsEnv } from "../auth";

const JSON_CONTENT_TYPE = /^application\/([\w.-]+\+)?json$/i;

// The previous handlers parsed the body with c.req.json() regardless of
// Content-Type, while @hono/zod-validator only reads bodies sent as JSON.
// Present POST/PATCH bodies to it as application/json. Workerd request headers
// are immutable, so swap in a copy whose body readers delegate to the original.
export const parseBodyAsJson: MiddlewareHandler<KidsEnv> = async (c, next) => {
  const raw = c.req.raw;
  const mediaType = (raw.headers.get("content-type") ?? "").split(";")[0]?.trim() ?? "";
  if (["POST", "PATCH"].includes(raw.method) && !JSON_CONTENT_TYPE.test(mediaType)) {
    const headers = new Headers(raw.headers);
    headers.set("content-type", "application/json");
    const copy = new Request(raw.url, { method: raw.method, headers });
    Object.defineProperty(copy, "text", { value: () => raw.text() });
    Object.defineProperty(copy, "arrayBuffer", { value: () => raw.arrayBuffer() });
    c.req.raw = copy;
  }
  await next();
};

// JSON body validation that keeps the existing 400 {"error":"invalid_payload"}
// response. Malformed JSON makes zValidator throw a 400 HTTPException, which the
// root app's onError maps to the same response.
export function jsonBody<S extends z.ZodType>(schema: S) {
  return zValidator("json", schema, (result, c) => {
    if (!result.success) return c.json({ error: "invalid_payload" }, 400);
  });
}
