import { describe, expect, it } from "vitest";
import { onRequest } from "./[[path]].js";

describe("api/[[path]] catch-all JSON 404 handler", () => {
  it("returns structured JSON 404 with code, message, and hint", async () => {
    const res = await onRequest({
      request: new Request("https://meguruto.app/api/nonexistent-endpoint"),
    });
    expect(res.status).toBe(404);
    expect(res.headers.get("Content-Type")).toContain("application/json");
    expect(res.headers.get("Cache-Control")).toContain("no-store");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    const body = await res.json();
    expect(body).toMatchObject({
      ok: false,
      error: "not_found",
      code: "not_found",
      docs: "https://meguruto.app/docs",
      openapi: "https://meguruto.app/openapi.json",
    });
    expect(body.message).toContain("/api/nonexistent-endpoint");
    expect(body.hint).toContain("https://meguruto.app/openapi.json");
  });
});
