import type { Destination } from "@/shared/types/destination";
import {
  getFullPlaces,
  getLoadedLitePlaces,
  hasLoadedFullIndex,
  hasLoadedLiteIndex,
  toCanonicalPlace,
} from "@/shared/services/place/PlaceCatalog";
import { getDistance } from "@/shared/utils/distance";

const RELATIONSHIP_INDEX_URL = "/data/destination-relationships.json";

interface RelationshipIndexPayload {
  schemaVersion: number;
  sourceRecordCount: number;
  nodes: Destination[];
}

let relationshipIndexPromise: Promise<Destination[]> | null = null;
let loadedRelationshipPlaces: Destination[] | null = null;

/**
 * Loads the compact relationship/card projection exactly once per session.
 * It contains only relationship-relevant nodes and the card/map fields used
 * by destination detail rails; it is deliberately not the nationwide summary
 * catalogue. A failed request clears the singleton so retry can re-fetch.
 */
export function loadRelationshipIndex(
  customPlaces?: Destination[],
): Promise<Destination[]> {
  if (customPlaces) {
    loadedRelationshipPlaces = customPlaces.map((node) =>
      toCanonicalPlace(node),
    );
    DestinationRelationshipService.clearIndex();
    relationshipIndexPromise = Promise.resolve(loadedRelationshipPlaces);
    return relationshipIndexPromise;
  }
  if (!relationshipIndexPromise) {
    relationshipIndexPromise = fetch(RELATIONSHIP_INDEX_URL)
      .then((response) => {
        if (!response.ok) {
          throw new Error(
            `HTTP ${response.status} fetching relationship index`,
          );
        }
        return response.json() as Promise<RelationshipIndexPayload>;
      })
      .then((payload) => {
        if (
          !payload ||
          payload.schemaVersion !== 1 ||
          !Array.isArray(payload.nodes)
        ) {
          throw new Error("relationship index has an invalid shape");
        }
        // The projection is intentionally narrower than Destination. The
        // relationship service exposes the historic Destination return type
        // for card/map compatibility; the generated fields are validated by
        // the generator and this service never sends projection records to
        // full-data/editorial consumers.
        loadedRelationshipPlaces = payload.nodes.map((node) =>
          toCanonicalPlace(node),
        );
        DestinationRelationshipService.clearIndex();
        return loadedRelationshipPlaces;
      })
      .catch((error) => {
        relationshipIndexPromise = null;
        loadedRelationshipPlaces = null;
        DestinationRelationshipService.clearIndex();
        throw new Error(`failed to load relationship index: ${String(error)}`);
      });
  }
  return relationshipIndexPromise;
}

export function hasLoadedRelationshipIndex(): boolean {
  return loadedRelationshipPlaces !== null;
}

export function getLoadedRelationshipPlaces(): Destination[] {
  return loadedRelationshipPlaces ?? [];
}

export function resetRelationshipIndexForTests(): void {
  relationshipIndexPromise = null;
  loadedRelationshipPlaces = null;
  DestinationRelationshipService.clearIndex();
}

export class DestinationRelationshipService {
  private static byIdMap: Map<string, Destination> | null = null;
  private static childrenByParentMap: Map<string, Destination[]> | null = null;
  private static indexedCatalogue: Destination[] | null = null;

  private static relationshipCatalogue(): Destination[] {
    if (loadedRelationshipPlaces) return loadedRelationshipPlaces;
    if (hasLoadedFullIndex()) return getFullPlaces();
    if (hasLoadedLiteIndex()) return getLoadedLitePlaces();
    return [];
  }

  private static ensureIndex() {
    const all = this.relationshipCatalogue();

    // The detail route can render before the relationship projection has
    // resolved. Do not permanently cache that safe empty state; rebuild on
    // the first post-load access instead of making relationships timing
    // dependent.
    if (all.length === 0) {
      this.byIdMap = null;
      this.childrenByParentMap = null;
      this.indexedCatalogue = null;
      return;
    }
    if (this.byIdMap && this.indexedCatalogue === all) return;

    this.byIdMap = new Map();
    this.childrenByParentMap = new Map();

    for (const dest of all) {
      if (!dest.id) continue;
      this.byIdMap.set(dest.id, dest);

      const parentId = dest.relationships?.parentDestinationId;
      if (parentId) {
        if (!this.childrenByParentMap.has(parentId)) {
          this.childrenByParentMap.set(parentId, []);
        }
        this.childrenByParentMap.get(parentId)!.push(dest);
      }
    }
    this.indexedCatalogue = all;
  }

