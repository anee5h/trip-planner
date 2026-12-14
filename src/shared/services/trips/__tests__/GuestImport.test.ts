import { expect, it, vi } from "vitest";
import { copyGuestSaves } from "../GuestImport";
import type { Trip } from "@/shared/types/trip";
const from = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase", () => ({ supabase: { from } }));

it("re-reads newer account bookmarks on a concurrent edit and writes only favorites", async () => {
  const maybeSingle = vi
    .fn()
    .mockResolvedValueOnce({
      data: { favorites: ["kyoto"], updated_at: "one" },
    })
    .mockResolvedValueOnce({
      data: { favorites: ["kyoto", "osaka"], updated_at: "two" },
    });
  const select = vi
    .fn()
    .mockResolvedValueOnce({ data: [] })
    .mockResolvedValueOnce({ data: [{ id: "a" }] });
  const update = vi.fn(() => ({ eq: () => ({ eq: () => ({ select }) }) }));
  from.mockReturnValue({
    select: () => ({ eq: () => ({ maybeSingle }) }),
    update,
  });
  expect((await copyGuestSaves("a", ["ueno"], [])).favorites).toEqual([
    "kyoto",
    "osaka",
    "ueno",
  ]);
  expect(update).toHaveBeenLastCalledWith({
    favorites: ["kyoto", "osaka", "ueno"],
    updated_at: expect.any(String),
  });
});
it("uses the same insert-only key across tabs and different keys across owners", async () => {
  const upsert = vi.fn().mockResolvedValue({ error: null });
  from.mockReturnValue({ upsert });
  const draft = {
    id: "source",
    title: "Tokyo",
    stops: [],
    status: "draft",
  } as unknown as Trip;
  const [first, second, other] = await Promise.all(
    ["a", "a", "b"].map((owner) => copyGuestSaves(owner, [], [draft])),
  );
  expect(first).toEqual(second);
  expect(first.copies[0].copy).not.toBe(other.copies[0].copy);
  expect(upsert).toHaveBeenCalledWith(
    [expect.objectContaining({ id: first.copies[0].copy, user_id: "a" })],
    { onConflict: "id", ignoreDuplicates: true },
  );
});
