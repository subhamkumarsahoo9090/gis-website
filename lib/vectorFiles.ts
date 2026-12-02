/** Reads MapInfo TAB, Esri shapefile, and dBase DBF into the same features the map already draws. */

import type { KmlAttribute, KmlFeature, ParsedKml } from "./kml";

type Entry = { name: string; bytes: Uint8Array };
type Xy = [number, number];
type Draft = {
  kind: KmlFeature["kind"];
  positions: Xy[];
  holes: Xy[][];
  attributes: KmlAttribute[];
  name: string;
  color?: string;
};

const GIS_EXT = new Set(["shp", "shx", "dbf", "prj", "cpg", "sbn", "sbx", "qpj", "tab", "map", "dat", "id", "ind"]);
const NAME_FIELDS = ["name", "label", "title", "blk_name", "dt_name", "ring_code1"];
const PREFERRED_FIELDS = ["ring_code1", "blk_name", "dt_name", "st_name", "consmethod", "start_stru", "end_stru", "phase"];
const MAX_FEATURES = 100_000;
const MAX_VERTICES = 1_500_000;
const WGS_A = 6378137;
const WGS_INV_F = 298.257223563;

const LINE_PAINT = { color: "#d97706", opacity: 1, weight: 3, fillColor: "#d97706", fillOpacity: 0, radius: 0 };
const POLY_PAINT = { color: "#d97706", opacity: 1, weight: 2, fillColor: "#d97706", fillOpacity: 0.22, radius: 0 };
const POINT_PAINT = { color: "#1f2937", opacity: 1, weight: 2, fillColor: "#1f2937", fillOpacity: 1, radius: 6 };

export const UPLOAD_ACCEPT =
  ".kml,.kmz,.zip,.rar,.tab,.shp,.dbf,.shx,.prj,.cpg,.map,.dat,.id,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz,application/vnd.rar";
export const UPLOAD_PATTERN = /\.(kml|kmz|zip|rar|tab|shp|dbf|shx|prj|cpg|map|dat|id)$/i;

type Crs =
  | { kind: "geo" }
  | { kind: "tm"; lon0: number; lat0: number; k0: number; falseE: number; falseN: number; toMeters: number }
  | { kind: "mercator"; lon0: number; k0: number; falseE: number; falseN: number; toMeters: number; radius: number }
  | { kind: "unknown"; label: string };

export function fileExtension(name: string) {
  const base = name.split(/[/\\]/).pop() || name;
  const dot = base.lastIndexOf(".");
  return dot >= 0 ? base.slice(dot + 1).toLowerCase() : "";
}

export function isGisFileName(name: string) {
  return GIS_EXT.has(fileExtension(name));
}

function stemKey(name: string) {
  const norm = name.replace(/\\/g, "/").toLowerCase();
  const slash = norm.lastIndexOf("/");
  const dir = slash >= 0 ? norm.slice(0, slash + 1) : "";
  const base = slash >= 0 ? norm.slice(slash + 1) : norm;
  const dot = base.lastIndexOf(".");
  return dir + (dot > 0 ? base.slice(0, dot) : base);
}

export function groupUploadFiles(files: File[]): File[][] {
  const loose: File[][] = [];
  const buckets = new Map<string, File[]>();
  const order: string[] = [];
  for (const file of files) {
    if (!isGisFileName(file.name)) {
      loose.push([file]);
      continue;
    }
    const key = stemKey(file.name);
    if (!buckets.has(key)) {
      buckets.set(key, []);
      order.push(key);
    }
    buckets.get(key)!.push(file);
  }
  return [...order.map((key) => buckets.get(key)!), ...loose];
}

export function primaryUpload(files: File[]): File {
  const score = (name: string) => {
    const ext = fileExtension(name);
    if (ext === "shp" || ext === "tab") return 0;
    if (ext === "kml" || ext === "kmz" || ext === "zip" || ext === "rar") return 1;
    if (ext === "dbf" || ext === "dat" || ext === "map") return 2;
    return 5;
  };
  return [...files].sort((a, b) => score(a.name) - score(b.name) || a.name.length - b.name.length)[0];
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let crc = index;
    for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    table[index] = crc;
  }
  return table;
})();