  /** Resets only the derived maps; the loaded projection remains reusable. */
  static clearIndex() {
    this.byIdMap = null;
    this.childrenByParentMap = null;
    this.indexedCatalogue = null;
  }

  /** Returns the parent container destination. */
  static getParentDestination(destination: Destination): Destination | null {
    this.ensureIndex();
    const parentId = destination.relationships?.parentDestinationId;
    if (!parentId) return null;
    return this.byIdMap?.get(parentId) || null;
  }

  /**
   * KAI-257 invariant: Evaluates whether candidate is a valid attraction/POI
   * belonging to hub.
   *
   * Rules:
   * 1. Hub cannot feature itself.
   * 2. Candidate must NOT be an administrative container entity (role === "hub",
   *    or kind in ["city", "town", "village", "ward", "region", "prefecture"] when not a POI).
   * 3. Candidate must be in the same prefecture.
   * 4. Candidate must belong to this hub:
   *    - If candidate has parentDestinationId, it MUST match hub.id.
   *    - If candidate has no parentDestinationId, candidate and hub must share the same municipality,
   *      and candidate must be a valid attraction entity (castle, temple, shrine, museum, park, onsen, etc.),
   *      excluding unparented multi-area natural regions / peninsulas.
   */
  static isValidChildSight(candidate: Destination, hub: Destination): boolean {
    if (!candidate || !hub) return false;
    if (candidate.id === hub.id) return false;
    if (candidate.role === "hub") return false;

    const containerKinds = [
      "city",
      "town",
      "village",
      "ward",
      "region",
      "prefecture",
    ];
    if (
      candidate.kind &&
      containerKinds.includes(candidate.kind as string) &&
      candidate.role !== "poi"
    ) {
      return false;
    }

    if (candidate.prefecture !== hub.prefecture) return false;

    if (candidate.relationships?.parentDestinationId) {
      return candidate.relationships.parentDestinationId === hub.id;
    }

    if (
      hub.municipalityId &&
      candidate.municipalityId &&
      hub.municipalityId === candidate.municipalityId
    ) {
      if (
        candidate.role === "standalone" &&
        ["nature", "mountain", "peninsula"].includes(candidate.kind ?? "")
      ) {
        return false;
      }
      return true;
    }

    return false;
  }

  /** Returns child attractions assigned to a parent hub. */
  static getChildDestinations(parentId: string): Destination[] {
    this.ensureIndex();
    const parent = this.byIdMap?.get(parentId);
    const children = this.childrenByParentMap?.get(parentId) || [];
    return children.filter(
      (place) =>
        place.id !== parentId &&
        place.role !== "hub" &&
        (!parent || place.prefecture === parent.prefecture),
    );
  }

  /**
   * The city/ward/town/village hub for a municipality and how many sights sit
   * in it. Hubs are never counted as sights, so a ward holding only its own
   * hub reports 0. Null until the relationship index has loaded.
   */
  static getMunicipalityGroup(
    municipalityId: string | undefined,
  ): { hub: Destination; sights: number } | null {
    if (!municipalityId) return null;
    let hub: Destination | undefined;
    let sights = 0;
    for (const place of this.relationshipCatalogue()) {
      if (place.municipalityId !== municipalityId) continue;
      if (place.role !== "hub") sights += 1;
      else if (
        !hub &&
        (place.kind === "ward" ||
          place.kind === "city" ||
          place.kind === "town" ||
          place.kind === "village")
      )
        hub = place;
    }
    return hub ? { hub, sights } : null;
  }

