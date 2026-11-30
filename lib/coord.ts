/** First stored accuracy, with every decimal kept. */
export function accuracyText(...values: unknown[]): string {
  for (const value of values) {
    const text = fullDecimal(value, "m");
    if (text) return text;
  }
  return "N/A";
}

/** Stored decimal plus an optional unit, with every digit kept. */
export function fullDecimal(value: unknown, unit = ""): string {
  const text = exactDecimal(value);
  if (!text) return "";
  const suffix = unit.trim();
  return suffix ? `${text} ${suffix}` : text;
}

/** Mongo Decimal128, a decimal string, or a number — the stored text, never rounded. */
export function exactDecimal(value: unknown): string {
  if (value == null || value === "") return "";
  if (typeof value === "object" && "$numberDecimal" in value) {
    return String((value as { $numberDecimal: unknown }).$numberDecimal ?? "").trim();
  }
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  if (typeof value === "string") return value.trim();
  return "";
}

/** Full-precision number for the map. Parsed from the original decimal, not a rounded display. */
export function coordNumber(value: unknown): number {
  const text = exactDecimal(value);
  if (!text) return NaN;
  const number = Number(text);
  return Number.isFinite(number) ? number : NaN;
}

type Point = {
  latitude?: unknown;
  longitude?: unknown;
  latitudeExact?: unknown;
  longitudeExact?: unknown;
  landmarks?: unknown;
} | null | undefined;

/** Keep the DB decimal string and a map number taken from that same string. */
export function withExactCoords<T>(point: T): T {
  if (!point || typeof point !== "object") return point;
  const record = point as Record<string, unknown>;
  const latitudeExact = exactDecimal(record.latitudeExact ?? record.latitude);
  const longitudeExact = exactDecimal(record.longitudeExact ?? record.longitude);
  const latitude = coordNumber(latitudeExact || record.latitude);
  const longitude = coordNumber(longitudeExact || record.longitude);
  const landmarks = Array.isArray(record.landmarks)
    ? record.landmarks.map((item) => withExactCoords(item))
    : record.landmarks;

  return {
    ...record,
    ...(Number.isFinite(latitude) ? { latitude } : {}),
    ...(Number.isFinite(longitude) ? { longitude } : {}),
    ...(latitudeExact ? { latitudeExact } : {}),
    ...(longitudeExact ? { longitudeExact } : {}),
    ...(landmarks !== undefined ? { landmarks } : {}),
  } as T;
}

export function latText(point: Point, fallback = "N/A"): string {
  if (!point) return fallback;
  return exactDecimal(point.latitudeExact ?? point.latitude) || fallback;
}

export function lngText(point: Point, fallback = "N/A"): string {
  if (!point) return fallback;
  return exactDecimal(point.longitudeExact ?? point.longitude) || fallback;
}

export function coordPair(point: Point, fallback = ""): string {
  const lat = latText(point, "");
  const lng = lngText(point, "");
  if (!lat && !lng) return fallback;
  return `${lat}, ${lng}`;
}

/** Marker position from the original decimal string. */
export function markerPosition(point: Point): [number, number] | null {
  if (!point) return null;
  const latitude = coordNumber(point.latitudeExact ?? point.latitude);
  const longitude = coordNumber(point.longitudeExact ?? point.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return [latitude, longitude];
}