function crc32(data: Uint8Array) {
  let crc = 0xffffffff;
  for (let index = 0; index < data.length; index += 1) crc = CRC_TABLE[(crc ^ data[index]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function storeZip(files: Entry[]) {
  const encoder = new TextEncoder();
  const names = files.map((file) => encoder.encode(file.name.split(/[/\\]/).pop() || file.name));
  const now = new Date();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
  const day = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  let size = 22;
  files.forEach((file, index) => {
    size += 30 + names[index].length + file.bytes.length + 46 + names[index].length;
  });
  const out = new Uint8Array(size);
  const view = new DataView(out.buffer);
  const offsets: number[] = [];
  let cursor = 0;
  files.forEach((file, index) => {
    offsets.push(cursor);
    view.setUint32(cursor, 0x04034b50, true);
    view.setUint16(cursor + 4, 20, true);
    view.setUint16(cursor + 10, time, true);
    view.setUint16(cursor + 12, day, true);
    view.setUint32(cursor + 14, crc32(file.bytes), true);
    view.setUint32(cursor + 18, file.bytes.length, true);
    view.setUint32(cursor + 22, file.bytes.length, true);
    view.setUint16(cursor + 26, names[index].length, true);
    out.set(names[index], cursor + 30);
    out.set(file.bytes, cursor + 30 + names[index].length);
    cursor += 30 + names[index].length + file.bytes.length;
  });
  const central = cursor;
  files.forEach((file, index) => {
    view.setUint32(cursor, 0x02014b50, true);
    view.setUint16(cursor + 4, 20, true);
    view.setUint16(cursor + 6, 20, true);
    view.setUint16(cursor + 12, time, true);
    view.setUint16(cursor + 14, day, true);
    view.setUint32(cursor + 16, crc32(file.bytes), true);
    view.setUint32(cursor + 20, file.bytes.length, true);
    view.setUint32(cursor + 24, file.bytes.length, true);
    view.setUint16(cursor + 28, names[index].length, true);
    view.setUint32(cursor + 42, offsets[index], true);
    out.set(names[index], cursor + 46);
    cursor += 46 + names[index].length;
  });
  view.setUint32(cursor, 0x06054b50, true);
  view.setUint16(cursor + 8, files.length, true);
  view.setUint16(cursor + 10, files.length, true);
  view.setUint32(cursor + 12, cursor - central, true);
  view.setUint32(cursor + 16, central, true);
  return out;
}

/** The server only stores KMZ, KML, ZIP, and RAR, so SHP, TAB, and DBF sets are zipped (name.shp.zip) before saving. */
export async function packForUpload(files: File[], primary: File): Promise<File> {
  if (/\.(kml|kmz|zip|rar)$/i.test(primary.name)) return primary;
  const entries = await Promise.all(files.map(async (file) => ({ name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) })));
  const zipped = storeZip(entries);
  const buffer = new ArrayBuffer(zipped.byteLength);
  new Uint8Array(buffer).set(zipped);
  return new File([buffer], `${primary.name}.zip`, { type: "application/zip" });
}

function findExt(group: Entry[], ext: string) {
  return group.find((entry) => fileExtension(entry.name) === ext);
}

export function parseVectorEntries(entries: Entry[]): ParsedKml {
  const groups = new Map<string, Entry[]>();
  for (const entry of entries) {
    if (!isGisFileName(entry.name)) continue;
    const key = stemKey(entry.name);
    const list = groups.get(key) || [];
    list.push(entry);
    groups.set(key, list);
  }
  if (!groups.size) throw new Error("Select the .shp or .tab file as well. The other files in the set can be chosen with it.");
  const features: KmlFeature[] = [];
  const errors: string[] = [];
  for (const group of groups.values()) {
    try {
      features.push(...readGroup(group));
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "Could not read that file.");
    }
  }
  if (!features.length) throw new Error(errors[0] || "This file has no lines, points, or areas to draw.");
  if (features.length > MAX_FEATURES) throw new Error("This file has too many shapes to draw at once.");
  return summarize(features.slice(0, MAX_FEATURES));
}

function readGroup(group: Entry[]): KmlFeature[] {
  const shp = findExt(group, "shp");
  const tab = findExt(group, "tab");
  const map = findExt(group, "map");
  const dbf = findExt(group, "dbf");
  const dat = findExt(group, "dat");
  const drafts: Draft[] = [];
  const errors: string[] = [];
  const collect = (read: () => Draft[]) => {
    try {
      drafts.push(...read());
    } catch (error) {
      errors.push(error instanceof Error ? error.message : "Could not read that file.");
    }
  };
  if (shp) collect(() => readShapefile(shp.bytes, dbf?.bytes, findExt(group, "cpg")?.bytes));
  if (tab || map) collect(() => readTab(tab?.bytes, map?.bytes, (dat || (!shp ? dbf : undefined))?.bytes));
  if (!shp && !tab && !map && (dbf || dat)) collect(() => readTable((dbf || dat)!.bytes));
  if (!drafts.length) {
    throw new Error(errors[0] || "Select the .shp or .tab file as well. The other files in the set can be chosen with it.");
  }
  return projectDrafts(drafts, crsForGroup(group, tab?.bytes));
}

function summarize(features: KmlFeature[]): ParsedKml {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  const counts = new Map<string, number>();
  for (const feature of features) {
    const rings = [feature.positions, ...feature.holes];
    for (const ring of rings) {
      for (const [lat, lng] of ring) {
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
      }
    }
    if (!feature.iconHref) counts.set(feature.color, (counts.get(feature.color) || 0) + 1);
  }
  const colors = [...counts.entries()]
    .map(([color, count]) => ({ color, count }))
    .sort((a, b) => b.count - a.count);
  return {
    features,
    colors,
    featureCount: features.length,
    bounds: Number.isFinite(minLat) ? [[minLat, minLng], [maxLat, maxLng]] : null,
    icons: {},
  };
}

function projectDrafts(drafts: Draft[], crs: Crs): KmlFeature[] {
  const sample: Xy[] = [];
  for (const draft of drafts) {
    for (const point of draft.positions) {
      sample.push(point);
      if (sample.length >= 24) break;
    }
    if (sample.length >= 24) break;
  }
  const project = projector(crs, sample);
  const features: KmlFeature[] = [];
  let vertices = 0;
  const push = (draft: Draft, positions: Xy[], holes: Xy[][]) => {
    const placed = positions.map((point) => project(point[0], point[1]));
    const placedHoles = holes.map((ring) => ring.map((point) => project(point[0], point[1])));
    const kept = placed.filter((point) => point[0] >= -90 && point[0] <= 90 && point[1] >= -180 && point[1] <= 180);
    if (draft.kind === "point" ? kept.length < 1 : draft.kind === "line" ? kept.length < 2 : kept.length < 3) return;
    vertices += kept.length + placedHoles.reduce((sum, ring) => sum + ring.length, 0);
    if (features.length >= MAX_FEATURES || vertices > MAX_VERTICES) {
      throw new Error("This file has too many shapes to draw at once.");
    }
    const paint = draft.kind === "point" ? POINT_PAINT : draft.kind === "polygon" ? POLY_PAINT : LINE_PAINT;
    const color = draft.color || paint.color;
    features.push({
      id: `shape-${features.length}`,
      name: draft.name,
      kind: draft.kind,
      positions: draft.kind === "point" ? kept.slice(0, 1) : kept,
      holes: draft.kind === "polygon" ? placedHoles : [],
      attributes: draft.attributes,
      ...paint,
      color,
      fillColor: draft.kind === "line" ? color : draft.kind === "polygon" ? color : color,
    });
  };
  for (const draft of drafts) {
    if (draft.kind === "point") {
      for (const point of draft.positions) push(draft, [point], []);
    } else {
      push(draft, draft.positions, draft.holes);
    }
  }
  if (!features.length) throw new Error("This file has no lines, points, or areas to draw.");
  return features;
}

function projector(crs: Crs, sample: Xy[]): (x: number, y: number) => Xy {
  if (crs.kind === "unknown") {
    if (sample.every(([x, y]) => x >= -180 && x <= 180 && y >= -90 && y <= 90)) return (x, y) => [y, x];
    throw new Error(`This file uses ${crs.label}, which this map cannot place. Export it as WGS84 (EPSG:4326) and upload it again.`);
  }
  if (crs.kind === "geo" || sample.every(([x, y]) => x >= -180 && x <= 180 && y >= -90 && y <= 90)) {
    return (x, y) => [y, x];
  }
  if (crs.kind === "tm") {
    return (x, y) => inverseTm(x, y, crs);
  }
  if (crs.kind === "mercator") {
    return (x, y) => {
      const east = (x - crs.falseE) * crs.toMeters;
      const north = (y - crs.falseN) * crs.toMeters;
      const lng = crs.lon0 + (east / (crs.radius * crs.k0)) * (180 / Math.PI);
      const lat = (Math.PI / 2 - 2 * Math.atan(Math.exp(-north / (crs.radius * crs.k0)))) * (180 / Math.PI);
      return [lat, lng];
    };
  }
  return (x, y) => [y, x];
}

function inverseTm(x: number, y: number, crs: Extract<Crs, { kind: "tm" }>): Xy {
  const a = WGS_A;
  const f = 1 / WGS_INV_F;
  const e2 = f * (2 - f);
  const ep2 = e2 / (1 - e2);
  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const east = (x - crs.falseE) * crs.toMeters;
  const north = (y - crs.falseN) * crs.toMeters;
  const lat0 = (crs.lat0 * Math.PI) / 180;
  const m0 =
    a *
    ((1 - e2 / 4 - (3 * e2 * e2) / 64 - (5 * e2 * e2 * e2) / 256) * lat0 -
      (3 * e2 / 8 + (3 * e2 * e2) / 32 + (45 * e2 * e2 * e2) / 1024) * Math.sin(2 * lat0) +
      ((15 * e2 * e2) / 256 + (45 * e2 * e2 * e2) / 1024) * Math.sin(4 * lat0) -
      ((35 * e2 * e2 * e2) / 3072) * Math.sin(6 * lat0));
  const M = m0 + north / crs.k0;
  const mu = M / (a * (1 - e2 / 4 - (3 * e2 * e2) / 64 - (5 * e2 * e2 * e2) / 256));
  const phi1 =
    mu +
    ((3 * e1) / 2 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) +
    ((21 * e1 ** 2) / 16 - (55 * e1 ** 4) / 32) * Math.sin(4 * mu) +
    ((151 * e1 ** 3) / 96) * Math.sin(6 * mu) +
    ((1097 * e1 ** 4) / 512) * Math.sin(8 * mu);
  const sin1 = Math.sin(phi1);
  const cos1 = Math.cos(phi1);
  const tan1 = Math.tan(phi1);
  const c1 = ep2 * cos1 * cos1;
  const t1 = tan1 * tan1;
  const n1 = a / Math.sqrt(1 - e2 * sin1 * sin1);
  const r1 = (a * (1 - e2)) / (1 - e2 * sin1 * sin1) ** 1.5;
  const d = east / (n1 * crs.k0);
  const lat =
    phi1 -
    ((n1 * tan1) / r1) *
      (d ** 2 / 2 -
        ((5 + 3 * t1 + 10 * c1 - 4 * c1 * c1 - 9 * ep2) * d ** 4) / 24 +
        ((61 + 90 * t1 + 298 * c1 + 45 * t1 * t1 - 252 * ep2 - 3 * c1 * c1) * d ** 6) / 720);
  const lng =
    (crs.lon0 * Math.PI) / 180 +
    (d - ((1 + 2 * t1 + c1) * d ** 3) / 6 + ((5 - 2 * c1 + 28 * t1 - 3 * c1 * c1 + 8 * ep2 + 24 * t1 * t1) * d ** 5) / 120) / cos1;
  return [(lat * 180) / Math.PI, (lng * 180) / Math.PI];
}

function crsForGroup(group: Entry[], tab: Uint8Array | undefined): Crs {
  if (tab) {
    const text = new TextDecoder("latin1").decode(tab);
    const fromTab = crsFromMapInfo(text, undefined);
    if (fromTab) return fromTab;
  }
  const prj = findExt(group, "prj");
  if (prj) return crsFromWkt(new TextDecoder("latin1").decode(prj.bytes));
  const map = findExt(group, "map");
  if (map) {
    try {
      return crsFromMapHeader(map.bytes) || { kind: "geo" };
    } catch {
      return { kind: "geo" };
    }
  }
  return { kind: "geo" };
}

function crsFromWkt(wkt: string): Crs {
  if (!/PROJCS\s*\[/i.test(wkt)) return { kind: "geo" };
  const projection = /PROJECTION\s*\[\s*"([^"]+)"/i.exec(wkt)?.[1] || "a projected coordinate system";
  const toMeters = /UNIT\s*\[\s*"[^"]*"\s*,\s*([0-9.eE+-]+)\s*\]\s*\]\s*$/i.exec(wkt);
  const unit = toMeters ? Number(toMeters[1]) : 1;
  const meters = Number.isFinite(unit) && unit > 0 ? unit : 1;
  const num = (name: string, fallback: number) => {
    const match = new RegExp(`PARAMETER\\s*\\[\\s*"${name}"\\s*,\\s*([-+0-9.eE]+)`, "i").exec(wkt);
    const value = match ? Number(match[1]) : fallback;
    return Number.isFinite(value) ? value : fallback;
  };
  const radius = /SPHEROID\s*\[\s*"[^"]*"\s*,\s*([0-9.]+)/i.exec(wkt);
  const a = radius ? Number(radius[1]) : WGS_A;
  if (/transverse_mercator/i.test(projection)) {
    return {
      kind: "tm",
      lon0: num("Central_Meridian", 0),
      lat0: num("Latitude_Of_Origin", 0),
      k0: num("Scale_Factor", 1) || 1,
      falseE: num("False_Easting", 0),
      falseN: num("False_Northing", 0),
      toMeters: meters,
    };
  }
  if (/mercator/i.test(projection)) {
    return {
      kind: "mercator",
      lon0: num("Central_Meridian", num("Longitude_Of_Origin", 0)),
      k0: num("Scale_Factor", 1) || 1,
      falseE: num("False_Easting", 0),
      falseN: num("False_Northing", 0),
      toMeters: meters,
      radius: Number.isFinite(a) && a > 0 ? a : WGS_A,
    };
  }
  return { kind: "unknown", label: projection.replace(/_/g, " ") };
}

function crsFromMapInfo(text: string, header: MapHeader | undefined): Crs | null {
  const match = /CoordSys\s+\w+\s+Projection\s+(\d+)\s*,\s*(\d+)([^\r\n]*)/i.exec(text);
  if (!match) {
    if (/CoordSys\s+NonEarth/i.test(text)) return { kind: "geo" };
    return header ? crsFromHeader(header) : null;
  }
  const proj = Number(match[1]);
  const rest = match[3] || "";
  const unit = /"([^"]+)"/.exec(rest)?.[1] || "";
  const nums = [...rest.matchAll(/[-+]?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?/g)].map((item) => Number(item[0]));
  return mapInfoProjection(proj, unit, nums, header?.unitsId);
}