  /** Returns city hubs within a straight-line radius, ordered nearest first. */
  static getNearbyHubs(
    destination: Destination,
    radiusKm: number,
  ): Destination[] {
    this.ensureIndex();
    const origin = destination.coordinates;
    if (!origin) return [];

    return Array.from(this.byIdMap?.values() || [])
      .filter(
        (place) =>
          place.id !== destination.id &&
          place.role === "hub" &&
          Boolean(place.coordinates),
      )
      .flatMap((place) => {
        const coordinates = place.coordinates;
        if (!coordinates) return [];
        return [
          {
            place,
            distanceKm: getDistance(
              origin.lat,
              origin.lng,
              coordinates.lat,
              coordinates.lng,
            ),
          },
        ];
      })
      .filter(({ distanceKm }) => distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .map(({ place }) => place);
  }

  /**
   * Returns editorially featured top sights for a hub page.
   *
   * Top Sights in a hub must contain only actual attraction/POI entities
   * belonging to that hub. Peer destinations (cities, towns, villages, onsen
   * areas, hubs, regions) and cross-municipality / unrelated destinations
   * are strictly excluded.
   *
   * Never pads sparse rails with nearby or sibling destinations.
   */
  static getFeaturedChildDestinations(city: Destination): Destination[] {
    this.ensureIndex();
    if (!city || city.role !== "hub") return [];

    const featuredIds = city.relationships?.featuredDestinationIds;

    if (featuredIds && featuredIds.length > 0) {
      const validFeatured = featuredIds
        .map((id) => this.byIdMap?.get(id))
        .filter((d): d is Destination => Boolean(d))
        .filter((d) => this.isValidChildSight(d, city));

      if (validFeatured.length > 0) {
        return validFeatured;
      }
    }

    // Fallback: child attractions assigned to this hub
    return this.getChildDestinations(city.id)
      .filter((d) => this.isValidChildSight(d, city))
      .slice(0, 4);
  }

  /**
   * Returns places relevant to a destination without inferring municipality
   * membership from a shared prefecture. A destination's assigned hub always
   * appears first. Explicit editorial relationships choose the candidate set
   * over inferred siblings; either set is then ordered nearest first. Sibling
   * inference keeps nested area hubs (for example Ueno inside Taito)
   * because they are physical places and legitimate nearby destinations on
   * a place page.
   */
  static getNearbyDestinations(destination: Destination): Destination[] {
    this.ensureIndex();
    const rels = destination.relationships;
    const parent = this.getParentDestination(destination);
    let related: Destination[] = [];

    // Explicit editorial relationships take precedence over inferred siblings.
    if (rels?.nearbyDestinationIds && rels.nearbyDestinationIds.length > 0) {
      related = rels.nearbyDestinationIds
        .map((id) => this.byIdMap?.get(id))
        .filter((d): d is Destination => Boolean(d));
    } else if (rels?.parentDestinationId) {
      const parentHub = this.byIdMap?.get(rels.parentDestinationId);
      related = (
        this.childrenByParentMap?.get(rels.parentDestinationId) ?? []
      ).filter(
        (place) =>
          place.id !== destination.id &&
          (!parentHub || place.prefecture === parentHub.prefecture),
      );
    }

    const origin = destination.coordinates;
    const ordered = related
      .map((place, index) => {
        const coordinates = place.coordinates;
        const distanceKm =
          origin && coordinates
            ? getDistance(
                origin.lat,
                origin.lng,
                coordinates.lat,
                coordinates.lng,
              )
            : null;
        return { place, index, distanceKm };
      })
      .sort((a, b) => {
        if (a.distanceKm === null && b.distanceKm === null)
          return a.index - b.index;
        if (a.distanceKm === null) return 1;
        if (b.distanceKm === null) return -1;
        return a.distanceKm - b.distanceKm || a.index - b.index;
      })
      .map(({ place }) => place);

    const results = parent ? [parent, ...ordered] : ordered;
    return Array.from(
      new Map(results.map((place) => [place.id, place])).values(),
    );
  }

  /** Returns thematically related destinations. */
  static getRelatedDestinations(destination: Destination): Destination[] {
    this.ensureIndex();
    const rels = destination.relationships;

    if (rels?.relatedDestinationIds && rels.relatedDestinationIds.length > 0) {
      return rels.relatedDestinationIds
        .map((id) => this.byIdMap?.get(id))
        .filter((d): d is Destination => Boolean(d));
    }

    return [];
  }
}
