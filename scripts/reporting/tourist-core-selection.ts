import path from "node:path";
import { pathToFileURL } from "node:url";
import { loadCatalog } from "../catalog/loader";
import { JAPAN_PREFECTURES } from "../config/prefectures";
import {
  getUNESCOPropertyId,
  UNESCO_PROPERTY_LABELS,
} from "../../src/shared/data/unesco-properties";
import {
  validateAdmissionFact,
  validateLocalTransportFact,
} from "../../src/shared/services/budget/factValidation";

const TARGET = 300;
const MIN_PER_PREFECTURE = 2;
const SEASON_MONTHS = {
  spring: [3, 4, 5],
  summer: [6, 7, 8],
  autumn: [9, 10, 11],
  winter: [12, 1, 2],
};

export interface TouristCoreCandidateInput {
  id: string;
  name: string;
  prefecture?: string | null;
  importance?: string | null;
  status?: string | null;
  bestMonths?: readonly number[] | null;
  collections?:
    | readonly {
        collectionId?: string;
        confirmed?: boolean;
        source?: string;
      }[]
    | null;
  admission?: Parameters<typeof validateAdmissionFact>[0] | null;
  localTransport?: Parameters<typeof validateLocalTransportFact>[0] | null;
}

export function selectTouristCore(
  destinations: readonly TouristCoreCandidateInput[],
  options: { target?: number; minPerPrefecture?: number } = {},
) {
  const target = options.target ?? TARGET;
  const minPerPrefecture = options.minPerPrefecture ?? MIN_PER_PREFECTURE;

  const rows = destinations.map((place) => {
    const membership = place.collections?.find(
      (entry) => entry.collectionId === "unesco-japan" && entry.confirmed,
    );
    const propertyId = getUNESCOPropertyId(membership?.source);
    const unesco = Boolean(propertyId && UNESCO_PROPERTY_LABELS[propertyId]);
    const admission = place.admission;
    const admissionReady = Boolean(
      admission &&
      validateAdmissionFact(admission).valid &&
      (admission.state === "not_applicable" ||
        ((admission.state === "verified_paid" ||
          admission.state === "verified_free" ||
          admission.state === "variable_price") &&
          admission.provenance === "verified_source")),
    );
    const arrival = place.localTransport;
    const arrivalValid = Boolean(
      arrival && validateLocalTransportFact(arrival).valid,
    );
    const cityHub =
      arrivalValid &&
      arrival?.kind === "not_applicable" &&
      arrival.reason === "canonical_arrival_hub_record_itself";
    const arrivalReady =
      cityHub ||
      (arrivalValid &&
        (arrival?.kind === "verified_walking" ||
          (arrival?.kind === "verified_required_access" &&
            arrival.coverage === "all_required_access")));
    const priorityReasons = [
      place.importance === "flagship" || place.importance === "major"
        ? place.importance
        : null,
      unesco ? "confirmed UNESCO property" : null,
      cityHub ? "canonical arrival hub" : null,
    ].filter(Boolean);
    const blockers = [
      place.status === "published" || place.status === "verified"
        ? null
        : "publication status",
      admissionReady ? null : "verified admission or explicit inapplicability",
      arrivalReady ? null : "resolved arrival",
      place.prefecture && JAPAN_PREFECTURES.some((p) => p === place.prefecture)
        ? null
        : "catalogued prefecture",
      priorityReasons.length
        ? null
        : "major place, UNESCO property or arrival hub",
    ].filter(Boolean);
    const bestMonths = place.bestMonths ?? [];
    const seasons = Object.entries(SEASON_MONTHS)
      .filter(([, months]) =>
        months.some((month) => bestMonths.includes(month)),
      )
      .map(([season]) => season);

    return {
      id: place.id,
      name: place.name,
      prefecture: place.prefecture ?? null,
      importance: place.importance ?? null,
      unesco,
      seasons,
      blockers,
      priorityReasons,
    };
  });

  const rank = (row: (typeof rows)[number]) =>
    row.importance === "flagship"
      ? 3
      : row.unesco
        ? 2
        : row.importance === "major"
          ? 1
          : 0;
  const eligible = rows
    .filter((row) => row.blockers.length === 0)
    .sort((a, b) => rank(b) - rank(a) || a.id.localeCompare(b.id, "en"));
  const byPrefecture = new Map(
    JAPAN_PREFECTURES.map((prefecture) => [
      prefecture,
      eligible.filter((row) => row.prefecture === prefecture),
    ]),
  );
  const selectedIds = new Set(
    [...byPrefecture.values()].flatMap((places) =>
      places.slice(0, minPerPrefecture).map((row) => row.id),
    ),
  );
  for (const row of eligible) {
    if (selectedIds.size >= target) break;
    selectedIds.add(row.id);
  }
  const selected = eligible.filter((row) => selectedIds.has(row.id));
  const byPrefectureCount = Object.fromEntries(
    [...byPrefecture].map(([prefecture, places]) => [
      prefecture,
      places.filter((row) => selectedIds.has(row.id)).length,
    ]),
  );

  return {
    target,
    selected: selected.length,
    byPrefecture: byPrefectureCount,
    prefecturesBelowMinimum: Object.entries(byPrefectureCount)
      .filter(([, count]) => count < minPerPrefecture)
      .map(([prefecture]) => prefecture),
    bySeason: Object.fromEntries(
      Object.keys(SEASON_MONTHS).map((season) => [
        season,
        selected.filter((row) => row.seasons.includes(season)).length,
      ]),
    ),
    withoutPreferredSeason: selected.filter((row) => row.seasons.length === 0)
      .length,
    places: rows.map(({ blockers, priorityReasons, ...place }) => {
      const included = selectedIds.has(place.id);
      return {
        ...place,
        included,
        reason: included
          ? priorityReasons.join(", ")
          : blockers.length
            ? "Needs " + blockers.join(", ")
            : `Outside the ${target}-place limit after prioritizing prefecture coverage`,
      };
    }),
  };
}

async function main() {
  const { destinations } = await loadCatalog();
  const report = selectTouristCore(destinations);
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
}

const isMain =
  Boolean(process.argv[1]) &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  await main();
}
