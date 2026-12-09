import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import spec from "../../public/openapi.json";
import { __resetRequestGuardState } from "../_request-guards.js";
import { onRequest as carRoute } from "./car-route.js";
import { onRequest as feedback } from "./feedback.js";
import { onRequest as odpt } from "./odpt.js";
import { onRequestPost as shortlistPoll } from "./shortlist-poll.js";

const versionHeader = spec.components.parameters.ApiVersion.name;

function context(path, body, version, ip = "192.0.2.1") {
  return {
    request: new Request(`https://meguruto.app/api/${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "CF-Connecting-IP": ip,
        ...(version === undefined ? {} : { [versionHeader]: version }),
      },
      body: JSON.stringify(body),
    }),
    env: {},
  };
}

describe("documented API version and quota", () => {
  beforeEach(() => {
    __resetRequestGuardState();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(0);
  });
  afterEach(() => vi.useRealTimers());

  it.each([
    ["car-route", carRoute, {}, 400, "car-route", 120, 600],
    ["odpt", odpt, { operation: "calendar" }, 200, "odpt", 60, 600],
    ["feedback", feedback, {}, 400, "feedback", 3, 600],
    [
      "shortlist-poll",
      shortlistPoll,
      { action: "create" },
      503,
      "shortlist-create",
      10,
      60,
    ],
    [
      "shortlist-poll",
      shortlistPoll,
      { action: "read", token: "11111111-1111-1111-1111-111111111111" },
      503,
      "shortlist-ballot",
      45,
      60,
    ],
  ])(
    "%s publishes its quota and supports explicit and implicit v1",
    async (path, handle, body, status, scope, limit, window) => {
      const operation = spec.paths[`/api/${path}`].post;
      expect(operation.parameters).toContainEqual({
        $ref: "#/components/parameters/ApiVersion",
      });

      const unsupported = await handle(context(path, body, "2"));
      expect(unsupported.status).toBe(400);
      expect(await unsupported.json()).toMatchObject({
        error: "unsupported_api_version",
        code: "unsupported_api_version",
      });
      expect(unsupported.headers.get("RateLimit")).toBeNull();

      const existing = await handle(context(path, body));
      const pinned = await handle(context(path, body, "1"));
      expect(existing.status).toBe(status);
      expect(pinned.status).toBe(status);
      expect(await pinned.json()).toEqual(await existing.json());
      expect(pinned.headers.get(versionHeader)).toBe("1");
      expect(pinned.headers.get("Vary")).toContain(versionHeader);
      expect(existing.headers.get("RateLimit")).toBe(
        `"${scope}";a=${limit - 1};w=${window}`,
      );
      expect(pinned.headers.get("RateLimit")).toBe(
        `"${scope}";a=${limit - 2};w=${window}`,
      );
      expect(pinned.headers.get("RateLimit-Policy")).toBe(
        `"${scope}";q=${limit};w=${window}`,
      );
    },
  );

  it("returns Retry-After for the remaining window and resets the quota", async () => {
    for (let count = 0; count < 3; count++) {
      expect((await feedback(context("feedback", {}))).status).toBe(400);
    }

    vi.setSystemTime(590_500);
    const blocked = await feedback(context("feedback", {}));
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toBe("10");
    expect(blocked.headers.get("RateLimit")).toBe('"feedback";a=0;w=10');
    expect(blocked.headers.get("RateLimit-Policy")).toBe(
      '"feedback";q=3;w=600',
    );

    const otherClient = await feedback(
      context("feedback", {}, "1", "192.0.2.2"),
    );
    expect(otherClient.status).toBe(400);

    vi.setSystemTime(600_000);
    const reset = await feedback(context("feedback", {}));
    expect(reset.status).toBe(400);
    expect(reset.headers.get("RateLimit")).toBe('"feedback";a=2;w=600');
    expect(reset.headers.get("Retry-After")).toBeNull();
  });
});
