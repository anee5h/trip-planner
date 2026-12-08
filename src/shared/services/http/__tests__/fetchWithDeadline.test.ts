import { afterEach, expect, it, vi } from "vitest";
import { fetchWithDeadline } from "../fetchWithDeadline";

afterEach(() => vi.restoreAllMocks());

it("retries a timed-out request once with a fresh signal", async () => {
  const first = new AbortController();
  const second = new AbortController();
  vi.spyOn(AbortSignal, "timeout")
    .mockReturnValueOnce(first.signal)
    .mockReturnValueOnce(second.signal);
  const success = new Response("ok");
  const fetchMock = vi
    .spyOn(globalThis, "fetch")
    .mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          first.signal.addEventListener("abort", () =>
            reject(first.signal.reason),
          );
        }),
    )
    .mockResolvedValueOnce(success);
  const pending = fetchWithDeadline("https://example.org");
  first.abort(new DOMException("timed out", "TimeoutError"));

  await expect(pending).resolves.toBe(success);
  expect(fetchMock.mock.calls.map(([, options]) => options?.signal)).toEqual([
    first.signal,
    second.signal,
  ]);
});

it("stops after a second gateway failure", async () => {
  const fetchMock = vi
    .spyOn(globalThis, "fetch")
    .mockImplementation(async () => new Response(null, { status: 502 }));
  await expect(fetchWithDeadline("https://example.org")).resolves.toMatchObject(
    {
      status: 502,
    },
  );
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it.each([404, 429, 503])(
  "leaves an HTTP %i with Retry-After to the caller",
  async (status) => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(null, { status, headers: { "Retry-After": "10" } }),
      );
    await expect(
      fetchWithDeadline("https://example.org"),
    ).resolves.toMatchObject({ status });
    expect(fetchMock).toHaveBeenCalledOnce();
  },
);