function crsFromMapHeader(bytes: Uint8Array): Crs | null {
  return crsFromHeader(readMapHeader(bytes));
}

function crsFromHeader(header: MapHeader): Crs | null {
  return mapInfoProjection(header.projId, "", header.params, header.unitsId);
}

function mapInfoProjection(proj: number, unit: string, nums: number[], unitsId?: number): Crs | null {
  if (proj === 1 || proj === 0) return { kind: "geo" };
  const toMeters = unitScale(unit, unitsId);
  if (proj === 8) {
    return {
      kind: "tm",
      lon0: nums[0] || 0,
      lat0: nums[1] || 0,
      k0: nums[2] > 0 ? nums[2] : 1,
      falseE: nums[3] || 0,
      falseN: nums[4] || 0,
      toMeters,
    };
  }
  if (proj === 10) {
    return {
      kind: "mercator",
      lon0: nums[0] || 0,
      k0: nums[2] > 0 ? nums[2] : 1,
      falseE: nums[3] || 0,
      falseN: nums[4] || 0,
      toMeters,
      radius: WGS_A,
    };
  }
  return { kind: "unknown", label: `MapInfo projection ${proj}` };
}

function unitScale(unit: string, unitsId?: number) {
  const value = unit.toLowerCase().trim();
  if (value === "m" || value === "meter" || value === "meters" || value === "metre" || value === "metres") return 1;
  if (value === "km" || value.startsWith("kilomet")) return 1000;
  if (value === "ft" || value === "foot" || value === "feet") return 0.3048;
  if (value === "mi" || value.startsWith("mile")) return 1609.344;
  if (value === "yd" || value.startsWith("yard")) return 0.9144;
  if (value === "mm") return 0.001;
  if (value === "cm") return 0.01;
  if (value.includes("survey")) return 1200 / 3937;
  if (!value && unitsId != null) {
    const known = [1609.344, 1000, 0.0254, 0.3048, 0.9144, 0.001, 0.01, 1, 1200 / 3937, 1852];
    return known[unitsId] ?? 1;
  }
  return 1;
}

