/** Reads KMZ, KML, ZIP, RAR, TAB, SHP, and DBF. KML colors are aabbggrr, so they are swapped into normal hex before drawing. */

import { isGisFileName, parseVectorEntries } from "./vectorFiles";

export type KmlAttribute = { label: string; value: string };

export type KmlFeature = {
  id: string;
  name: string;
  kind: "line" | "point" | "polygon";
  positions: [number, number][];
  holes: [number, number][][];
  color: string;
  opacity: number;
  weight: number;
  fillColor: string;
  fillOpacity: number;
  radius: number;
  attributes: KmlAttribute[];
  iconHref?: string;
  iconScale?: number;
};

export type KmlIconAsset = { url: string; width: number; height: number };

export type KmlColorCount = { color: string; count: number };

export type ParsedKml = {
  features: KmlFeature[];
  colors: KmlColorCount[];
  featureCount: number;
  bounds: [[number, number], [number, number]] | null;
  icons: Record<string, KmlIconAsset>;
};

type StylePaint = {
  line?: { color: string; opacity: number; width: number };
  poly?: { color: string; opacity: number };
  icon?: { color: string; opacity: number; scale: number; href?: string };
};

const MAX_UNCOMPRESSED = 40 * 1024 * 1024;
const PREFERRED_FIELDS = ["ring_code1", "blk_name", "dt_name", "st_name", "consmethod", "start_stru", "end_stru", "phase"];

export function kmlColor(raw: string | null | undefined): { hex: string; opacity: number } | null {
  if (!raw) return null;
  const hex = raw.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]+$/.test(hex)) return null;
  const body = hex.length >= 8 ? hex.slice(0, 8) : hex.padStart(8, "f");
  const opacity = parseInt(body.slice(0, 2), 16) / 255;
  const bb = body.slice(2, 4);
  const gg = body.slice(4, 6);
  const rr = body.slice(6, 8);
  if (Number.isNaN(opacity)) return null;
  return { hex: `#${rr}${gg}${bb}`.toLowerCase(), opacity };
}

function tag(el: Element): string {
  const name = el.localName || el.tagName || "";
  const split = name.indexOf(":");
  return split >= 0 ? name.slice(split + 1) : name;
}

function allTagged(root: Document | Element, name: string): Element[] {
  if (typeof root.getElementsByTagNameNS === "function") {
    return Array.from(root.getElementsByTagNameNS("*", name));
  }
  const out: Element[] = [];
  const all = root.getElementsByTagName("*");
  for (let i = 0; i < all.length; i++) {
    if (tag(all[i]) === name) out.push(all[i]);
  }
  return out;
}

function children(el: Element, name: string): Element[] {
  const out: Element[] = [];
  for (let i = 0; i < el.children.length; i++) {
    if (tag(el.children[i]) === name) out.push(el.children[i]);
  }
  return out;
}

function child(el: Element, name: string): Element | null {
  return children(el, name)[0] ?? null;
}

function text(el: Element | null): string {
  return el?.textContent?.trim() ?? "";
}

function clampWidth(value: number, fallback: number): number {
  if (!Number.isFinite(value) || value <= 0) return fallback;
  return Math.min(12, Math.max(1, value));
}

function readStyle(el: Element): StylePaint {
  const paint: StylePaint = {};
  const lineEl = child(el, "LineStyle");
  if (lineEl) {
    const color = kmlColor(text(child(lineEl, "color")));
    paint.line = {
      color: color?.hex ?? "#d97706",
      opacity: color?.opacity ?? 1,
      width: clampWidth(Number(text(child(lineEl, "width"))), 3),
    };
  }
  const polyEl = child(el, "PolyStyle");
  if (polyEl) {
    const color = kmlColor(text(child(polyEl, "color")));
    paint.poly = { color: color?.hex ?? "#d97706", opacity: color?.opacity ?? 0 };
  }
  const iconEl = child(el, "IconStyle");
  if (iconEl) {
    const color = kmlColor(text(child(iconEl, "color")));
    const scaleText = text(child(iconEl, "scale"));
    const scaleNum = Number(scaleText);
    const href = text(child(child(iconEl, "Icon") || iconEl, "href"));
    paint.icon = {
      color: color?.hex ?? "",
      opacity: color?.opacity ?? (href ? 1 : 0),
      scale: scaleText === "" ? 1 : Number.isFinite(scaleNum) ? scaleNum : 1,
      href: href || undefined,
    };
  }
  return paint;
}

