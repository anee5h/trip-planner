import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import {
  CollectionCardSkeleton,
  DestinationCardSkeleton,
  DestinationDetailsSkeleton,
  Skeleton,
  StatCardSkeleton,
} from "../Skeleton";

it.each([
  Skeleton,
  CollectionCardSkeleton,
  DestinationCardSkeleton,
  DestinationDetailsSkeleton,
  StatCardSkeleton,
])("%s respects reduced motion throughout the loading state", (Component) => {
  const markup = renderToStaticMarkup(<Component />);
  expect(markup).not.toMatch(/["\s]animate-pulse["\s]/);
});
