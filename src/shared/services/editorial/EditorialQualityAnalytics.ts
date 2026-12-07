import destinations from "@/shared/data/destinations-index.json";
import type { Destination } from "@/shared/types/destination";
import {
  analyzeEditorialQuality,
  type EditorialHighRiskHub,
  type EditorialQualityReport,
  type EditorialReviewQueueItem,
} from "./EditorialQualityAnalyzer";

export {
  analyzeEditorialQuality,
  type EditorialHighRiskHub,
  type EditorialQualityReport,
  type EditorialReviewQueueItem,
};

export function generateEditorialQualityReport(
  places: readonly Destination[] = destinations as Destination[],
): EditorialQualityReport {
  return analyzeEditorialQuality(places);
}
