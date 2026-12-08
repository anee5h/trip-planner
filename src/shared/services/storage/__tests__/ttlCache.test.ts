/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearTtlCacheByPrefix,
  readTtlCache,
  writeTtlCache,
} from "../ttlCache";

const isString = (value: unknown): value is string => typeof value === "string";

describe("ttlCache", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reads a valid entry with its original timestamp within TTL and evicts expired entries", () => {
    writeTtlCache("test:key", "cached-value", 1_000);

    expect(readTtlCache("test:key", 60_000, isString, 30_000)).toEqual({
      data: "cached-value",
      timestamp: 1_000,
    });
    expect(readTtlCache("test:key", 60_000, isString, 61_000)).toBeUndefined();
    expect(window.localStorage.getItem("test:key")).toBeNull();
  });

  it("supports sessionStorage isolation without writing to localStorage", () => {
    writeTtlCache("test:session", "ephemeral", 1_000, "session");

    expect(window.localStorage.getItem("test:session")).toBeNull();
    expect(
      readTtlCache("test:session", 60_000, isString, 2_000, "session"),
    ).toEqual({
      data: "ephemeral",
      timestamp: 1_000,
    });
  });

  it("rejects and removes corrupt or schema-invalid persisted payloads", () => {
    window.localStorage.setItem("test:corrupt", "{not-json");
    expect(
      readTtlCache("test:corrupt", 60_000, isString, 1_000),
    ).toBeUndefined();
    expect(window.localStorage.getItem("test:corrupt")).toBeNull();

    window.localStorage.setItem(
      "test:wrong-type",
      JSON.stringify({ timestamp: 1_000, data: 42 }),
    );
    expect(
      readTtlCache("test:wrong-type", 60_000, isString, 2_000),
    ).toBeUndefined();
    expect(window.localStorage.getItem("test:wrong-type")).toBeNull();
  });

  it("fails gracefully without throwing when localStorage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });

    expect(() => writeTtlCache("test:blocked", "value", 1_000)).not.toThrow();
    expect(
      readTtlCache("test:blocked", 60_000, isString, 1_500),
    ).toBeUndefined();
  });

  it("clears only keys matching the given prefix", () => {
    writeTtlCache("pref:a", "1", 1_000);
    writeTtlCache("pref:b", "2", 1_000);
    writeTtlCache("other:c", "3", 1_000);

    clearTtlCacheByPrefix("pref:");

    expect(window.localStorage.getItem("pref:a")).toBeNull();
    expect(window.localStorage.getItem("pref:b")).toBeNull();
    expect(window.localStorage.getItem("other:c")).not.toBeNull();
  });
});
