/** Splits saved places into the active list and the visited ones, keeping order. */
export function splitSavedByVisited<T extends { id: string }>(
  saved: readonly T[],
  isVisited: (id: string) => boolean,
): { active: T[]; visited: T[] } {
  const active: T[] = [];
  const visited: T[] = [];
  for (const place of saved)
    (isVisited(place.id) ? visited : active).push(place);
  return { active, visited };
}
