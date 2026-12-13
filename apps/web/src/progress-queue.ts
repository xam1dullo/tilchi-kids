// Serial FIFO queue for mutations that write kids_progress. The server guards
// progress with an optimistic `revision` lock, so two overlapping writes from
// the same browser can race and one of them loses with 409 progress_busy.
// Running them one after another keeps the user's actions in order.

let tail: Promise<unknown> = Promise.resolve();

/** Runs `task` after every previously queued task settles (success or failure). */
export function enqueueProgressMutation<T>(task: () => Promise<T>): Promise<T> {
  const run = tail.then(task, task);
  // A failed task must not poison the queue for the tasks behind it.
  tail = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export const PROGRESS_BUSY_RETRIES = 2;
const RETRY_BACKOFF_MS = [150, 400];

export function isProgressBusy(error: unknown) {
  const failure = error as { status?: number; message?: string } | null;
  return failure?.status === 409 && failure.message === "progress_busy";
}

let refreshProgress: (() => Promise<unknown>) | undefined;

/** Lets the query layer refetch cached progress before a progress_busy retry. */
export function setProgressRefresher(refresh: (() => Promise<unknown>) | undefined) {
  refreshProgress = refresh;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Retries a progress write that lost the revision race (409 progress_busy),
 * after a short backoff and a progress refetch. Other errors, including other
 * 409s such as practice_incomplete or submission_conflict, are not retried.
 */
export async function withProgressBusyRetry<T>(send: () => Promise<T>, retries = PROGRESS_BUSY_RETRIES): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await send();
    } catch (error) {
      if (!isProgressBusy(error) || attempt >= retries) throw error;
      await wait(RETRY_BACKOFF_MS[attempt] ?? RETRY_BACKOFF_MS[RETRY_BACKOFF_MS.length - 1] ?? 400);
      await refreshProgress?.().catch(() => undefined);
    }
  }
}

/** Queues a kids_progress write and retries it while the server reports progress_busy. */
export function serializeProgressMutation<T>(send: () => Promise<T>): Promise<T> {
  return enqueueProgressMutation(() => withProgressBusyRetry(send));
}
