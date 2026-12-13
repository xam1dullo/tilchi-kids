import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  enqueueProgressMutation,
  serializeProgressMutation,
  setProgressRefresher,
  withProgressBusyRetry,
} from "./progress-queue";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const busy = () => Object.assign(new Error("progress_busy"), { status: 409 });
const tick = async () => {
  for (let i = 0; i < 10; i++) await Promise.resolve();
};

afterEach(() => {
  setProgressRefresher(undefined);
  vi.useRealTimers();
});

describe("serial progress queue", () => {
  it("runs concurrent mutations in FIFO order, each waiting for the previous one", async () => {
    const events: string[] = [];
    const gates = [deferred<void>(), deferred<void>(), deferred<void>()];
    const runs = gates.map((gate, index) =>
      enqueueProgressMutation(async () => {
        events.push("start-" + index);
        await gate.promise;
        events.push("end-" + index);
        return index;
      }),
    );

    await tick();
    expect(events).toEqual(["start-0"]);

    gates[1]?.resolve();
    await tick();
    // The second mutation cannot start while the first is still in flight.
    expect(events).toEqual(["start-0"]);

    gates[0]?.resolve();
    await tick();
    expect(events).toEqual(["start-0", "end-0", "start-1", "end-1", "start-2"]);

    gates[2]?.resolve();
    await expect(Promise.all(runs)).resolves.toEqual([0, 1, 2]);
    expect(events).toEqual(["start-0", "end-0", "start-1", "end-1", "start-2", "end-2"]);
  });

  it("does not let a failed mutation poison the queue for later mutations", async () => {
    const order: string[] = [];
    const first = enqueueProgressMutation(async () => {
      order.push("first");
      throw busy();
    });
    const second = enqueueProgressMutation(async () => {
      order.push("second");
      throw new Error("network");
    });
    const third = enqueueProgressMutation(async () => {
      order.push("third");
      return "saved";
    });

    await expect(first).rejects.toMatchObject({ status: 409, message: "progress_busy" });
    await expect(second).rejects.toThrow("network");
    await expect(third).resolves.toBe("saved");
    expect(order).toEqual(["first", "second", "third"]);
  });
});

describe("progress_busy retry", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("retries 409 progress_busy after a backoff and progress refetch", async () => {
    const refresh = vi.fn(async () => undefined);
    setProgressRefresher(refresh);
    const send = vi.fn<() => Promise<string>>().mockRejectedValueOnce(busy()).mockResolvedValueOnce("ok");

    const result = withProgressBusyRetry(send);
    await vi.advanceTimersByTimeAsync(1_000);

    await expect(result).resolves.toBe("ok");
    expect(send).toHaveBeenCalledTimes(2);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("gives up after bounded retries and surfaces the last progress_busy error", async () => {
    const send = vi.fn<() => Promise<string>>().mockRejectedValue(busy());
    const result = withProgressBusyRetry(send);
    const assertion = expect(result).rejects.toMatchObject({ status: 409, message: "progress_busy" });
    await vi.advanceTimersByTimeAsync(2_000);
    await assertion;
    expect(send).toHaveBeenCalledTimes(3);
  });

  it("does not retry other 409 errors such as practice_incomplete or submission_conflict", async () => {
    for (const code of ["practice_incomplete", "submission_conflict"]) {
      const send = vi.fn<() => Promise<string>>().mockRejectedValue(Object.assign(new Error(code), { status: 409 }));
      await expect(withProgressBusyRetry(send)).rejects.toMatchObject({ message: code });
      expect(send).toHaveBeenCalledTimes(1);
    }
  });

  it("still retries when the progress refetch fails", async () => {
    setProgressRefresher(async () => {
      throw new Error("offline");
    });
    const send = vi.fn<() => Promise<string>>().mockRejectedValueOnce(busy()).mockResolvedValueOnce("ok");
    const result = withProgressBusyRetry(send);
    await vi.advanceTimersByTimeAsync(1_000);
    await expect(result).resolves.toBe("ok");
  });

  it("keeps queued mutations serialized while one of them is retrying", async () => {
    const events: string[] = [];
    let attempts = 0;
    const first = serializeProgressMutation(async () => {
      attempts++;
      events.push("first-" + attempts);
      if (attempts === 1) throw busy();
      return "first";
    });
    const second = serializeProgressMutation(async () => {
      events.push("second");
      return "second";
    });
    await vi.advanceTimersByTimeAsync(1_000);
    await expect(first).resolves.toBe("first");
    await expect(second).resolves.toBe("second");
    expect(events).toEqual(["first-1", "first-2", "second"]);
  });
});
