import { expect, it } from "vitest";
import type { Trip } from "@/shared/types/trip";
import { selectTripToResume } from "../HomeRailService";

const draft: Trip = {
  id: "draft",
  userId: "guest",
  title: "Tokyo",
  status: "draft",
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
  stops: [{ id: "one", type: "custom", name: "Lunch" }],
};
it("prefers the nearest active plan and excludes other accounts and past trips", () => {
  const next = { ...draft, id: "next", startDate: "2026-12-15" };
  expect(
    selectTripToResume(
      [
        draft,
        { ...draft, startDate: "2026-12-13" },
        { ...draft, userId: "other", startDate: "2026-12-14" },
        { ...draft, startDate: "2026-12-20" },
        next,
      ],
      "guest",
      "2026-12-14",
    ),
  ).toBe(next);
});
it("resumes the most recently edited draft with stops", () => {
  const recent = { ...draft, id: "new", updatedAt: "2026-12-01" };
  expect(
    selectTripToResume(
      [draft, recent, { ...recent, stops: [], updatedAt: "2026-12-02" }],
      "guest",
      "2026-12-14",
    ),
  ).toBe(recent);
  expect(
    selectTripToResume(
      [
        { ...draft, status: "completed" },
        { ...draft, status: "cancelled" },
      ],
      "guest",
      "2026-12-14",
    ),
  ).toBeUndefined();
});
