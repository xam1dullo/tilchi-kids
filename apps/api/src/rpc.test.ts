import { testClient } from "hono/testing";
import { hc, type InferRequestType, type InferResponseType } from "hono/client";
import { describe, expect, expectTypeOf, it } from "vitest";
import { createKidsApp } from "./index";
import type { AppType } from "./rpc";
import type { Bindings } from "./auth";

const origin = "http://localhost:5176";

function env(): Bindings {
  const rows = new Map<string, unknown>();
  return {
    ENVIRONMENT: "development",
    ALLOWED_ORIGINS: origin,
    DB: {
      prepare(sql: string) {
        const statement = (params: unknown[]): ReturnType<Bindings["DB"]["prepare"]> => ({
          bind: (...values) => statement(values),
          first: async <T>() => (sql.includes("FROM kids_sessions") ? ((rows.get(String(params[0])) ?? null) as T | null) : null),
          all: async <T = Record<string, unknown>>() => ({ results: [] as T[] }),
          raw: async <T = unknown[]>() => [] as T[],
          run: async () => {
            if (sql.startsWith("INSERT INTO kids_sessions")) rows.set(String(params[0]), { owner_id: params[1], kind: params[2] });
            return { meta: { changes: 1 } };
          },
        });
        return statement([]);
      },
      batch: async () => [],
    },
  };
}

describe("typed RPC contract", () => {
  it("exposes AppType as a type-only export", async () => {
    const mod = await import("@tilchi-kids/api/rpc");
    expect(Object.keys(mod)).toEqual([]);
  });

  it("infers request and response types for chained sub-app routes", () => {
    const client = hc<AppType>("http://localhost");
    expectTypeOf(client.v1.path.$get).toBeFunction();
    expectTypeOf(client.v1.auth.session.$post).toBeFunction();
    expectTypeOf(client.v1.lessons[":id"].check.$post).toBeFunction();
    expectTypeOf(client.v1.parent.settings.$patch).toBeFunction();
    type CheckInput = InferRequestType<(typeof client.v1.lessons)[":id"]["check"]["$post"]>;
    expectTypeOf<CheckInput["json"]>().toMatchTypeOf<{ itemId: string; answer: string; attemptId: string }>();
    expectTypeOf<CheckInput["param"]>().toEqualTypeOf<{ id: string }>();
    type SessionResponse = InferResponseType<typeof client.v1.auth.session.$post, 200>;
    expectTypeOf<SessionResponse>().toEqualTypeOf<{ signedIn: boolean; googleEnabled: boolean }>();
    type HealthResponse = InferResponseType<typeof client.v1.health.$get, 200>;
    expectTypeOf<HealthResponse>().toEqualTypeOf<{ ok: true; service: string }>();
  });

  it("dispatches through the typed client and keeps validation errors", async () => {
    const bindings = env();
    const client = testClient<AppType>(createKidsApp(), bindings);
    const health = await client.v1.health.$get();
    expect(health.status).toBe(200);
    expect(await health.json()).toEqual({ ok: true, service: "tilchi-kids-api" });

    const session = await client.v1.auth.session.$post({}, { headers: { Origin: origin } });
    expect(session.status).toBe(200);
    const cookie = session.headers.getSetCookie().map((line) => line.split(";")[0]).join("; ");
    expect(cookie).toContain("kids_guest=");

    const invalid = await client.v1["mini-games"].memory.$post(
      { json: { topicId: "topic-colors", pairs: 9 } },
      { headers: { Origin: origin, Cookie: cookie } },
    );
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toEqual({ error: "invalid_payload" });

    const malformed = await createKidsApp().request(
      "/v1/mini-games/memory",
      { method: "POST", headers: { Origin: origin, Cookie: cookie, "Content-Type": "application/json" }, body: "{bad" },
      bindings,
    );
    expect(malformed.status).toBe(400);
    expect(await malformed.json()).toEqual({ error: "invalid_payload" });
  });
});
