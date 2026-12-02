"use client";

import { useMap } from "react-leaflet";
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { useExternalData, type ExternalFile } from "@/lib/externalData";
import { useAuth } from "@/context/contextProvider";
import type { KmlFeature, KmlIconAsset } from "@/lib/kml";

const ICON_PX = 14;

type PointRec = {
  feature: KmlFeature;
  lat: number;
  lng: number;
  color: string;
  iconUrl?: string;
};

type LineRec = {
  feature: KmlFeature;
  positions: [number, number][];
  holes: [number, number][][];
  color: string;
  weight: number;
  opacity: number;
  fill: boolean;
  fillColor: string;
  fillOpacity: number;
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
};

type Spot = { x: number; y: number; point: PointRec };
type PaintedLine = { rec: LineRec; minX: number; minY: number; maxX: number; maxY: number };

const iconImages = new Map<string, HTMLImageElement>();

function readyIcon(url: string, onLoad: () => void) {
  let image = iconImages.get(url);
  if (!image) {
    image = new Image();
    image.onload = onLoad;
    image.src = url;
    iconImages.set(url, image);
  }
  return image.complete && image.naturalWidth > 0 ? image : null;
}

function misses(rec: { minLat: number; maxLat: number; minLng: number; maxLng: number }, south: number, north: number, west: number, east: number) {
  return rec.maxLat < south || rec.minLat > north || rec.maxLng < west || rec.minLng > east;
}

/** Lines and points share one canvas. Only the current view is drawn, and a click opens that shape's details. */
class ExternalSketch extends L.Layer {
  private readonly points: PointRec[];
  private readonly lines: LineRec[];
  private canvas: HTMLCanvasElement | null = null;
  private frame = 0;
  private spots: Spot[] = [];
  private painted: PaintedLine[] = [];

  constructor(points: PointRec[], lines: LineRec[]) {
    super();
    this.points = points;
    this.lines = lines;
  }

  onAdd(map: L.Map) {
    const canvas = document.createElement("canvas");
    canvas.className = "kml-point-cloud";
    canvas.style.pointerEvents = "none";
    this.canvas = canvas;
    map.getPane("overlayPane")?.appendChild(canvas);
    map.on("moveend zoomend viewreset resize", this.schedule, this);
    this.paint();
    return this;
  }

  onRemove(map: L.Map) {
    map.off("moveend zoomend viewreset resize", this.schedule, this);
    cancelAnimationFrame(this.frame);
    this.canvas?.remove();
    this.canvas = null;
    this.spots = [];
    this.painted = [];
    return this;
  }

  pick(latlng: L.LatLng): string | null {
    const map = this._map;
    if (!map) return null;
    const at = map.latLngToContainerPoint(latlng);
    let bestPoint: PointRec | null = null;
    let bestDist = 12;
    for (const spot of this.spots) {
      const dist = Math.hypot(at.x - spot.x, at.y - spot.y);
      if (dist <= bestDist) {
        bestDist = dist;
        bestPoint = spot.point;
      }
    }
    if (bestPoint) return popupHtml(bestPoint.feature);

    let bestLine: LineRec | null = null;
    bestDist = 8;
    for (const item of this.painted) {
      if (at.x < item.minX - 8 || at.x > item.maxX + 8 || at.y < item.minY - 8 || at.y > item.maxY + 8) continue;
      const dist = lineDistance(map, item.rec.positions, at);
      if (dist <= bestDist) {
        bestDist = dist;
        bestLine = item.rec;
      }
    }
    return bestLine ? popupHtml(bestLine.feature) : null;
  }

