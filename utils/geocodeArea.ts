export interface GeocodedArea {
  bounds: [[number, number], [number, number]];
  geojson: any | null;
  displayName: string;
}

export interface GeocodeResult extends GeocodedArea {
  /** Name of the area that was actually found (an ancestor when `approximate`). */
  matchedName: string;
  approximate: boolean;
}

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const cache = new Map<string, GeocodedArea | null>();

/** Strips block codes such as "(1126) Dadri" -> "Dadri". */
const cleanName = (name: string) => name.replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim();

async function search(query: string, featureType?: "state" | "settlement"): Promise<GeocodedArea | null> {
  const cacheKey = `${featureType ?? "any"}|${query}`;
  if (cache.has(cacheKey)) return cache.get(cacheKey) ?? null;

  const params = new URLSearchParams({
    q: query,
    format: "jsonv2",
    limit: "1",
    countrycodes: "in",
    polygon_geojson: "1",
    polygon_threshold: "0.0005",
  });
  if (featureType) params.set("featureType", featureType);

  const res = await fetch(`${NOMINATIM_URL}?${params.toString()}`, {
    headers: { "Accept-Language": "en" },
  });
  if (!res.ok) throw new Error(`Geocoding failed with status ${res.status}`);

  const [hit] = await res.json();
  if (!hit?.boundingbox) {
    cache.set(cacheKey, null);
    return null;
  }

  const [south, north, west, east] = hit.boundingbox.map(Number);
  const geojson =
    hit.geojson && (hit.geojson.type === "Polygon" || hit.geojson.type === "MultiPolygon")
      ? hit.geojson
      : null;

  const area: GeocodedArea = {
    bounds: [
      [south, west],
      [north, east],
    ],
    geojson,
    displayName: hit.display_name,
  };
  cache.set(cacheKey, area);
  return area;
}

async function searchExact(parts: string[]): Promise<GeocodedArea | null> {
  const [name, ...ancestors] = parts;

  if (ancestors.length === 0) {
    return search(`${name}, India`, "state");
  }

  // Try progressively shorter parent paths, but always keep the state so a
  // common name never resolves to a place in another state.
  for (let skip = 0; skip < ancestors.length; skip++) {
    const result = await search([name, ...ancestors.slice(skip), "India"].join(", "), "settlement");
    if (result) return result;
  }
  return null;
}

/**
 * Looks up an area from its name path (most specific first, e.g.
 * ["(1126) Dadri", "Greater Noida", "Uttar Pradesh"]). When the area itself
 * can't be found, falls back to the nearest ancestor that can.
 */
export async function geocodeArea(path: string[]): Promise<GeocodeResult | null> {
  const parts = path.map(cleanName).filter(Boolean);

  for (let level = 0; level < parts.length; level++) {
    const area = await searchExact(parts.slice(level));
    if (area) {
      return { ...area, matchedName: path[level], approximate: level > 0 };
    }
  }
  return null;
}