type TableRow = Record<string, string>;

function readShapefile(shp: Uint8Array, dbf: Uint8Array | undefined, cpg: Uint8Array | undefined): Draft[] {
  const view = viewOf(shp);
  if (shp.byteLength < 100 || view.getInt32(0, false) !== 9994) throw new Error("This shapefile could not be read.");
  const encoding = textEncoding(dbf, cpg ? new TextDecoder("latin1").decode(cpg) : "");
  const rows = dbf ? readDbf(dbf, encoding).rows : [];
  const declared = view.getInt32(24, false) * 2;
  const fileBytes = declared >= 100 && declared <= shp.byteLength ? declared : shp.byteLength;
  const drafts: Draft[] = [];
  let offset = 100;
  let record = 0;
  while (offset + 8 <= fileBytes) {
    const words = view.getInt32(offset + 4, false);
    if (words < 2 || offset + 8 + words * 2 > shp.byteLength) break;
    const content = offset + 8;
    const shapeType = view.getInt32(content, true);
    const described = attributesFrom(rows[record] || {});
    record += 1;
    const family = shapeFamily(shapeType);
    if (family && shapeType !== 0) {
      const parts = readShapeParts(view, content, family);
      if (family === "polygon") {
        for (const polygon of polygonParts(parts)) {
          drafts.push({ kind: "polygon", positions: polygon.outer, holes: polygon.holes, ...described });
        }
      } else if (family === "line") {
        for (const line of parts) {
          if (line.length >= 2) drafts.push({ kind: "line", positions: line, holes: [], ...described });
        }
      } else {
        const points = parts.flat();
        if (points.length) drafts.push({ kind: "point", positions: points, holes: [], ...described });
      }
    }
    offset += 8 + words * 2;
  }
  if (!drafts.length) throw new Error("This file has no lines, points, or areas to draw.");
  return drafts;
}

function shapeFamily(type: number): "point" | "line" | "polygon" | "points" | null {
  if (type === 1 || type === 11 || type === 21) return "point";
  if (type === 3 || type === 13 || type === 23) return "line";
  if (type === 5 || type === 15 || type === 25) return "polygon";
  if (type === 8 || type === 18 || type === 28) return "points";
  return null;
}

function readShapeParts(view: DataView, content: number, family: "point" | "line" | "polygon" | "points"): Xy[][] {
  if (family === "point") {
    const x = view.getFloat64(content + 4, true);
    const y = view.getFloat64(content + 12, true);
    return Number.isFinite(x) && Number.isFinite(y) ? [[[x, y]]] : [];
  }
  const numParts = family === "points" ? 1 : view.getInt32(content + 36, true);
  const numPoints = view.getInt32(content + (family === "points" ? 36 : 40), true);
  if (numParts < 1 || numPoints < 1 || numParts > numPoints || numPoints > 2_000_000) return [];
  const parts: number[] = [];
  let cursor = content + 44;
  if (family === "points") {
    parts.push(0);
    cursor = content + 40;
  } else {
    for (let index = 0; index < numParts; index += 1) {
      parts.push(view.getInt32(cursor, true));
      cursor += 4;
    }
  }
  const points: Xy[] = [];
  for (let index = 0; index < numPoints; index += 1) {
    const x = view.getFloat64(cursor, true);
    const y = view.getFloat64(cursor + 8, true);
    cursor += 16;
    if (Number.isFinite(x) && Number.isFinite(y)) points.push([x, y]);
  }
  return parts.map((start, index) => {
    const end = index + 1 < parts.length ? parts[index + 1] : points.length;
    return points.slice(Math.max(0, start), Math.max(start, end));
  });
}