  private schedule = () => {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => this.paint());
  };

  private paint() {
    const map = this._map;
    const canvas = this.canvas;
    if (!map || !canvas) return;
    const size = map.getSize();
    if (size.x < 2 || size.y < 2) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(size.x * ratio);
    canvas.height = Math.round(size.y * ratio);
    canvas.style.width = `${size.x}px`;
    canvas.style.height = `${size.y}px`;
    L.DomUtil.setPosition(canvas, map.containerPointToLayerPoint(L.point(0, 0)));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, size.x, size.y);
    ctx.imageSmoothingEnabled = false;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const bounds = map.getBounds().pad(0.08);
    const south = bounds.getSouth();
    const north = bounds.getNorth();
    const west = bounds.getWest();
    const east = bounds.getEast();
    const zoom = map.getZoom();
    const skip = zoom < 13 ? 4 : zoom < 15 ? 2 : 1;
    const painted: PaintedLine[] = [];
    const buckets = new Map<string, LineRec[]>();

    for (const line of this.lines) {
      if (line.fill || misses(line, south, north, west, east)) continue;
      const key = `${line.color}|${line.weight}|${line.opacity}`;
      const bucket = buckets.get(key);
      if (bucket) bucket.push(line);
      else buckets.set(key, [line]);
    }

    buckets.forEach((list) => {
      const first = list[0];
      ctx.beginPath();
      ctx.strokeStyle = first.color;
      ctx.globalAlpha = first.opacity;
      ctx.lineWidth = first.weight;
      for (const line of list) {
        const box = strokeLine(ctx, map, line.positions, skip);
        if (box) painted.push({ rec: line, ...box });
      }
      ctx.stroke();
    });
    ctx.globalAlpha = 1;

    for (const line of this.lines) {
      if (!line.fill || misses(line, south, north, west, east)) continue;
      ctx.beginPath();
      const box = strokeLine(ctx, map, line.positions, skip);
      for (const hole of line.holes) strokeLine(ctx, map, hole, skip);
      ctx.globalAlpha = line.fillOpacity;
      ctx.fillStyle = line.fillColor;
      ctx.fill("evenodd");
      ctx.globalAlpha = line.opacity;
      ctx.strokeStyle = line.color;
      ctx.lineWidth = line.weight;
      ctx.stroke();
      ctx.globalAlpha = 1;
      if (box) painted.push({ rec: line, ...box });
    }

    const spots: Spot[] = [];
    for (const point of this.points) {
      if (point.lat < south || point.lat > north || point.lng < west || point.lng > east) continue;
      const at = map.latLngToContainerPoint([point.lat, point.lng]);
      if (at.x < -20 || at.y < -20 || at.x > size.x + 20 || at.y > size.y + 20) continue;
      spots.push({ x: at.x, y: at.y, point });
    }

    const detailed = zoom >= 16 && spots.length <= 280;
    if (!detailed) {
      const dots = new Map<string, Spot[]>();
      for (const spot of spots) {
        const list = dots.get(spot.point.color);
        if (list) list.push(spot);
        else dots.set(spot.point.color, [spot]);
      }
      const radius = zoom < 13 ? 3 : 4;
      dots.forEach((list, color) => {
        ctx.beginPath();
        for (const spot of list) {
          ctx.moveTo(spot.x + radius, spot.y);
          ctx.arc(spot.x, spot.y, radius, 0, Math.PI * 2);
        }
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = 1.25;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();
      });
    } else {
      for (const spot of spots) {
        const image = spot.point.iconUrl ? readyIcon(spot.point.iconUrl, this.schedule) : null;
        if (image) {
          ctx.drawImage(image, spot.x - ICON_PX / 2, spot.y - ICON_PX / 2, ICON_PX, ICON_PX);
          continue;
        }
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = spot.point.color || "#1f2937";
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();
      }
    }

    paintNames(ctx, spots, zoom, size.x, size.y);
    this.spots = spots;
    this.painted = painted;
  }
}

function pointName(feature: KmlFeature) {
  const direct = feature.name?.replace(/\s+/g, " ").trim();
  if (direct) return direct;
  const named = feature.attributes.find((item) => /^(name|title|label|landmark)$/i.test(item.label));
  return named?.value.replace(/\s+/g, " ").trim() || "";
}

