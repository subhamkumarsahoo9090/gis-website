export type MapArea = {
  south: number;
  north: number;
  west: number;
  east: number;
};

type ChainPoint = {
  latitude: number | null;
  longitude: number | null;
  distance: number;
};

function haversineMeters(a: [number, number], b: [number, number]) {
  const earth = 6371000;
  const rad = Math.PI / 180;
  const dLat = (b[0] - a[0]) * rad;
  const dLng = (b[1] - a[1]) * rad;
  const lat1 = a[0] * rad;
  const lat2 = b[0] * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * earth * Math.asin(Math.min(1, Math.sqrt(h)));
}

function contains(lat: number, lng: number, area: MapArea) {
  return lat >= area.south && lat <= area.north && lng >= area.west && lng <= area.east;
}

/** Portion of a segment that lies inside the map square, as distances along the trench. */
function clipSegment(
  a: { latitude: number; longitude: number; distance: number },
  b: { latitude: number; longitude: number; distance: number },
  area: MapArea
) {
  let t0 = 0;
  let t1 = 1;
  const dLng = b.longitude - a.longitude;
  const dLat = b.latitude - a.latitude;
  const p = [-dLng, dLng, -dLat, dLat];
  const q = [a.longitude - area.west, area.east - a.longitude, a.latitude - area.south, area.north - a.latitude];
  for (let index = 0; index < 4; index += 1) {
    if (Math.abs(p[index]) < 1e-12) {
      if (q[index] < 0) return null;
      continue;
    }
    const t = q[index] / p[index];
    if (p[index] < 0) {
      if (t > t1) return null;
      if (t > t0) t0 = t;
    } else {
      if (t < t0) return null;
      if (t < t1) t1 = t;
    }
  }
  const span = b.distance - a.distance;
  return { d0: a.distance + span * t0, d1: a.distance + span * t1 };
}

/** Chainage covered by the trench inside a square drawn on the map. */
export function distanceInside(points: ChainPoint[], area: MapArea) {
  const located = points.filter(
    (point): point is { latitude: number; longitude: number; distance: number } =>
      point.latitude != null && point.longitude != null
  );
  let d0 = Infinity;
  let d1 = -Infinity;
  const cover = (distance: number) => {
    d0 = Math.min(d0, distance);
    d1 = Math.max(d1, distance);
  };
  located.forEach((point, index) => {
    const previous = index > 0 ? located[index - 1] : null;
    const inside = contains(point.latitude, point.longitude, area);
    const crosses = previous ? clipSegment(previous, point, area) : null;
    if (!inside && !crosses) return;
    cover(point.distance);
    if (previous && crosses) cover(previous.distance);
  });
  if (!Number.isFinite(d0) || !Number.isFinite(d1) || d1 < d0) return null;
  if (d1 - d0 < 0.05) return { d0: Math.max(0, d0 - 0.5), d1: d1 + 0.5 };
  return { d0, d1 };
}

/** Metres of a map line that fall inside the square. */
export function overlapMeters(coords: [number, number][], area: MapArea) {
  let distance = 0;
  const points: ChainPoint[] = coords.map((coord, index) => {
    if (index > 0) distance += haversineMeters(coords[index - 1], coord);
    return { latitude: coord[0], longitude: coord[1], distance };
  });
  const hit = distanceInside(points, area);
  return hit ? hit.d1 - hit.d0 : 0;
}