function polygonParts(rings: Xy[][]): { outer: Xy[]; holes: Xy[][] }[] {
  const usable = rings.filter((ring) => ring.length >= 3);
  if (!usable.length) return [];
  const areas = usable.map(signedArea);
  if (!areas.some((area) => area < 0) || !areas.some((area) => area > 0)) {
    return usable.map((outer) => ({ outer, holes: [] }));
  }
  const polygons: { outer: Xy[]; holes: Xy[][] }[] = [];
  let current: { outer: Xy[]; holes: Xy[][] } | null = null;
  usable.forEach((ring, index) => {
    if (areas[index] < 0 || !current) {
      current = { outer: ring, holes: [] };
      polygons.push(current);
    } else {
      current.holes.push(ring);
    }
  });
  return polygons;
}

function signedArea(ring: Xy[]) {
  let sum = 0;
  for (let index = 0; index < ring.length - 1; index += 1) {
    sum += ring[index][0] * ring[index + 1][1] - ring[index + 1][0] * ring[index][1];
  }
  return sum;
}

function readTable(bytes: Uint8Array): Draft[] {
  const { rows } = readDbf(bytes, textEncoding(bytes, ""));
  const fields = rows.length ? Object.keys(rows[0]) : [];
  const latName = pickColumn(fields, "lat");
  const lngName = pickColumn(fields, "lng");
  if (!latName || !lngName) {
    throw new Error("This DBF has no coordinates. Upload it with the matching SHP, or include latitude and longitude columns.");
  }
  const drafts: Draft[] = [];
  for (const row of rows) {
    const lat = Number(row[latName]);
    const lng = Number(row[lngName]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      throw new Error("This DBF is not in longitude and latitude. Export it as WGS84 (EPSG:4326) and upload it again.");
    }
    const described = attributesFrom(row);
    drafts.push({ kind: "point", positions: [[lng, lat]], holes: [], ...described });
  }
  if (!drafts.length) throw new Error("This file has no lines, points, or areas to draw.");
  return drafts;
}

function pickColumn(fields: string[], axis: "lat" | "lng") {
  const rank = (name: string) => {
    const key = name.toLowerCase().replace(/[^a-z]/g, "");
    const lat = ["latitude", "lat", "pointy", "ylat", "y", "northing"];
    const lng = ["longitude", "long", "lon", "lng", "pointx", "xlon", "x", "easting"];
    const list = axis === "lat" ? lat : lng;
    const index = list.indexOf(key);
    return index < 0 ? 99 : index;
  };
  return [...fields].sort((a, b) => rank(a) - rank(b)).find((name) => rank(name) < 99) || "";
}

function readDbf(bytes: Uint8Array, encoding: string): { rows: TableRow[] } {
  if (bytes.byteLength < 32) throw new Error("This DBF file could not be read.");
  const view = viewOf(bytes);
  const count = view.getUint32(4, true);
  const headerSize = view.getUint16(8, true);
  const recordSize = view.getUint16(10, true);
  if (headerSize < 33 || recordSize < 2 || count > 2_000_000) throw new Error("This DBF file could not be read.");
  const fields: { name: string; type: string; length: number; decimal: number }[] = [];
  let cursor = 32;
  while (cursor + 32 <= headerSize - 1 && bytes[cursor] !== 0x0d) {
    const rawName = bytes.subarray(cursor, cursor + 11);
    const end = rawName.indexOf(0);
    const name = decodeText(end >= 0 ? rawName.subarray(0, end) : rawName, encoding).replace(/\s+/g, " ").trim();
    fields.push({
      name: name || `FIELD${fields.length + 1}`,
      type: String.fromCharCode(bytes[cursor + 11] || 67).toUpperCase(),
      length: bytes[cursor + 16] || 0,
      decimal: bytes[cursor + 17] || 0,
    });
    cursor += 32;
  }
  if (!fields.length) throw new Error("This DBF file could not be read.");
  const rows: TableRow[] = [];
  const limit = Math.min(count, Math.floor((bytes.byteLength - headerSize) / recordSize));
  for (let index = 0; index < limit; index += 1) {
    const start = headerSize + index * recordSize;
    if (bytes[start] === 0x2a) {
      rows.push({});
      continue;
    }
    const row: TableRow = {};
    let fieldAt = start + 1;
    for (const field of fields) {
      const slice = bytes.subarray(fieldAt, fieldAt + field.length);
      row[field.name] = fieldValue(slice, field.type, field.decimal, encoding);
      fieldAt += field.length;
    }
    rows.push(row);
  }
  return { rows };
}

function fieldValue(slice: Uint8Array, type: string, decimal: number, encoding: string) {
  if (type === "I" || type === "+" || (type === "B" && slice.byteLength === 8) || type === "Y") {
    const view = new DataView(slice.buffer, slice.byteOffset, slice.byteLength);
    if ((type === "I" || type === "+") && slice.byteLength >= 4) return String(view.getInt32(0, true));
    if (type === "Y" && slice.byteLength >= 8) return String(Number(view.getBigInt64(0, true)) / 10000);
    if (type === "B" && slice.byteLength >= 8) {
      const value = view.getFloat64(0, true);
      return Number.isFinite(value) ? String(value) : "";
    }
  }
  const text = decodeText(slice, encoding).trim();
  if (!text || text.startsWith("*")) return "";
  if (type === "D" && /^\d{8}$/.test(text)) return `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6, 8)}`;
  if ((type === "N" || type === "F") && decimal > 0 && /^-?\d+$/.test(text)) {
    const negative = text.startsWith("-");
    const digits = negative ? text.slice(1) : text;
    const whole = digits.slice(0, -decimal) || "0";
    return `${negative ? "-" : ""}${whole}.${digits.slice(-decimal)}`;
  }
  return text;
}