/** Names are painted on the same canvas, only for points in view, and only where they do not overlap. */
function paintNames(ctx: CanvasRenderingContext2D, spots: Spot[], zoom: number, width: number, height: number) {
  if (zoom < 14 || spots.length === 0) return;
  const family = getComputedStyle(document.body).fontFamily || "sans-serif";
  const fontPx = zoom >= 16 ? 12 : 11;
  ctx.font = `600 ${fontPx}px ${family}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const cell = zoom >= 17 ? 13 : zoom >= 15 ? 16 : 24;
  const cols = Math.ceil(width / cell) + 4;
  const rows = Math.ceil(height / cell) + 4;
  const taken = new Uint8Array(cols * rows);
  const claim = (x: number, y: number, w: number, h: number) => {
    const x0 = Math.max(0, Math.floor(x / cell));
    const y0 = Math.max(0, Math.floor(y / cell));
    const x1 = Math.min(cols - 1, Math.floor((x + w) / cell));
    const y1 = Math.min(rows - 1, Math.floor((y + h) / cell));
    for (let cy = y0; cy <= y1; cy++) {
      const row = cy * cols;
      for (let cx = x0; cx <= x1; cx++) if (taken[row + cx]) return false;
    }
    for (let cy = y0; cy <= y1; cy++) {
      const row = cy * cols;
      for (let cx = x0; cx <= x1; cx++) taken[row + cx] = 1;
    }
    return true;
  };

  let candidates = spots;
  if (spots.length > 450) {
    const coarse = cell * 2;
    const coarseCols = Math.ceil(width / coarse) + 2;
    const pick = new Map<number, Spot>();
    for (const spot of spots) {
      if (!pointName(spot.point.feature)) continue;
      const key = Math.floor(spot.y / coarse) * coarseCols + Math.floor(spot.x / coarse);
      if (!pick.has(key)) pick.set(key, spot);
    }
    candidates = Array.from(pick.values());
  }

  let drawn = 0;
  for (const spot of candidates) {
    const label = pointName(spot.point.feature);
    if (!label) continue;
    const shown = label.length > 34 ? `${label.slice(0, 32)}…` : label;
    const textWidth = Math.min(160, ctx.measureText(shown).width);
    const x = spot.x + 8;
    const y = spot.y;
    const top = y - fontPx * 0.55;
    if (x < 2 || top < 1 || x + textWidth > width - 2 || y > height - 1) continue;
    if (!claim(x - 2, top, textWidth + 6, fontPx + 3)) continue;
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(255,255,255,0.94)";
    ctx.strokeText(shown, x, y);
    ctx.fillStyle = "#111827";
    ctx.fillText(shown, x, y);
    if (++drawn >= 240) break;
  }
}

function MapBusy() {
  const map = useMap();
  useEffect(() => {
    const root = map.getContainer();
    const note = document.createElement("div");
    note.className = "kml-map-loading";
    note.setAttribute("role", "status");
    note.innerHTML = `<span class="kml-map-loading-spin" aria-hidden="true"></span><span>Loading points…</span>`;
    root.appendChild(note);
    root.classList.add("kml-map-busy");
    return () => {
      note.remove();
      root.classList.remove("kml-map-busy");
    };
  }, [map]);
  return null;
}

function strokeLine(ctx: CanvasRenderingContext2D, map: L.Map, positions: [number, number][], skip: number) {
  if (positions.length < 2) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let started = false;
  let lastX = 0;
  let lastY = 0;
  const mark = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };
  for (let index = 0; index < positions.length; index++) {
    const at = map.latLngToContainerPoint(positions[index]);
    const last = index === positions.length - 1;
    if (started && !last && Math.abs(at.x - lastX) < skip && Math.abs(at.y - lastY) < skip) continue;
    if (!started) ctx.moveTo(at.x, at.y);
    else ctx.lineTo(at.x, at.y);
    started = true;
    lastX = at.x;
    lastY = at.y;
    mark(at.x, at.y);
  }
  if (!Number.isFinite(minX)) return null;
  return { minX, minY, maxX, maxY };
}

function FlyToFile({ file, token }: { file: ExternalFile | undefined; token: number }) {
  const map = useMap();
  const seen = useRef(0);
  useEffect(() => {
    if (!file?.bounds || !token || seen.current === token) return;
    seen.current = token;
    const bounds = file.bounds;
    let attempts = 0;
    let timer = 0;
    const fit = () => {
      const size = map.getSize();
      if ((size.x < 50 || size.y < 50) && attempts < 8) {
        attempts += 1;
        timer = window.setTimeout(fit, 150);
        return;
      }
      map.invalidateSize();
      map.fitBounds(bounds, {
        paddingTopLeft: [36, 36],
        paddingBottomRight: [390, 48],
        maxZoom: 16,
        animate: false,
      });
    };
    map.whenReady(fit);
    return () => window.clearTimeout(timer);
  }, [file, token, map]);
  return null;
}

function drawnPositions(positions: [number, number][] | undefined): [number, number][] {
  return (positions || []).filter(
    (pair): pair is [number, number] =>
      Array.isArray(pair) && pair.length >= 2 && Number.isFinite(pair[0]) && Number.isFinite(pair[1])
  );
}

function simplify(points: [number, number][], tolerance: number): [number, number][] {
  if (points.length < 3) return points;
  const limit = tolerance * tolerance;
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack: Array<[number, number]> = [[0, points.length - 1]];
  while (stack.length) {
    const next = stack.pop();
    if (!next) break;
    const [start, end] = next;
    const [lat1, lng1] = points[start];
    const [lat2, lng2] = points[end];
    const dLat = lat2 - lat1;
    const dLng = lng2 - lng1;
    const len = dLat * dLat + dLng * dLng;
    let maxDist = 0;
    let index = -1;
    for (let i = start + 1; i < end; i++) {
      const [lat, lng] = points[i];
      let dist = 0;
      if (len === 0) {
        const dy = lat - lat1;
        const dx = lng - lng1;
        dist = dy * dy + dx * dx;
      } else {
        let t = ((lat - lat1) * dLat + (lng - lng1) * dLng) / len;
        t = Math.max(0, Math.min(1, t));
        const dy = lat - (lat1 + t * dLat);
        const dx = lng - (lng1 + t * dLng);
        dist = dy * dy + dx * dx;
      }
      if (dist > maxDist) {
        maxDist = dist;
        index = i;
      }
    }
    if (index !== -1 && maxDist > limit) {
      keep[index] = 1;
      stack.push([start, index], [index, end]);
    }
  }
  const out: [number, number][] = [];
  for (let i = 0; i < points.length; i++) if (keep[i]) out.push(points[i]);
  return out.length >= 2 ? out : points;
}

function lighten(positions: [number, number][], minCount: number) {
  if (positions.length <= 32) return positions;
  const next = simplify(positions, 0.00003);
  return next.length >= minCount ? next : positions;
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function popupHtml(feature: KmlFeature) {
  const rows = feature.attributes
    .slice(0, 8)
    .map(
      (attribute) =>
        `<tr><td style="padding-right:8px;vertical-align:top;color:#6b7280">${escapeHtml(attribute.label)}</td><td style="word-break:break-all;color:#111827">${escapeHtml(attribute.value)}</td></tr>`
    )
    .join("");
  return `<div style="min-width:180px;max-width:260px;font-size:12px;line-height:1.35">
    <div style="display:flex;align-items:center;gap:8px;font-weight:600;color:#111827;margin-bottom:4px">
      <span style="display:inline-block;width:10px;height:10px;border-radius:999px;background:${escapeHtml(feature.color)};border:1px solid rgba(0,0,0,.12)"></span>
      <span>${escapeHtml(feature.name || "Imported shape")}</span>
    </div>
    ${rows ? `<table style="width:100%;border-collapse:separate;border-spacing:0 2px">${rows}</table>` : ""}
  </div>`;
}

function segmentDistance(point: L.Point, start: L.Point, end: L.Point) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = dx * dx + dy * dy;
  if (len === 0) return Math.hypot(point.x - start.x, point.y - start.y);
  let t = ((point.x - start.x) * dx + (point.y - start.y) * dy) / len;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(point.x - (start.x + t * dx), point.y - (start.y + t * dy));
}

function lineDistance(map: L.Map, positions: [number, number][], point: L.Point) {
  const step = Math.max(1, Math.ceil((positions.length - 1) / 40));
  let best = Infinity;
  let prev = map.latLngToContainerPoint(positions[0]);
  for (let i = step; i < positions.length; i += step) {
    const next = map.latLngToContainerPoint(positions[i]);
    best = Math.min(best, segmentDistance(point, prev, next));
    prev = next;
  }
  const last = map.latLngToContainerPoint(positions[positions.length - 1]);
  return Math.min(best, segmentDistance(point, prev, last));
}

function boundsOf(positions: [number, number][], holes: [number, number][][]) {
  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLng = Infinity;
  let maxLng = -Infinity;
  const scan = (list: [number, number][]) => {
    for (const [lat, lng] of list) {
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    }
  };
  scan(positions);
  holes.forEach(scan);
  if (!Number.isFinite(minLat)) return null;
  return { minLat, maxLat, minLng, maxLng };
}

function iconFor(feature: KmlFeature, icons: Record<string, KmlIconAsset> | undefined) {
  if (!feature.iconHref) return undefined;
  return icons?.[feature.iconHref]?.url;
}

export function ExternalDataLayer() {
  const { files, focus } = useExternalData();
  const { infoMode } = useAuth();
  const infoModeRef = useRef(infoMode);
  infoModeRef.current = infoMode;
  const map = useMap();
  const target = files.find((file) => file.id === focus?.id);
  const [preparing, setPreparing] = useState(false);

  useEffect(() => {
    const visible = files.filter((file) => file.visible && file.features.length > 0);
    if (!visible.length) {
      setPreparing(false);
      return;
    }
    setPreparing(true);

    let cancel = false;
    let timer = 0;
    let sketch: ExternalSketch | null = null;
    const points: PointRec[] = [];
    const lines: LineRec[] = [];
    const queue = visible.flatMap((file) => file.features.map((feature) => ({ feature, icons: file.icons })));
    let cursor = 0;

    const finish = () => {
      if (cancel) return;
      setPreparing(false);
      if (!points.length && !lines.length) return;
      sketch = new ExternalSketch(points, lines);
      map.addLayer(sketch);
      const onClick = (event: L.LeafletMouseEvent) => {
        if (!infoModeRef.current) return;
        const targetNode = event.originalEvent?.target as HTMLElement | null;
        if (targetNode?.closest?.(".leaflet-marker-icon, .leaflet-popup, .leaflet-interactive")) return;
        const html = sketch?.pick(event.latlng);
        if (!html) return;
        window.setTimeout(() => {
          if (cancel) return;
          L.popup({ maxWidth: 280, autoPan: false }).setLatLng(event.latlng).setContent(html).openOn(map);
        }, 0);
      };
      map.on("click", onClick);
      cleanupClick = () => map.off("click", onClick);
    };

    let cleanupClick = () => {};
    const step = () => {
      if (cancel) return;
      const end = Math.min(cursor + 500, queue.length);
      for (; cursor < end; cursor++) {
        const { feature, icons } = queue[cursor];
        if (feature.kind === "point") {
          const at = drawnPositions(feature.positions)[0];
          if (!at) continue;
          points.push({
            feature,
            lat: at[0],
            lng: at[1],
            color: feature.color || "#1f2937",
            iconUrl: iconFor(feature, icons),
          });
          continue;
        }
        const positions = lighten(drawnPositions(feature.positions), feature.kind === "polygon" ? 3 : 2);
        if (positions.length < (feature.kind === "polygon" ? 3 : 2)) continue;
        const holes = (feature.holes || []).map((hole) => lighten(drawnPositions(hole), 3)).filter((hole) => hole.length >= 3);
        const box = boundsOf(positions, holes);
        if (!box) continue;
        lines.push({
          feature,
          positions,
          holes,
          color: feature.color,
          weight: feature.weight || (feature.kind === "polygon" ? 2 : 3),
          opacity: feature.opacity ?? 1,
          fill: feature.kind === "polygon",
          fillColor: feature.fillColor || feature.color,
          fillOpacity: feature.fillOpacity ?? 0.2,
          ...box,
        });
      }
      if (cursor < queue.length) {
        timer = window.setTimeout(step, 0);
        return;
      }
      finish();
    };
    step();

    return () => {
      cancel = true;
      setPreparing(false);
      window.clearTimeout(timer);
      cleanupClick();
      if (sketch && map.hasLayer(sketch)) map.removeLayer(sketch);
    };
  }, [files, map]);

  return (
    <>
      <FlyToFile file={target} token={focus?.token ?? 0} />
      {preparing ? <MapBusy /> : null}
    </>
  );
}
