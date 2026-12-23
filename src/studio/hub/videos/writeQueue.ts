/** How long the changes to a video wait for one that gets no answer. */
export const WRITE_TIMEOUT_MS = 20_000;

/** The server did not answer in time: the change may have been made or not. */
export class WriteTimeoutError extends Error {
  constructor() {
    super('The server did not answer in time');
    this.name = 'WriteTimeoutError';
  }
}

export type WriteTask<T> = (signal: AbortSignal) => Promise<T>;

export interface WriteQueue {
  /** Runs `task` after every change already asked for this video. */
  enqueue<T>(videoId: number, task: WriteTask<T>, timeoutMs?: number): Promise<T>;
  /** How many videos have a change under way. For tests. */
  pending(): number;
}

/**
 * One change at a time per video, in the order they were asked for: two requests sent together can
 * arrive in either order, and the older choice could win on the server while the screen shows the
 * newer one. A request without an answer is given up, a failure does not stop the ones behind it.
 */
export function createWriteQueue(defaultTimeoutMs: number = WRITE_TIMEOUT_MS): WriteQueue {
  const tails = new Map<number, Promise<void>>();

  async function bounded<T>(task: WriteTask<T>, timeoutMs: number): Promise<T> {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const expiry = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        // Stopped for real: left alone, it could still land on top of a newer change.
        controller.abort();
        reject(new WriteTimeoutError());
      }, timeoutMs);
    });
    try {
      return await Promise.race([task(controller.signal), expiry]);
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }

  function enqueue<T>(videoId: number, task: WriteTask<T>, timeoutMs = defaultTimeoutMs): Promise<T> {
    const previous = tails.get(videoId) ?? Promise.resolve();
    const run = () => bounded(task, timeoutMs);
    const next = previous.then(run, run);
    const forget = () => { if (tails.get(videoId) === tail) tails.delete(videoId); };
    const tail: Promise<void> = next.then(forget, forget);
    tails.set(videoId, tail);
    return next;
  }

  return { enqueue, pending: () => tails.size };
}