function textEncoding(bytes: Uint8Array | undefined, cpg: string) {
  const hinted = cpg.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  if (hinted.includes("utf8")) return "utf-8";
  if (hinted.includes("1251") || hinted.includes("cyrillic")) return "windows-1251";
  if (hinted.includes("936") || hinted.includes("gbk") || hinted.includes("gb2312")) return "gbk";
  if (hinted) return "windows-1252";
  const driver = bytes && bytes.byteLength > 29 ? bytes[29] : 0;
  if (driver === 0xc9) return "windows-1251";
  if (driver === 0x4d) return "gbk";
  if (driver === 0 && bytes && looksUtf8(bytes.subarray(0, Math.min(bytes.byteLength, 4096)))) return "utf-8";
  return "windows-1252";
}

function looksUtf8(bytes: Uint8Array) {
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return true;
  } catch {
    return false;
  }
}

function decodeText(bytes: Uint8Array, encoding: string) {
  try {
    return new TextDecoder(encoding).decode(bytes).replace(/\u0000/g, "");
  } catch {
    return new TextDecoder("windows-1252").decode(bytes).replace(/\u0000/g, "");
  }
}

function attributesFrom(row: TableRow) {
  const pairs = Object.entries(row)
    .filter(([, value]) => value !== "")
    .map(([label, value]) => ({ label, value: value.slice(0, 160) }));
  const chosen: KmlAttribute[] = [];
  const used = new Set<string>();
  for (const key of PREFERRED_FIELDS) {
    const found = pairs.find((pair) => pair.label.toLowerCase() === key);
    if (!found || used.has(found.label)) continue;
    chosen.push(found);
    used.add(found.label);
  }
  for (const pair of pairs) {
    if (chosen.length >= 8) break;
    if (used.has(pair.label)) continue;
    chosen.push(pair);
    used.add(pair.label);
  }
  const name = pairs.find((pair) => NAME_FIELDS.includes(pair.label.toLowerCase()))?.value.slice(0, 80) || "";
  return { name, attributes: chosen.slice(0, 8) };
}

type MapHeader = {
  version: number;
  blockSize: number;
  headerBytes: number;
  quadrant: number;
  xScale: number;
  yScale: number;
  xDispl: number;
  yDispl: number;
  projId: number;
  unitsId: number;
  params: number[];
  sizes: Uint8Array;
};

function readTab(tab: Uint8Array | undefined, map: Uint8Array | undefined, table: Uint8Array | undefined): Draft[] {
  if (!map) throw new Error("This TAB file needs its .map file. Select the .tab, .map, .dat, and .id together, or put them in one ZIP.");
  const header = readMapHeader(map);
  const encoding = tabCharset(tab);
  const rows = table ? readDbf(table, encoding).rows : [];
  const objects = readMapObjects(map, header);
  if (!objects.length) throw new Error("This file has no lines, points, or areas to draw.");
  return objects.map((object) => {
    const described = attributesFrom(rows[object.id - 1] || {});
    return {
      kind: object.kind,
      positions: object.positions,
      holes: object.holes,
      color: object.color,
      name: described.name,
      attributes: described.attributes,
    };
  });
}

function tabCharset(tab: Uint8Array | undefined) {
  if (!tab) return "windows-1252";
  const text = new TextDecoder("latin1").decode(tab);
  const named = /(?:!charset|Charset)\s+"?([A-Za-z0-9_]+)"?/i.exec(text)?.[1] || "";
  const key = named.toLowerCase();
  if (key.includes("utf")) return "utf-8";
  if (key.includes("cyrillic")) return "windows-1251";
  if (key.includes("simpchinese") || key.includes("gb")) return "gbk";
  if (!named || key.includes("neutral") || key.includes("latin") || key.includes("ansi")) {
    return looksUtf8(tab.subarray(0, Math.min(tab.byteLength, 2048))) ? "utf-8" : "windows-1252";
  }
  return "windows-1252";
}

function readMapHeader(bytes: Uint8Array): MapHeader {
  if (bytes.byteLength < 0x190) throw new Error("This MAP file could not be read.");
  const view = viewOf(bytes);
  if (view.getInt32(0x100, true) !== 42424242) throw new Error("This MAP file could not be read.");
  const version = view.getInt16(0x104, true);
  const blockSize = view.getInt16(0x106, true);
  if (blockSize < 256 || blockSize > 8192) throw new Error("This MAP file could not be read.");
  const quadrant = bytes[0x161];
  let cursor = 0x168;
  cursor += 2;
  if (version >= 500) cursor += 2;
  else cursor += 2;
  cursor += 1;
  const projId = bytes[cursor] || 0;
  cursor += 1;
  cursor += 1;
  const unitsId = bytes[cursor];
  cursor += 1;
  const xScale = view.getFloat64(cursor, true);
  const yScale = view.getFloat64(cursor + 8, true);
  const xDispl = view.getFloat64(cursor + 16, true);
  const yDispl = view.getFloat64(cursor + 24, true);
  cursor += 32;
  const params: number[] = [];
  for (let index = 0; index < 6; index += 1) {
    params.push(view.getFloat64(cursor, true));
    cursor += 8;
  }
  const precision = bytes[0x160] || 3;
  const header: MapHeader = {
    version,
    blockSize,
    headerBytes: version >= 500 ? Math.max(blockSize, 1024) : blockSize,
    quadrant,
    xScale: version <= 100 ? 10 ** precision : xScale || 1,
    yScale: version <= 100 ? 10 ** precision : yScale || 1,
    xDispl: version <= 100 ? 0 : xDispl || 0,
    yDispl: version <= 100 ? 0 : yDispl || 0,
    projId,
    unitsId,
    params,
    sizes: bytes.subarray(0, 256),
  };
  return header;
}

type MapObject = { id: number; kind: KmlFeature["kind"]; positions: Xy[]; holes: Xy[][]; color?: string };

function readMapObjects(bytes: Uint8Array, header: MapHeader): MapObject[] {
  const view = viewOf(bytes);
  const objects: MapObject[] = [];
  for (let offset = header.headerBytes; offset + 20 < bytes.byteLength; offset += header.blockSize) {
    if (view.getInt16(offset, true) !== 2) continue;
    const used = view.getInt16(offset + 2, true);
    if (used < 5 || used > header.blockSize - 20) continue;
    const centerX = view.getInt32(offset + 4, true);
    const centerY = view.getInt32(offset + 8, true);
    let cursor = offset + 20;
    const end = offset + 20 + used;
    while (cursor + 5 < end && objects.length < MAX_FEATURES) {
      const type = bytes[cursor];
      const size = header.sizes[type] & 0x7f;
      if (!size || cursor + size > end) break;
      const id = view.getUint32(cursor + 1, true);
      if ((id & 0xc0000000) === 0) {
        objects.push(...readMapObject(bytes, view, cursor, type, id, header, centerX, centerY));
      }
      cursor += size;
    }
  }
  return objects;
}

