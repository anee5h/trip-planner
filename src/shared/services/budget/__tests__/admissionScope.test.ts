import { expect, it } from "vitest";
import catalogue from "@/shared/data/destinations-index.json";
import type { Destination } from "@/shared/types/destination";
import { calculateTripEstimate } from "../tripEstimateEngine";

function admission(id: string, visitDate?: string) {
  const dest = (catalogue as unknown as Destination[]).find(
    (d) => d.id === id,
  )!;
  return calculateTripEstimate({
    dest,
    partySize: 2,
    duration: "fullDay",
    visitDate,
  }).components.find((c) => c.evidence.scope === "admission")!;
}

it.each([
  "ginza-urban",
  "mt-tanigawa",
  "hokokuji",
  "onomichi-port-shimanami-cycling-segment",
  "bank-of-iwate-red-brick",
  "akashi-kaikyo-bridge",
])("does not charge general admission for %s", (id) => {
  expect(admission(id).cost.kind).toBe("not_applicable");
});

it.each([
  ["shirakawa-komine-castle", "2026-12-22", 0],
  ["hirosaki-castle", "2026-11-23", 640],
  ["hirosaki-castle", "2026-11-24", 0],
  ["shikisai-no-oka", "2026-09-30", 1600],
  ["shikisai-no-oka", "2026-10-01", 0],
  ["hamamatsu-flower-park", "2026-08-31", 0],
  ["tendo-shogi-museum", "2026-11-17", 0],
  ["tendo-shogi-museum", "2026-11-18", 640],
  ["sado-toki-forest-park", "2026-12-15", 0],
  ["sado-toki-forest-park", "2027-12-14", 1000],
  ["takino-suzuran-hillside-national-park", "2026-12-23", 0],
  ["takino-suzuran-hillside-national-park", "2026-04-20", 900],
] as const)("prices %s for two on %s", (id, date, total) => {
  const row = admission(id, date);
  expect(row.cost).toEqual({ kind: "bounded", min: total, max: total });
  expect(row.evidence.state).toBe(
    total === 0 ? "verified_free" : "verified_paid",
  );
});
it.each([undefined, "2026-02-30"])(
  "retains the seasonal range without a valid date (%s)",
  (date) => {
    expect(admission("shikisai-no-oka", date).cost).toEqual({
      kind: "bounded",
      min: 0,
      max: 1600,
    });
  },
);
