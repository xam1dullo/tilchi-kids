import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { kidsApi } from "./api";

type Call = { url: string; method: string; body?: unknown; credentials?: RequestCredentials };

const calls: Call[] = [];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/** Installs a fetch stub; `handler` decides the response for non-session requests. */
function stubFetch(handler: (call: Call, index: number) => Response | Promise<Response>) {
  let index = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const call: Call = {
        url,
        method: init?.method ?? "GET",
        body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
        credentials: init?.credentials,
      };
      calls.push(call);
      if (url.includes("/v1/auth/session")) return json({ signedIn: false, googleEnabled: true });
      return handler(call, index++);
    }),
  );
}

const settle = async <T>(promise: Promise<T>) => {
  const result = promise.then(
    (value) => ({ ok: true as const, value }),
    (error: unknown) => ({ ok: false as const, error }),
  );
  await vi.runAllTimersAsync();
  return result;
};

beforeEach(() => {
  calls.length = 0;
  vi.useFakeTimers();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("typed RPC client", () => {
  it("sends credentials and keeps the error contract", async () => {
    stubFetch(() => json({ error: "lesson_not_found" }, 404));
    const result = await settle(kidsApi.getLesson("missing"));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatchObject({ message: "lesson_not_found", status: 404 });
    expect(calls.every((call) => call.credentials === "include")).toBe(true);
    expect(calls.some((call) => call.url.endsWith("/v1/lessons/missing"))).toBe(true);
  });

  it("passes training card filters as query parameters", async () => {
    stubFetch(() => json({ cards: [], dueCount: 0 }));
    await settle(kidsApi.getTrainingCards("colors", 6, true));
    const cards = calls.find((call) => call.url.includes("/v1/training/cards"));
    expect(cards?.url).toContain("topicId=colors");
    expect(cards?.url).toContain("reviewOnly=true");
    expect(cards?.url).toContain("limit=6");
  });
});

describe("serialized progress mutations", () => {
  it("reuses the same submissionId when training/reviews retries after 409 progress_busy", async () => {
    stubFetch((_call, index) =>
      index === 0 ? json({ error: "progress_busy" }, 409) : json({ ok: true, xpEarned: 5, profile: {}, results: [] }),
    );
    const result = await settle(kidsApi.submitTrainingReview([{ wordId: "red", rating: "easy" }]));
    expect(result).toMatchObject({ ok: true });
    const reviews = calls.filter((call) => call.url.includes("/v1/training/review"));
    expect(reviews).toHaveLength(2);
    const first = reviews[0]?.body as { submissionId?: string };
    const second = reviews[1]?.body as { submissionId?: string };
    expect(first.submissionId).toBeTruthy();
    expect(second.submissionId).toBe(first.submissionId);
    expect(reviews[1]?.method).toBe("POST");
  });

  it("keeps a caller-provided submissionId across retries", async () => {
    stubFetch((_call, index) =>
      index < 2 ? json({ error: "progress_busy" }, 409) : json({ ok: true, xpEarned: 0, profile: {}, results: [] }),
    );
    await settle(kidsApi.submitTrainingReview([{ wordId: "red", rating: "hard" }], "deck-42"));
    const ids = calls
      .filter((call) => call.url.includes("/v1/training/review"))
      .map((call) => (call.body as { submissionId?: string }).submissionId);
    expect(ids).toEqual(["deck-42", "deck-42", "deck-42"]);
  });

  it("does not retry submission_conflict", async () => {
    stubFetch(() => json({ error: "submission_conflict" }, 409));
    const result = await settle(kidsApi.submitTrainingReview([{ wordId: "red", rating: "again" }], "deck-1"));
    expect(result.ok).toBe(false);
    expect(calls.filter((call) => call.url.includes("/v1/training/review"))).toHaveLength(1);
  });

  it("sends progress writes one at a time in call order", async () => {
    const started: string[] = [];
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    stubFetch(async (call) => {
      started.push(call.url.replace(/^.*\/v1/, "/v1"));
      if (call.url.includes("/check")) await gate;
      return json({ ok: true, correct: true, profile: {} });
    });
    const check = kidsApi.checkItem("colors-1", "item-1", "red", "att-1", "first");
    const complete = kidsApi.completeLesson("colors-1", "att-1");
    const settings = kidsApi.updateSettings({ childName: "Quyosh" });
    const memory = kidsApi.saveMemoryRound("colors", 4);
    await vi.advanceTimersByTimeAsync(0);
    expect(started).toEqual(["/v1/lessons/colors-1/check"]);
    release();
    const results = await settle(Promise.all([check, complete, settings, memory]));
    expect(results.ok).toBe(true);
    expect(started).toEqual([
      "/v1/lessons/colors-1/check",
      "/v1/lessons/colors-1/complete",
      "/v1/parent/settings",
      "/v1/mini-games/memory",
    ]);
    expect(calls.find((call) => call.url.includes("/v1/parent/settings"))?.method).toBe("PATCH");
  });

  it("lets the next progress write run after an earlier one fails with 409", async () => {
    stubFetch((call) =>
      call.url.includes("/complete") ? json({ error: "practice_incomplete" }, 409) : json({ ok: true, profile: {} }),
    );
    const complete = settle(kidsApi.completeLesson("colors-1", "att-1"));
    const settings = settle(kidsApi.updateSettings({ dailyGoalMin: 20 }));
    expect((await complete).ok).toBe(false);
    expect((await settings).ok).toBe(true);
  });
});