function readMapObject(
  bytes: Uint8Array,
  view: DataView,
  at: number,
  type: number,
  id: number,
  header: MapHeader,
  centerX: number,
  centerY: number
): MapObject[] {
  const compressed = type % 3 === 1;
  let cursor = at + 5;
  const readCoord = () => {
    const rawX = compressed ? view.getInt16(cursor, true) : view.getInt32(cursor, true);
    const rawY = compressed ? view.getInt16(cursor + 2, true) : view.getInt32(cursor + 4, true);
    cursor += compressed ? 4 : 8;
    const x = compressed ? saturate(rawX + centerX) : rawX;
    const y = compressed ? saturate(rawY + centerY) : rawY;
    return toXy(header, x, y);
  };
  const pointTypes = new Set([0x01, 0x02, 0x28, 0x29, 0x2b, 0x2c]);
  const lineTypes = new Set([0x04, 0x05]);
  const plineTypes = new Set([0x07, 0x08, 0x0d, 0x0e, 0x25, 0x26, 0x2e, 0x2f, 0x31, 0x32, 0x3d, 0x3e, 0x40, 0x41]);
  const rectTypes = new Set([0x13, 0x14, 0x16, 0x17, 0x19, 0x1a]);
  const textTypes = new Set([0x10, 0x11]);
  const multiTypes = new Set([0x34, 0x35, 0x43, 0x44]);
  if (pointTypes.has(type)) {
    let color: string | undefined;
    if (type === 0x28 || type === 0x29) {
      cursor += 4;
      const red = bytes[cursor];
      const green = bytes[cursor + 1];
      const blue = bytes[cursor + 2];
      cursor += 8;
      color = rgb(red, green, blue);
      const point = readCoord();
      return [{ id, kind: "point", positions: [point], holes: [], color }];
    }
    if (type === 0x2b || type === 0x2c) cursor += 2;
    const point = readCoord();
    return [{ id, kind: "point", positions: [point], holes: [] }];
  }
  if (lineTypes.has(type)) {
    const first = readCoord();
    const second = readCoord();
    return [{ id, kind: "line", positions: [first, second], holes: [] }];
  }
  if (rectTypes.has(type)) {
    if (type === 0x16 || type === 0x17) cursor += compressed ? 4 : 8;
    const a = readCoord();
    const b = readCoord();
    const minX = Math.min(a[0], b[0]);
    const maxX = Math.max(a[0], b[0]);
    const minY = Math.min(a[1], b[1]);
    const maxY = Math.max(a[1], b[1]);
    const ring =
      type === 0x19 || type === 0x1a
        ? ellipseRing(minX, minY, maxX, maxY)
        : [
            [minX, minY],
            [maxX, minY],
            [maxX, maxY],
            [minX, maxY],
            [minX, minY],
          ];
    return [{ id, kind: "polygon", positions: ring as Xy[], holes: [] }];
  }
  if (textTypes.has(type)) {
    cursor += 4 + 2 + 2 + 2 + 2 + 3 + 3;
    readCoord();
    cursor += compressed ? 2 : 4;
    cursor += 1;
    const a = readCoord();
    const b = readCoord();
    return [{ id, kind: "point", positions: [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]], holes: [] }];
  }
  if (plineTypes.has(type) || multiTypes.has(type)) {
    return readCoordObject(bytes, view, cursor, type, id, header, compressed);
  }
  return [];
}

function readCoordObject(
  bytes: Uint8Array,
  view: DataView,
  cursor: number,
  type: number,
  id: number,
  header: MapHeader,
  compressed: boolean
): MapObject[] {
  const multi = type === 0x34 || type === 0x35 || type === 0x43 || type === 0x44;
  const coordPtr = view.getInt32(cursor, true);
  cursor += 4;
  if (multi) {
    const count = view.getInt32(cursor, true);
    cursor += 4 + 15;
    if (type === 0x43 || type === 0x44) cursor += 33;
    cursor += 2;
    let originX = 0;
    let originY = 0;
    if (compressed) {
      cursor += 4;
      originX = view.getInt32(cursor, true);
      originY = view.getInt32(cursor + 4, true);
    }
    if (count < 1 || count > 2_000_000 || coordPtr <= 0) return [];
    const stream = openCoord(bytes, view, coordPtr, header.blockSize);
    const points = readCoordPairs(bytes, stream, count, compressed, originX, originY, header);
    return [{ id, kind: "point", positions: points, holes: [] }];
  }
  let coordSize = view.getUint32(cursor, true) & 0x7fffffff;
  cursor += 4;
  const version = type < 0x2e ? 300 : type < 0x34 ? 450 : type < 0x3a ? 650 : 800;
  const simple = type === 0x07 || type === 0x08;
  let sections = 1;
  if (!simple) {
    if (version >= 800) {
      sections = view.getInt32(cursor, true);
      cursor += 4 + 33;
    } else {
      sections = view.getInt16(cursor, true);
      cursor += 2;
    }
  }
  let originX = 0;
  let originY = 0;
  if (compressed) {
    cursor += 4;
    originX = view.getInt32(cursor, true);
    originY = view.getInt32(cursor + 4, true);
    cursor += 8 + 8;
  } else {
    cursor += 8 + 16;
  }
  if (coordPtr <= 0 || sections < 1 || sections > 100_000) return [];
  const stream = openCoord(bytes, view, coordPtr, header.blockSize);
  if (simple) {
    const count = Math.floor(coordSize / (compressed ? 4 : 8));
    if (count < 2) return [];
    const line = readCoordPairs(bytes, stream, count, compressed, originX, originY, header);
    return [{ id, kind: "line", positions: line, holes: [] }];
  }
  const sectionSize = version >= 450 ? 28 : 24;
  const headerBytes = sectionSize * sections;
  const info: { count: number; holes: number; vertex: number }[] = [];
  let total = 0;
  for (let index = 0; index < sections; index += 1) {
    const count = version >= 450 ? readStreamInt(bytes, stream, 4) : readStreamInt(bytes, stream, 2);
    const holes = version >= 800 ? readStreamInt(bytes, stream, 4) : readStreamInt(bytes, stream, 2);
    skipStreamCoords(bytes, stream, 2, compressed);
    const dataOffset = readStreamInt(bytes, stream, 4);
    const vertex = Math.floor((dataOffset - headerBytes) / 8);
    if (count < 0 || vertex < 0) return [];
    total += count;
    info.push({ count, holes, vertex });
  }
  if (total < 1 || total > 2_000_000) return [];
  const all = readCoordPairs(bytes, stream, total, compressed, originX, originY, header);
  const region = type === 0x0d || type === 0x0e || type === 0x2e || type === 0x2f || type === 0x3d || type === 0x3e;
  if (!region) {
    return info.flatMap((section) => {
      const part = all.slice(section.vertex, section.vertex + section.count);
      return part.length >= 2 ? [{ id, kind: "line" as const, positions: part, holes: [] }] : [];
    });
  }
  return regionPolygons(info, all).map((polygon) => ({
    id,
    kind: "polygon" as const,
    positions: polygon.outer,
    holes: polygon.holes,
  }));
}

