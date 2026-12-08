import { afterEach, describe, expect, it, vi } from "vitest";
import { onRequestPost } from "./shortlist-poll.js";

const token = "d9428888-122b-41e1-8fd3-569d045c24fd";
const voter = "ef81a799-77a0-442d-a26b-d36646d5410a";
const account = "798ca988-f3d8-4259-93cc-322f5ef99bd8";

function fixture(body, headers) {
  return {
    request: new Request("https://meguruto.app/api/shortlist-poll", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    }),
    env: {
      SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "service-fixture",
      SUPABASE_PUBLISHABLE_KEY: "public-fixture",
      ASSETS: { fetch: vi.fn(async () => Response.json({})) },
    },
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("shortlist poll API", () => {
  it("uses the verified session account when creating a poll", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ id: account }))
      .mockResolvedValueOnce(Response.json(token));
    vi.stubGlobal("fetch", fetchMock);
    const result = await onRequestPost(
      fixture(
        {
          action: "create",
          choices: ["nijo-castle-kyoto", "uji"],
          poll_owner: voter,
        },
        { Authorization: "Bearer fixture" },
      ),
    );

    expect(await result.json()).toBe(token);
    expect(fetchMock.mock.calls[0][0].pathname).toBe("/auth/v1/user");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
      poll_owner: account,
      poll_choices: ["nijo-castle-kyoto", "uji"],
    });
  });

  it("uses its cookie identity for a ballot and ignores an identity sent in JSON", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ choices: [], selected: "uji" }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await onRequestPost(
      fixture(
        {
          action: "vote",
          token,
          choice: "uji",
          voter_id: account,
        },
        { Cookie: `__Secure-meguruto-ballot=${voter}` },
      ),
    );

    expect(result.status).toBe(200);
    expect(result.headers.get("Set-Cookie")).toBe(
      `__Secure-meguruto-ballot=${voter}; Path=/api/shortlist-poll; Max-Age=604800; HttpOnly; Secure; SameSite=Strict`,
    );
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      poll_token: token,
      voter_id: voter,
      picked: "uji",
    });
  });

  it("renews the same voter ID only when a poll is found", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({ choices: [], selected: null }))
        .mockResolvedValueOnce(Response.json(null)),
    );
    const read = () =>
      onRequestPost(
        fixture(
          { action: "read", token },
          { Cookie: `__Secure-meguruto-ballot=${voter}` },
        ),
      );
    const open = await read();
    expect(open.headers.get("Set-Cookie")).toContain(`=${voter};`);
    expect(open.headers.get("Set-Cookie")).toContain("Max-Age=604800");
    const expired = await read();
    expect(expired.status).toBe(404);
    expect(expired.headers.get("Set-Cookie")).toBeNull();
  });

  it("rejects a cross-site vote before calling Supabase", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const result = await onRequestPost(
      fixture(
        { action: "vote", token, choice: "uji" },
        {
          Origin: "https://another.example",
        },
      ),
    );
    expect(result.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
