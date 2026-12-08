const ATTEMPT_TIMEOUT_MS = 4000;
const TRANSIENT_STATUSES = new Set([408, 502, 503, 504]);

export interface FetchWithDeadlineOptions {
  /** Hook run before each attempt (including retries), before its timeout starts. */
  beforeAttempt?: () => Promise<void> | void;
}

/** Bound public-provider GETs without retrying throttled requests. */
export async function fetchWithDeadline(
  url: string,
  options?: FetchWithDeadlineOptions,
): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    if (options?.beforeAttempt) {
      await options.beforeAttempt();
    }
    const signal = AbortSignal.timeout(ATTEMPT_TIMEOUT_MS);
    try {
      const response = await fetch(url, { signal });
      if (
        attempt === 1 ||
        !TRANSIENT_STATUSES.has(response.status) ||
        response.headers?.has("Retry-After")
      ) {
        return response;
      }
      // Discard an error body before making a second request.
      void response.body?.cancel().catch(() => {});
    } catch (error) {
      if (attempt === 1 || (!signal.aborted && !(error instanceof TypeError))) {
        throw error;
      }
    }
  }
}