function regionPolygons(info: { count: number; holes: number; vertex: number }[], all: Xy[]) {
  const polygons: { outer: Xy[]; holes: Xy[][] }[] = [];
  let holesLeft = 0;
  let current: { outer: Xy[]; holes: Xy[][] } | null = null;
  for (const section of info) {
    const ring = all.slice(section.vertex, section.vertex + section.count);
    if (ring.length < 3) continue;
    if (holesLeft < 1) {
      current = { outer: ring, holes: [] };
      polygons.push(current);
      holesLeft = section.holes;
    } else if (current) {
      current.holes.push(ring);
      holesLeft -= 1;
    }
  }
  return polygons;
}

type CoordStream = { pos: number; end: number; next: number; blockSize: number };

function openCoord(bytes: Uint8Array, view: DataView, abs: number, blockSize: number): CoordStream {
  if (abs < 8 || abs >= bytes.byteLength) throw new Error("This TAB file has a coordinate block that could not be read.");
  const start = abs - (abs % blockSize);
  const type = view.getInt16(start, true);
  const used = view.getInt16(start + 2, true);
  const next = view.getInt32(start + 4, true);
  if (type !== 3 || used < 0 || start + 8 + used > start + blockSize) {
    throw new Error("This TAB file has a coordinate block that could not be read.");
  }
  return { pos: abs, end: start + 8 + used, next, blockSize };
}

function pullBytes(bytes: Uint8Array, stream: CoordStream, size: number) {
  const out = new Uint8Array(size);
  let filled = 0;
  while (filled < size) {
    if (stream.pos >= stream.end) {
      if (stream.next <= 0) throw new Error("This TAB file ended before all coordinates were read.");
      const start = stream.next - (stream.next % stream.blockSize);
      const view = viewOf(bytes);
      const type = view.getInt16(start, true);
      const used = view.getInt16(start + 2, true);
      const next = view.getInt32(start + 4, true);
      if (type !== 3 || used < 0) throw new Error("This TAB file has a coordinate block that could not be read.");
      stream.pos = start + 8;
      stream.end = start + 8 + used;
      stream.next = next;
      continue;
    }
    const take = Math.min(size - filled, stream.end - stream.pos);
    out.set(bytes.subarray(stream.pos, stream.pos + take), filled);
    stream.pos += take;
    filled += take;
  }
  return out;
}

function readStreamInt(bytes: Uint8Array, stream: CoordStream, size: number) {
  const slice = pullBytes(bytes, stream, size);
  const view = new DataView(slice.buffer, slice.byteOffset, slice.byteLength);
  return size === 2 ? view.getInt16(0, true) : view.getInt32(0, true);
}

function skipStreamCoords(bytes: Uint8Array, stream: CoordStream, count: number, compressed: boolean) {
  pullBytes(bytes, stream, count * (compressed ? 4 : 8));
}

function readCoordPairs(
  bytes: Uint8Array,
  stream: CoordStream,
  count: number,
  compressed: boolean,
  originX: number,
  originY: number,
  header: MapHeader
) {
  const width = compressed ? 4 : 8;
  const raw = pullBytes(bytes, stream, count * width);
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const points: Xy[] = [];
  for (let index = 0; index < count; index += 1) {
    const at = index * width;
    const rawX = compressed ? view.getInt16(at, true) : view.getInt32(at, true);
    const rawY = compressed ? view.getInt16(at + 2, true) : view.getInt32(at + 4, true);
    const x = compressed ? saturate(rawX + originX) : rawX;
    const y = compressed ? saturate(rawY + originY) : rawY;
    points.push(toXy(header, x, y));
  }
  return points;
}

function toXy(header: MapHeader, x: number, y: number): Xy {
  const quadrant = header.quadrant;
  const east = quadrant === 2 || quadrant === 3 || quadrant === 0 ? -(x + header.xDispl) / header.xScale : (x - header.xDispl) / header.xScale;
  const north = quadrant === 3 || quadrant === 4 || quadrant === 0 ? -(y + header.yDispl) / header.yScale : (y - header.yDispl) / header.yScale;
  return [east, north];
}

function saturate(value: number) {
  if (value < -1_000_000_000) return -1_000_000_000;
  if (value > 1_000_000_000) return 1_000_000_000;
  return value;
}

function rgb(red: number, green: number, blue: number) {
  const hex = (value: number) => Math.max(0, Math.min(255, value)).toString(16).padStart(2, "0");
  return `#${hex(red)}${hex(green)}${hex(blue)}`;
}

function ellipseRing(minX: number, minY: number, maxX: number, maxY: number): Xy[] {
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const rx = Math.abs(maxX - minX) / 2;
  const ry = Math.abs(maxY - minY) / 2;
  const ring: Xy[] = [];
  for (let index = 0; index < 24; index += 1) {
    const angle = (index / 24) * Math.PI * 2;
    ring.push([cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)]);
  }
  ring.push(ring[0]);
  return ring;
}

function viewOf(bytes: Uint8Array) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}
