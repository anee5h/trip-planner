import type {
  Destination,
  EditorialLifecycle,
} from "@/shared/types/destination";

export interface EditorialReviewQueueItem {
  id: string;
  name: string;
  nameJa?: string;
  region: string;
  prefecture: string;
  placeType: string;
  role: string;
  lifecycle: EditorialLifecycle;
  method: string;
  confidence: string;
  riskReasons: string[];
  sourcesCount: number;
  hasJapanese: boolean;
  checkedAt?: string;
  reviewedAt?: string;
}

export interface EditorialHighRiskHub {
  id: string;
  name: string;
  prefecture: string;
  region: string;
  riskReasons: string[];
}

export interface EditorialQualityReport {
  generatedAt: string;
  totalPlaces: number;
  lifecycleCounts: Record<string, number>;
  methodCounts: Record<string, number>;
  issues: {
    staleCount: number;
    lowConfidenceCount: number;
    missingSourcesCount: number;
    missingJapaneseCount: number;
    imageReviewCount: number;
    highRiskHubCount: number;
  };
  highRiskHubs: EditorialHighRiskHub[];
  reviewQueue: EditorialReviewQueueItem[];
}

const DAY_MS = 86_400_000;

/**
 * Pure editorial-quality analyzer with zero static catalogue imports, so
 * browser surfaces (EditorialDashboard) and CLI reports share the exact same
 * risk-classification rules without bundling destinations-index.json.
 */
export function analyzeEditorialQuality(
  places: readonly Destination[],
  nowMs: number = Date.now(),
): EditorialQualityReport {
  const lifecycleCounts: Record<string, number> = {
    published: 0,
    approved: 0,
    in_review: 0,
    draft: 0,
    legacy: 0,
  };

  const methodCounts: Record<string, number> = {
    manual: 0,
    assisted: 0,
    calculated: 0,
    unassigned: 0,
  };

  let staleCount = 0;
  let lowConfidenceCount = 0;
  let missingSourcesCount = 0;
  let missingJapaneseCount = 0;
  let imageReviewCount = 0;

  const reviewQueue: EditorialReviewQueueItem[] = [];
  const hubsMap = new Map<
    string,
    {
      id: string;
      name: string;
      prefecture: string;
      region: string;
      riskReasons: Set<string>;
    }
  >();

  for (const place of places) {
    const lifecycle = (place.editorial?.lifecycle ||
      "legacy") as EditorialLifecycle;
    lifecycleCounts[lifecycle] = (lifecycleCounts[lifecycle] || 0) + 1;

    const method =
      place.ratingMetadata?.method ||
      place.editorial?.changes?.[0]?.method ||
      "unassigned";
    methodCounts[method] = (methodCounts[method] || 0) + 1;

    const riskReasons: string[] = [];

    const checkedAtMs = place.editorial?.checkedAt
      ? new Date(place.editorial.checkedAt).getTime()
      : 0;
    const isStale =
      place.editorial?.freshness === "stale" ||
      place.editorial?.freshness === "review_due" ||
      (checkedAtMs > 0 && nowMs - checkedAtMs > 180 * DAY_MS);

    if (isStale) {
      staleCount++;
      riskReasons.push("stale_data");
    }

    const confidence = place.ratingMetadata?.confidence || "medium";
    if (confidence === "low") {
      lowConfidenceCount++;
      riskReasons.push("low_confidence_rating");
    }

    const sourcesCount = place.editorial?.sources?.length || 0;
    if (sourcesCount === 0) {
      missingSourcesCount++;
      riskReasons.push("missing_sources");
    }

    const hasJapanese = Boolean(
      place.nameJa ||
      (place.content?.ja?.name && place.content?.ja?.description),
    );
    if (!hasJapanese) {
      missingJapaneseCount++;
      riskReasons.push("missing_japanese");
    }

    if (place.imageNeedsReview) {
      imageReviewCount++;
      riskReasons.push("image_needs_review");
    }

    if (lifecycle !== "published" && lifecycle !== "approved") {
      riskReasons.push(`lifecycle_${lifecycle}`);
    }

    if (riskReasons.length > 0) {
      reviewQueue.push({
        id: place.id,
        name: place.name,
        nameJa: place.nameJa || place.content?.ja?.name,
        region: place.region,
        prefecture: place.prefecture,
        placeType: place.placeType || "destination",
        role: place.role || "poi",
        lifecycle,
        method,
        confidence,
        riskReasons,
        sourcesCount,
        hasJapanese,
        checkedAt: place.editorial?.checkedAt,
        reviewedAt: place.editorial?.reviewedAt,
      });

      if (place.role === "hub" || place.placeType === "hub") {
        if (!hubsMap.has(place.id)) {
          hubsMap.set(place.id, {
            id: place.id,
            name: place.name,
            prefecture: place.prefecture,
            region: place.region,
            riskReasons: new Set(),
          });
        }
        for (const reason of riskReasons) {
          hubsMap.get(place.id)!.riskReasons.add(reason);
        }
      }
    }
  }

  const highRiskHubs = Array.from(hubsMap.values()).map((hub) => ({
    id: hub.id,
    name: hub.name,
    prefecture: hub.prefecture,
    region: hub.region,
    riskReasons: Array.from(hub.riskReasons),
  }));

  return {
    generatedAt: new Date(nowMs).toISOString(),
    totalPlaces: places.length,
    lifecycleCounts,
    methodCounts,
    issues: {
      staleCount,
      lowConfidenceCount,
      missingSourcesCount,
      missingJapaneseCount,
      imageReviewCount,
      highRiskHubCount: highRiskHubs.length,
    },
    highRiskHubs,
    reviewQueue,
  };
}