function styleKey(url: string): string {
  const trimmed = url.trim();
  const hash = trimmed.lastIndexOf("#");
  return (hash >= 0 ? trimmed.slice(hash + 1) : trimmed).trim();
}

function parseCoordText(raw: string): [number, number][] {
  const out: [number, number][] = [];
  const re = /(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:\s*,\s*-?\d+(?:\.\d+)?)?/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(raw))) {
    const lng = Number(match[1]);
    const lat = Number(match[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) out.push([lat, lng]);
  }
  return out;
}

function readPositions(el: Element): [number, number][] {
  const block = child(el, "coordinates");
  if (block?.textContent) return parseCoordText(block.textContent);
  const out: [number, number][] = [];
  for (const coord of children(el, "coord")) {
    const parts = (coord.textContent || "").trim().split(/[\s,]+/);
    const lng = Number(parts[0]);
    const lat = Number(parts[1]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) out.push([lat, lng]);
  }
  return out;
}

function stripHtml(value: string): string {
  return value
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function readAttributes(pm: Element): KmlAttribute[] {
  const pairs: KmlAttribute[] = [];
  const description = text(child(pm, "description"));
  if (description) {
    const re = /<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>/gi;
    let match: RegExpExecArray | null;
    while ((match = re.exec(description))) {
      const label = stripHtml(match[1]);
      const value = stripHtml(match[2]);
      if (!label || !value || label.length > 48 || value.length > 160) continue;
      pairs.push({ label, value });
    }
  }
  const extended = child(pm, "ExtendedData");
  if (extended) {
    for (const data of allTagged(extended, "Data")) {
      const label = data.getAttribute("name")?.trim() || "";
      const value = text(child(data, "value"));
      if (label && value) pairs.push({ label, value });
    }
    for (const data of allTagged(extended, "SimpleData")) {
      const label = data.getAttribute("name")?.trim() || "";
      const value = text(data);
      if (label && value) pairs.push({ label, value });
    }
  }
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
  return chosen.slice(0, 8);
}

function paintFor(kind: KmlFeature["kind"], style: StylePaint) {
  const fallback = "#d97706";
  if (kind === "point") {
    const href = style.icon?.href || "";
    const src = style.icon?.color ? style.icon : style.line;
    const color = src?.color || "#1f2937";
    const opacity = href ? 1 : src?.opacity ?? 1;
    const scale = style.icon?.scale && style.icon.scale > 0 ? style.icon.scale : 1;
    return {
      color,
      opacity,
      weight: href ? 1 : 2,
      fillColor: color,
      fillOpacity: href ? 1 : opacity,
      radius: Math.max(5, Math.min(14, scale * 7)),
    };
  }
  if (kind === "polygon") {
    const stroke = style.line?.color ?? style.poly?.color ?? fallback;
    return {
      color: stroke,
      opacity: style.line?.opacity ?? 1,
      weight: style.line?.width ?? 2,
      fillColor: style.poly?.color ?? stroke,
      fillOpacity: style.poly?.opacity ?? 0.2,
      radius: 0,
    };
  }
  const color = style.line?.color ?? style.poly?.color ?? style.icon?.color ?? fallback;
  return {
    color,
    opacity: style.line?.opacity ?? 1,
    weight: style.line?.width ?? 3,
    fillColor: color,
    fillOpacity: 0,
    radius: 0,
  };
}

function geometries(pm: Element): Element[] {
  const found: Element[] = [];
  const walk = (el: Element) => {
    for (const node of Array.from(el.children)) {
      const name = tag(node);
      if (name === "Point" || name === "LineString" || name === "Polygon" || name === "LinearRing" || name === "Track") {
        found.push(node);
      } else if (name === "MultiGeometry" || name === "MultiTrack") {
        walk(node);
      }
    }
  };
  walk(pm);
  return found;
}

export function parseKml(xml: string): ParsedKml {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  if (!doc.documentElement || tag(doc.documentElement) === "parsererror") {
    throw new Error("This KML could not be read.");
  }

  const styles = new Map<string, StylePaint>();
  for (const el of allTagged(doc, "Style")) {
    const id = el.getAttribute("id");
    if (id) styles.set(id, readStyle(el));
  }
  const maps = new Map<string, string>();
  for (const el of allTagged(doc, "StyleMap")) {
    const id = el.getAttribute("id");
    if (!id) continue;
    let normal = "";
    let fallback = "";
    for (const pair of children(el, "Pair")) {
      const key = text(child(pair, "key"));
      const url = text(child(pair, "styleUrl"));
      if (!url) continue;
      if (!fallback) fallback = url;
      if (key === "normal") normal = url;
    }
    const chosen = normal || fallback;
    if (chosen) maps.set(id, styleKey(chosen));
  }

  const resolve = (id: string, depth = 0): StylePaint => {
    if (!id || depth > 6) return {};
    if (styles.has(id)) return styles.get(id) || {};
    const next = maps.get(id);
    return next ? resolve(next, depth + 1) : {};
  };

  const features: KmlFeature[] = [];
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  const include = (points: [number, number][]) => {
    for (const [lat, lng] of points) {
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    }
  };

  allTagged(doc, "Placemark").forEach((pm, index) => {
    const referenced = resolve(styleKey(text(child(pm, "styleUrl"))));
    const inlineEl = child(pm, "Style");
    const inline = inlineEl ? readStyle(inlineEl) : null;
    const style: StylePaint = inline
      ? {
          line: inline.line ?? referenced.line,
          poly: inline.poly ?? referenced.poly,
          icon: inline.icon ?? referenced.icon,
        }
      : referenced;
    const attributes = readAttributes(pm);
    const name = text(child(pm, "name"));

    for (const geom of geometries(pm)) {
      const nameOfGeom = tag(geom);
      if (nameOfGeom === "Polygon") {
        const outerHost = child(geom, "outerBoundaryIs");
        const ring = outerHost ? child(outerHost, "LinearRing") : child(geom, "LinearRing");
        const outer = ring ? readPositions(ring) : [];
        if (outer.length < 3) continue;
        const holes = children(geom, "innerBoundaryIs")
          .map((inner) => readPositions(child(inner, "LinearRing") || inner))
          .filter((ring) => ring.length >= 3);
        const paint = paintFor("polygon", style);
        include(outer);
        holes.forEach(include);
        features.push({ id: `shape-${index}-${features.length}`, name, kind: "polygon", positions: outer, holes, attributes, ...paint });
        continue;
      }

      const positions = readPositions(geom);
      const kind: KmlFeature["kind"] = nameOfGeom === "Point" ? "point" : "line";
      if (kind === "point" ? positions.length < 1 : positions.length < 2) continue;
      if (kind === "point" && style.icon && style.icon.scale <= 0) continue;
      const paint = paintFor(kind, style);
      const iconHref = style.icon?.href ? style.icon.href.split(/[/\\]/).pop() || style.icon.href : "";
      if (paint.opacity <= 0 && kind === "line") continue;
      if (paint.opacity <= 0 && kind === "point" && !iconHref) continue;
      include(kind === "point" ? positions.slice(0, 1) : positions);
      features.push({
        id: `shape-${index}-${features.length}`,
        name,
        kind,
        positions: kind === "point" ? positions.slice(0, 1) : positions,
        holes: [],
        attributes,
        ...paint,
        ...(iconHref ? { iconHref, iconScale: style.icon?.scale && style.icon.scale > 0 ? style.icon.scale : 1 } : {}),
      });
    }
  });

  const counts = new Map<string, number>();
  for (const feature of features) {
    if (feature.iconHref) continue;
    counts.set(feature.color, (counts.get(feature.color) || 0) + 1);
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

function asArrayBuffer(data: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(data.byteLength);
  new Uint8Array(copy).set(data);
  return copy;
}

async function inflateRaw(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("This browser cannot unzip KMZ files.");
  }
  const stream = new Blob([asArrayBuffer(compressed)]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  if (bytes.byteLength > MAX_UNCOMPRESSED) throw new Error("This file is too large to show on the map.");
  return bytes;
}

type RawEntry = { name: string; method: number; compressed: Uint8Array };

function zipEntries(data: Uint8Array): RawEntry[] {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const entries: RawEntry[] = [];
  let offset = 0;
  while (offset + 30 <= data.byteLength) {
    if (view.getUint32(offset, true) !== 0x04034b50) break;
    const flags = view.getUint16(offset + 6, true);
    const method = view.getUint16(offset + 8, true);
    const compSize = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const name = new TextDecoder("utf-8").decode(data.subarray(nameStart, nameStart + nameLen));
    const dataStart = nameStart + nameLen + extraLen;
    if ((flags & 0x8) && compSize === 0) {
      throw new Error("This archive uses a zip layout that cannot be read. Save it again as a KMZ.");
    }
    const dataEnd = dataStart + compSize;
    if (dataEnd > data.byteLength) throw new Error("This archive is incomplete.");
    if (!name.endsWith("/")) entries.push({ name, method, compressed: data.subarray(dataStart, dataEnd) });
    offset = dataEnd;
  }
  return entries;
}

async function unpack(entry: RawEntry): Promise<Uint8Array> {
  if (entry.method === 0) {
    if (entry.compressed.byteLength > MAX_UNCOMPRESSED) throw new Error("This file is too large to show on the map.");
    return entry.compressed.slice();
  }
  if (entry.method === 8) return inflateRaw(entry.compressed);
  throw new Error("This archive uses an unsupported compression.");
}

function decodeXml(bytes: Uint8Array): string {
  const text = new TextDecoder("utf-8").decode(bytes).replace(/^\uFEFF/, "");
  if (!/<kml[\s>]/i.test(text) && !/<Document[\s>]/i.test(text) && !/<Placemark[\s>]/i.test(text)) {
    throw new Error("This file does not contain KML.");
  }
  return text;
}

function isRar(data: Uint8Array) {
  return data.length > 6 && data[0] === 0x52 && data[1] === 0x61 && data[2] === 0x72 && data[3] === 0x21;
}

let wasmPromise: Promise<ArrayBuffer> | null = null;

function unrarWasm() {
  if (!wasmPromise) {
    wasmPromise = fetch("/unrar.wasm")
      .then((response) => {
        if (!response.ok) throw new Error("Could not read that RAR file.");
        return response.arrayBuffer();
      })
      .catch((error) => {
        wasmPromise = null;
        throw error;
      });
  }
  return wasmPromise;
}

async function rarEntries(data: Uint8Array): Promise<{ name: string; bytes: Uint8Array }[]> {
  const { createExtractorFromData } = await import("node-unrar-js");
  const extractor = await createExtractorFromData({ wasmBinary: await unrarWasm(), data: asArrayBuffer(data) });
  const extracted = extractor.extract();
  const files: { name: string; bytes: Uint8Array }[] = [];
  for (const file of extracted.files) {
    const header = file.fileHeader;
    if (header.flags.directory || !file.extraction) continue;
    if (file.extraction.byteLength > MAX_UNCOMPRESSED) throw new Error("This file is too large to show on the map.");
    files.push({ name: header.name.replace(/\\/g, "/"), bytes: file.extraction });
  }
  return files;
}

const IMAGE_FILE = /\.(png|jpe?g|gif|webp|bmp)$/i;

function imageSize(bytes: Uint8Array): { width: number; height: number } {
  if (bytes.length >= 24 && bytes[0] === 0x89 && bytes[1] === 0x50) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return { width: view.getUint32(16), height: view.getUint32(20) };
  }
  if (bytes.length >= 10 && bytes[0] === 0x47 && bytes[1] === 0x49) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return { width: view.getUint16(6, true), height: view.getUint16(8, true) };
  }
  return { width: 32, height: 32 };
}

function dataUrl(name: string, bytes: Uint8Array): string {
  const ext = (name.split(".").pop() || "").toLowerCase();
  const mime =
    ext === "png" ? "image/png" : ext === "gif" ? "image/gif" : ext === "webp" ? "image/webp" : ext === "bmp" ? "image/bmp" : "image/jpeg";
  const chunk = 0x8000;
  let binary = "";
  for (let index = 0; index < bytes.length; index += chunk) {
    const slice = bytes.subarray(index, Math.min(index + chunk, bytes.length));
    let part = "";
    for (let cursor = 0; cursor < slice.length; cursor++) part += String.fromCharCode(slice[cursor]);
    binary += part;
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

async function unpackedZip(data: Uint8Array): Promise<{ name: string; bytes: Uint8Array }[]> {
  const files: { name: string; bytes: Uint8Array }[] = [];
  for (const entry of zipEntries(data)) {
    const wanted = /\.kml$/i.test(entry.name) || IMAGE_FILE.test(entry.name) || /\.(kmz|zip|rar)$/i.test(entry.name);
    if (!wanted) continue;
    try {
      files.push({ name: entry.name, bytes: await unpack(entry) });
    } catch (error) {
      if (/\.kml$/i.test(entry.name) || /\.(kmz|zip|rar)$/i.test(entry.name)) throw error;
    }
  }
  return files;
}

function rememberIcons(entries: { name: string; bytes: Uint8Array }[], icons: Map<string, KmlIconAsset>) {
  for (const entry of entries) {
    if (!IMAGE_FILE.test(entry.name) || entry.bytes.byteLength > 100_000) continue;
    const size = imageSize(entry.bytes);
    if (!size.width || !size.height || size.width > 128 || size.height > 128) continue;
    const base = entry.name.split("/").pop() || entry.name;
    icons.set(base.toLowerCase(), { url: dataUrl(base, entry.bytes), width: size.width, height: size.height });
  }
}

async function readPackage(
  data: Uint8Array,
  fileName: string,
  depth = 0
): Promise<{ xml: string; icons: Map<string, KmlIconAsset> }> {
  if (depth > 3) throw new Error("This archive is nested too deeply.");
  const lower = fileName.toLowerCase();
  const zip = data.length > 4 && data[0] === 0x50 && data[1] === 0x4b;
  const rar = isRar(data) || lower.endsWith(".rar");
  if (!zip && !rar && (lower.endsWith(".kml") || data[0] === 0x3c || data[0] === 0xef)) {
    return { xml: decodeXml(data), icons: new Map() };
  }
  if (!zip && !rar) throw new Error("Use a KMZ, KML, ZIP, or RAR file.");

  const entries = rar && isRar(data) ? await rarEntries(data) : await unpackedZip(data);
  const icons = new Map<string, KmlIconAsset>();
  rememberIcons(entries, icons);

  const doc = entries.find((entry) => /(^|\/)doc\.kml$/i.test(entry.name));
  const kml = doc || entries.find((entry) => /\.kml$/i.test(entry.name));
  if (kml) return { xml: decodeXml(kml.bytes), icons };

  const nested = entries.find((entry) => /\.(kmz|zip|rar)$/i.test(entry.name));
  const inner = nested || entries[0];
  if (!inner) throw new Error("No KML was found in this file.");
  const unpacked = await readPackage(inner.bytes, inner.name, depth + 1);
  unpacked.icons.forEach((asset, name) => icons.set(name, asset));
  return { xml: unpacked.xml, icons };
}

const VECTOR_FILE = /\.(shp|shx|dbf|prj|cpg|tab|map|dat|id)$/i;

async function vectorPayload(data: Uint8Array, fileName: string, depth = 0): Promise<{ name: string; bytes: Uint8Array }[] | null> {
  if (depth > 2) return null;
  const zip = data.length > 3 && data[0] === 0x50 && data[1] === 0x4b;
  const rar = isRar(data);
  if (!zip && !rar) return null;
  if (rar) {
    const files = await rarEntries(data);
    const direct = files.filter((entry) => VECTOR_FILE.test(entry.name));
    if (direct.length) return direct;
    const nested = files.find((entry) => /\.(zip|rar)$/i.test(entry.name));
    return nested ? vectorPayload(nested.bytes, nested.name, depth + 1) : null;
  }
  const raw = zipEntries(data);
  const wanted = raw.filter((entry) => VECTOR_FILE.test(entry.name));
  if (wanted.length) {
    const files: { name: string; bytes: Uint8Array }[] = [];
    for (const entry of wanted) files.push({ name: entry.name, bytes: await unpack(entry) });
    return files;
  }
  const nested = raw.find((entry) => /\.(zip|rar)$/i.test(entry.name));
  if (!nested) return null;
  return vectorPayload(await unpack(nested), nested.name, depth + 1);
}

export async function parseMapFile(file: File, extras: File[] = []): Promise<ParsedKml> {
  if (extras.length > 0 || isGisFileName(file.name)) {
    const entries = await Promise.all(
      [file, ...extras].map(async (item) => ({ name: item.name, bytes: new Uint8Array(await item.arrayBuffer()) }))
    );
    return parseVectorEntries(entries);
  }
  const data = new Uint8Array(await file.arrayBuffer());
  const vector = await vectorPayload(data, file.name);
  if (vector?.length) return parseVectorEntries(vector);
  const packed = await readPackage(data, file.name);
  const parsed = parseKml(packed.xml);
  if (!parsed.features.length) throw new Error("This file has no lines, points, or areas to draw.");
  const icons: Record<string, KmlIconAsset> = {};
  for (const feature of parsed.features) {
    if (!feature.iconHref || icons[feature.iconHref]) continue;
    const asset = packed.icons.get(feature.iconHref.toLowerCase());
    if (asset) icons[feature.iconHref] = asset;
  }
  return { ...parsed, icons };
}
