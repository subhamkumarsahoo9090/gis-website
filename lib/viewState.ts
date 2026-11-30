const KEY = "gis.view";

/** Opening view when nothing is filtered: Delhi in the upper half, Lucknow and Jaipur in frame. */
export const MAP_HOME = { lat: 27.95, lng: 78.35, zoom: 8 };

export function saveMapHome() {
  const current = loadView().map;
  saveView({
    mapFocus: null,
    map: { lat: MAP_HOME.lat, lng: MAP_HOME.lng, zoom: MAP_HOME.zoom, layer: current?.layer },
  });
}

export type SavedPopup = { kind: string; id: string };

export type SavedMapFocus = {
  id: string;
  label: string;
  bounds: [[number, number], [number, number]];
  geojson: unknown;
  showBoundary: boolean;
  requestedAt: number;
};

export type SavedTreeNode = {
  id: string;
  name: string;
  level: string;
  parentId: string | null;
  gpNames?: string[];
};

export type SavedView = {
  layers?: Record<string, boolean>;
  landbaseVisible?: Record<string, boolean>;
  mapFocus?: SavedMapFocus | null;
  map?: { lat: number; lng: number; zoom: number; layer?: "default" | "satellite" | "terrain" };
  sidebar?: Record<string, boolean>;
  networkSections?: Record<string, boolean>;
  treeExpanded?: SavedTreeNode[];
  treeSelected?: string[];
  popup?: SavedPopup | null;
};

let cache: SavedView | null = null;

function read(): SavedView {
  if (cache) return cache;
  if (typeof window === "undefined") return {};
  try {
    cache = JSON.parse(localStorage.getItem(KEY) || "{}") || {};
  } catch {
    cache = {};
  }
  return cache || {};
}

function write(next: SavedView) {
  cache = next;
  if (typeof window === "undefined") return;
  const dump = () => localStorage.setItem(KEY, JSON.stringify(cache));
  try {
    dump();
  } catch {
    if (cache.mapFocus) cache = { ...cache, mapFocus: { ...cache.mapFocus, geojson: null } };
    try {
      dump();
    } catch {
      /* storage is full */
    }
  }
}

export function loadView(): SavedView {
  return read();
}

export function saveView(patch: Partial<SavedView>) {
  const current = read();
  const next: SavedView = { ...current, ...patch };
  if (patch.sidebar) next.sidebar = { ...current.sidebar, ...patch.sidebar };
  if (patch.networkSections) next.networkSections = { ...current.networkSections, ...patch.networkSections };
  write(next);
}

export function isSavedMapFocus(value: unknown): value is SavedMapFocus {
  if (!value || typeof value !== "object") return false;
  const focus = value as SavedMapFocus;
  const bounds = focus.bounds;
  const point = (pair: unknown) =>
    Array.isArray(pair) &&
    pair.length === 2 &&
    pair.every((n) => typeof n === "number" && Number.isFinite(n));
  return (
    typeof focus.id === "string" &&
    typeof focus.label === "string" &&
    typeof focus.showBoundary === "boolean" &&
    Array.isArray(bounds) &&
    bounds.length === 2 &&
    point(bounds[0]) &&
    point(bounds[1])
  );
}
