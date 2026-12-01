"use client";

import { useEffect, useId, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { flushSync } from "react-dom";
import { coordNumber, markerPosition } from "@/lib/coord";
import { cardToPngBlob } from "@/lib/downloadCardPng";
import { downloadDepthProfilePdf, exportChartHeight } from "@/lib/depthProfilePdf";
import { distanceInside, type MapArea } from "@/lib/depthArea";
import { refId } from "@/lib/refId";
import { showErrorToast } from "@/utils/toast";
import { SectionTitle } from "./DetailBits";

type Kind = "start" | "pit" | "end" | "sample";

type ProfilePoint = {
  key: string;
  kind: Kind;
  name: string;
  depth: number;
  distance: number;
  latitude: number | null;
  longitude: number | null;
  sampled: boolean;
  span: number | null;
};

type DepthWindow = {
  d0: number;
  d1: number;
  z0: number | null;
  z1: number | null;
};

type DragBox = { x0: number; y0: number; x1: number; y1: number };

const CHUNK_STEPS = [1, 5, 10, 20, 50, 100];

const STAT_BARS = [
  "from-violet-500 to-indigo-500",
  "from-sky-500 to-cyan-400",
  "from-amber-500 to-orange-400",
  "from-emerald-500 to-teal-400",
];

const KIND: Record<Kind, { label: string; color: string }> = {
  start: { label: "Start", color: "#16a34a" },
  pit: { label: "Pit", color: "#ff6b35" },
  end: { label: "End", color: "#dc2626" },
  sample: { label: "Sample", color: "#6B5FCF" },
};

const PANEL = { h: 248, pad: { l: 34, r: 12, t: 12, b: 40 } };
const PAGE = { h: 320, pad: { l: 36, r: 14, t: 12, b: 42 } };

function depthOf(point: any) {
  const value = coordNumber(point?.depth);
  return Number.isFinite(value) ? value : 0;
}

function displayName(kind: Kind, point: any) {
  if (point?.name) return String(point.name);
  if (kind === "start") return "Start pit";
  if (kind === "end") return "End pit";
  return "Pit";
}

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

/** Round the axis so the profile fills the plot, with about 10% headroom. */
function axisScale(maxValue: number) {
  if (!(maxValue > 0)) return { max: 1, step: 0.25 };
  const exp = 10 ** Math.floor(Math.log10(Math.max(maxValue, 1e-6)));
  const steps = [exp / 100, exp / 10, exp, exp * 10].flatMap((mag) =>
    [1, 2, 2.5, 5].map((base) => base * mag)
  );
  let best: { max: number; step: number; score: number } | null = null;
  for (const step of steps) {
    if (!(step > 0)) continue;
    const max = Math.ceil((maxValue * 1.02) / step - 1e-9) * step;
    const tickCount = Math.round(max / step);
    if (tickCount < 3 || tickCount > 6 || max < maxValue * 1.04) continue;
    const tickPenalty = tickCount === 4 || tickCount === 5 ? 0 : tickCount === 3 ? 0.03 : 0.08;
    const score = Math.abs(max / maxValue - 1.12) + tickPenalty;
    if (!best || score < best.score) best = { max, step, score };
  }
  if (!best) return { max: maxValue * 1.12, step: (maxValue * 1.12) / 4 };
  return { max: Number(best.max.toFixed(8)), step: Number(best.step.toFixed(8)) };
}

function axisLabel(value: number) {
  if (Math.abs(value) >= 100 || Math.abs(value - Math.round(value)) < 1e-6) return String(Math.round(value));
  if (Math.abs(value) >= 10 || Math.abs(value * 10 - Math.round(value * 10)) < 1e-6) return value.toFixed(1);
  return value.toFixed(2);
}

function formatMeters(value: number) {
  if (!Number.isFinite(value)) return "—";
  const digits = Math.abs(value) >= 100 ? 1 : 2;
  return `${value.toFixed(digits)} m`;
}

function fileStem(trench: { name?: string } | null | undefined) {
  const raw = String(trench?.name || "depth-profile")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return (raw || "depth-profile").slice(0, 80);
}

function trimNum(value: number) {
  return value.toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1");
}

function pointsForTrench(trenchId: string, items: any[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    const picked = refId(item?.trenchPicked) || refId(item?.trench);
    if (!item?._id || picked !== trenchId || seen.has(item._id)) return false;
    seen.add(item._id);
    return true;
  });
}

/** Same chain order the map uses for the trench line. */
function chainOrder(items: any[]) {
  const byId = new Map(items.map((item) => [item._id, item]));
  const byTime = (a: any, b: any) => new Date(a?.createdAt || 0).getTime() - new Date(b?.createdAt || 0).getTime();
  const heads = items.filter((item) => !byId.has(refId(item.prevCoordinate))).sort(byTime);
  const ordered: any[] = [];
  const seen = new Set<string>();
  const visit = (point: any) => {
    let current = point;
    while (current?._id && !seen.has(current._id)) {
      seen.add(current._id);
      ordered.push(current);
      current =
        byId.get(refId(current.nextCoordinate)) ||
        items.find((item) => refId(item.prevCoordinate) === current._id && !seen.has(item._id));
    }
  };
  (heads.length ? heads : [...items].sort(byTime)).forEach(visit);
  items.forEach((item) => {
    if (!seen.has(item._id)) visit(item);
  });
  return ordered;
}

function buildProfile(trench: any, pitCoordinates: any[]) {
  const startId = refId(trench?.startPit);
  const endId = refId(trench?.endPit);
  const ordered = chainOrder(pointsForTrench(trench?._id || "", pitCoordinates));
  const pits = ordered.filter((item) => item._id !== startId && item._id !== endId);
  const prev = pits[0]?.prevCoordinate;
  if (prev && typeof prev === "object" && prev._id) {
    const id = String(prev._id);
    if (id !== startId && id !== endId && !pits.some((item) => item._id === id)) {
      pits.unshift(prev);
    }
  }

  const nodes: Array<{ kind: Kind; point: any }> = [];
  if (trench?.startPit) nodes.push({ kind: "start", point: trench.startPit });
  pits.forEach((point) => nodes.push({ kind: "pit", point }));
  if (trench?.endPit && endId !== startId) nodes.push({ kind: "end", point: trench.endPit });

  const segments: Array<number | null> = [];
  for (let i = 1; i < nodes.length; i++) {
    const from = markerPosition(nodes[i - 1].point);
    const to = markerPosition(nodes[i].point);
    segments.push(from && to ? haversineMeters(from, to) : null);
  }
  const known = segments.reduce<number>((sum, value) => sum + (value ?? 0), 0);
  const missing = segments.filter((value) => value == null).length;
  const length = Number(trench?.trenchLength);
  const hasLength = Number.isFinite(length) && length > 0;
  const filler = missing > 0 && hasLength && length > known ? (length - known) / missing : 0;

  let distance = 0;
  const points: ProfilePoint[] = nodes.map((node, index) => {
    if (index > 0) distance += segments[index - 1] ?? filler;
    const id = refId(node.point) || String(index);
    const position = markerPosition(node.point);
    return {
      key: `${node.kind}-${id}-${index}`,
      kind: node.kind,
      name: displayName(node.kind, node.point),
      depth: depthOf(node.point),
      distance,
      latitude: position ? position[0] : null,
      longitude: position ? position[1] : null,
      sampled: false,
      span: null,
    };
  });

  const span = points.length ? points[points.length - 1].distance : 0;
  if (points.length > 1 && span < 0.5 && hasLength) {
    const step = length / (points.length - 1);
    return {
      estimated: true,
      points: points.map((point, index) => ({ ...point, distance: step * index })),
    };
  }

  return { points, estimated: missing > 0 && filler > 0 };
}

function mixCoord(left: number | null, right: number | null, ratio: number) {
  if (left == null || right == null) return null;
  return left + (right - left) * ratio;
}

/** Depth and coordinates at a chainage, linearly between the pits on either side. */
function placeAt(points: ProfilePoint[], distance: number) {
  const first = points[0];
  const last = points[points.length - 1];
  if (distance <= first.distance) return first;
  if (distance >= last.distance) return last;
  let index = 1;
  while (index < points.length - 1 && points[index].distance < distance) index += 1;
  const left = points[index - 1];
  const right = points[index];
  const span = right.distance - left.distance;
  const ratio = span > 1e-6 ? (distance - left.distance) / span : 0;
  return {
    depth: left.depth + (right.depth - left.depth) * ratio,
    latitude: mixCoord(left.latitude, right.latitude, ratio),
    longitude: mixCoord(left.longitude, right.longitude, ratio),
  };
}

function interpolatePoint(points: ProfilePoint[], distance: number, key?: string): ProfilePoint {
  const place = placeAt(points, distance);
  return {
    key: key || `sample-${distance.toFixed(3)}`,
    kind: "sample",
    name: "Sample",
    depth: place.depth,
    distance,
    latitude: place.latitude,
    longitude: place.longitude,
    sampled: true,
    span: null,
  };
}

/** Real pits in the stretch, plus a sample every `chunk` metres measured from the trench start. */
function visiblePoints(points: ProfilePoint[], chunk: number, from: number, to: number) {
  if (!points.length) return [];
  const end = points[points.length - 1].distance;
  const d0 = Math.max(0, Math.min(from, end));
  const d1 = Math.max(d0, Math.min(to, end));
  const inRange = (distance: number) => distance >= d0 - 1e-4 && distance <= d1 + 1e-4;
  const buckets = new Map<string, ProfilePoint>();
  const put = (point: ProfilePoint) => {
    const bucket = point.distance.toFixed(2);
    const existing = buckets.get(bucket);
    if (!existing || (existing.sampled && !point.sampled)) buckets.set(bucket, point);
  };
  points.forEach((point) => {
    if (inRange(point.distance)) put({ ...point, sampled: false });
  });
  if (chunk > 0 && points.length > 1) {
    const first = Math.ceil((d0 - 1e-8) / chunk) * chunk;
    for (let index = 0; index < 100000; index += 1) {
      const distance = Number((first + index * chunk).toFixed(6));
      if (distance > d1 + 1e-6) break;
      if (!inRange(distance)) continue;
      put(interpolatePoint(points, distance));
    }
  }
  const list = Array.from(buckets.values()).sort((a, b) => a.distance - b.distance);
  return list.map((point, index) => ({
    ...point,
    span: index === 0 ? null : point.distance - list[index - 1].distance,
  }));
}

/** Widen a dragged stretch so it starts and ends on real points instead of cutting the line. */
function encloseStations(points: ProfilePoint[], from: number, to: number) {
  if (!points.length) return { d0: from, d1: to };
  let d0 = points[0].distance;
  let d1 = points[points.length - 1].distance;
  let foundEnd = false;
  for (const point of points) {
    if (point.distance <= from + 1e-4) d0 = point.distance;
    if (!foundEnd && point.distance >= to - 1e-4) {
      d1 = point.distance;
      foundEnd = true;
    }
  }
  if (d1 < d0) d1 = d0;
  return { d0, d1 };
}

function padDomain(min: number, max: number) {
  const span = Math.max(max - min, 1e-6);
  const pad = span * 0.03;
  return { min: min <= 0 ? 0 : Math.max(0, min - pad), max: max + pad };
}

function ticksBetween(min: number, max: number) {
  const span = max - min;
  if (!(span > 0)) return [Number(min.toFixed(8))];
  const { step } = axisScale(span);
  const ticks: number[] = [];
  const start = Math.ceil(min / step - 1e-8) * step;
  for (let index = 0; index < 8; index += 1) {
    const value = Number((start + index * step).toFixed(8));
    if (value > max + step * 1e-6) break;
    if (value >= min - 1e-6 && value <= max + 1e-6) ticks.push(value);
  }
  return ticks.length ? ticks : [Number(min.toFixed(8)), Number(max.toFixed(8))];
}

function pointerInSvg(event: ReactPointerEvent<SVGRectElement>) {
  const svg = event.currentTarget.ownerSVGElement;
  if (!svg) return { x: 0, y: 0 };
  const matrix = svg.getScreenCTM();
  if (!matrix) return { x: 0, y: 0 };
  const point = svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  const local = point.matrixTransform(matrix.inverse());
  return { x: local.x, y: local.y };
}

export function TrenchDepthGraph({
  trench,
  pitCoordinates = [],
  variant = "panel",
  area = null,
}: {
  trench: any;
  pitCoordinates?: any[];
  variant?: "panel" | "page";
  area?: MapArea | null;
}) {
  const uid = useId().replace(/:/g, "");
  const frameRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const savingRef = useRef(false);
  const dragRef = useRef<DragBox | null>(null);
  const editingRange = useRef(false);
  const [saving, setSaving] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [chunk, setChunk] = useState(0);
  const [view, setView] = useState<DepthWindow | null>(null);
  const [fromText, setFromText] = useState("");
  const [toText, setToText] = useState("");
  const [drag, setDrag] = useState<DragBox | null>(null);
  const roomy = variant === "page";
  const layout = roomy ? PAGE : PANEL;
  const PAD = layout.pad;
  const profile = useMemo(() => buildProfile(trench, pitCoordinates), [trench, pitCoordinates]);
  const { points, estimated } = profile;
  const fullSpan = points.length ? points[points.length - 1].distance : 0;
  const chunkChoices = CHUNK_STEPS.filter((step) => fullSpan > step);
  const chunkStep = chunkChoices.includes(chunk) ? chunk : 0;
  useEffect(() => {
    const node = frameRef.current;
    if (!node) return;
    const apply = () => {
      const nextW = Math.round(node.clientWidth);
      const nextH = Math.round(node.clientHeight);
      setBox((current) =>
        Math.abs(current.w - nextW) < 2 && Math.abs(current.h - nextH) < 2 ? current : { w: nextW, h: nextH }
      );
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const [hover, setHover] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const [stationsOpen, setStationsOpen] = useState(false);
  const [forExport, setForExport] = useState(false);
  const [exportFrameH, setExportFrameH] = useState(0);
  const chartH = forExport && exportFrameH > 0 ? exportFrameH : roomy ? Math.max(box.h, 280) : layout.h;
  const VB = { w: Math.max(box.w, 320), h: chartH };
  const activeIndex = hover ?? pinned;

  const range = useMemo(() => {
    if (!view || !(fullSpan > 0)) return null;
    let d0 = Math.max(0, Math.min(view.d0, fullSpan));
    let d1 = Math.max(0, Math.min(view.d1, fullSpan));
    if (d1 < d0) [d0, d1] = [d1, d0];
    if (d1 - d0 < 0.05) return null;
    return { d0, d1, z0: view.z0, z1: view.z1 };
  }, [view, fullSpan]);

  const shown = useMemo(
    () => visiblePoints(points, chunkStep, range?.d0 ?? 0, range?.d1 ?? fullSpan),
    [points, chunkStep, range, fullSpan]
  );
  const linePts = useMemo(() => {
    if (!range || points.length < 2) return shown;
    const next = [...shown];
    if (!next.length || next[0].distance - range.d0 > 0.02) next.unshift(interpolatePoint(points, range.d0, "edge-start"));
    const last = next[next.length - 1];
    if (!last || range.d1 - last.distance > 0.02) next.push(interpolatePoint(points, range.d1, "edge-end"));
    return next;
  }, [shown, range, points]);

  useEffect(() => {
    setChunk(0);
    setPinned(null);
    setHover(null);
    const hit = area ? distanceInside(points, area) : null;
    const enclosed = hit ? encloseStations(points, hit.d0, hit.d1) : null;
    setView(enclosed ? { d0: enclosed.d0, d1: enclosed.d1, z0: null, z1: null } : null);
  }, [trench?._id, area, points]);

  useEffect(() => {
    if (editingRange.current) return;
    if (!view) {
      setFromText("");
      setToText("");
      return;
    }
    setFromText(trimNum(view.d0));
    setToText(trimNum(view.d1));
  }, [view]);

  const depthSource = shown.length ? shown : linePts;
  const depthPeak = depthSource.reduce((max, point) => Math.max(max, point.depth), 0);
  const yScale = axisScale(depthPeak);
  const xScale = axisScale(range ? range.d1 - range.d0 : fullSpan);
  const xDomain = range ? padDomain(range.d0, range.d1) : { min: 0, max: xScale.max };
  const yDomain = { min: 0, max: yScale.max };
  const xTicks = ticksBetween(xDomain.min, xDomain.max);
  const yTicks = ticksBetween(yDomain.min, yDomain.max);
  const plotW = VB.w - PAD.l - PAD.r;
  const plotH = VB.h - PAD.t - PAD.b;
  const xSpan = Math.max(xDomain.max - xDomain.min, 1e-6);
  const ySpan = Math.max(yDomain.max - yDomain.min, 1e-6);
  const xOf = (distance: number) => PAD.l + ((distance - xDomain.min) / xSpan) * plotW;
  const yOf = (depth: number) => PAD.t + ((depth - yDomain.min) / ySpan) * plotH;
  const distanceAt = (x: number) => xDomain.min + ((x - PAD.l) / Math.max(plotW, 1)) * xSpan;

  const line = linePts
    .map((point, index) => `${index === 0 ? "M" : "L"} ${xOf(point.distance).toFixed(2)} ${yOf(point.depth).toFixed(2)}`)
    .join(" ");
  const plotBottom = PAD.t + plotH;
  const ground =
    linePts.length > 1
      ? `${line} L ${xOf(linePts[linePts.length - 1].distance).toFixed(2)} ${plotBottom.toFixed(2)} L ${xOf(linePts[0].distance).toFixed(2)} ${plotBottom.toFixed(2)} Z`
      : "";
  const active = activeIndex != null ? shown[activeIndex] : null;
  const pitCount = shown.filter((point) => point.kind === "pit").length;
  const recorded = Number(trench?.trenchLength);
  const recordedOk = Number.isFinite(recorded) && recorded > 0;
  const deepest = depthSource.reduce<ProfilePoint | null>((best, point) => (!best || point.depth > best.depth ? point : best), null);
  const deepestIndex = deepest ? shown.findIndex((point) => point.key === deepest.key) : -1;
  const depthTag = deepest && deepest.depth > 0 && activeIndex !== deepestIndex ? deepest : null;
  const showSurface = yDomain.min <= 0 && yDomain.max > 0;
  const tagW = 52;
  const tagH = 16;
  const tagX = depthTag
    ? Math.min(Math.max(xOf(depthTag.distance) - tagW / 2, PAD.l + 4), PAD.l + plotW - tagW - 4)
    : 0;
  const tagAbove = depthTag ? yOf(depthTag.depth) - tagH - 8 : 0;
  const tagY = depthTag ? (tagAbove >= PAD.t + 4 ? tagAbove : yOf(depthTag.depth) + 10) : 0;

  const pointStat = chunkStep > 0
    ? { label: shown.length === 1 ? "Point" : "Points", value: String(shown.length) }
    : { label: pitCount === 1 ? "Pit" : "Pits", value: String(pitCount) };
  const stats = [
    { label: range ? "Selected" : "Surveyed", value: formatMeters(range ? range.d1 - range.d0 : fullSpan), emphasis: false },
    ...(recordedOk ? [{ label: "Recorded", value: formatMeters(recorded), emphasis: false }] : []),
    { ...pointStat, emphasis: false },
    { label: "Deepest", value: deepest ? formatMeters(deepest.depth) : "—", emphasis: true },
  ];

  const togglePin = (index: number) => setPinned((current) => (current === index ? null : index));
  const nearestIndex = (x: number, y: number) => {
    let best = -1;
    let bestDist = 18;
    shown.forEach((point, index) => {
      const dist = Math.hypot(xOf(point.distance) - x, yOf(point.depth) - y);
      if (dist < bestDist) {
        best = index;
        bestDist = dist;
      }
    });
    return best;
  };
  const clearRange = () => {
    editingRange.current = false;
    setView(null);
    setFromText("");
    setToText("");
  };
  const applyRange = () => {
    editingRange.current = false;
    const read = (text: string) => {
      const value = Number(text);
      return text.trim() === "" || !Number.isFinite(value) ? null : value;
    };
    const from = read(fromText);
    const to = read(toText);
    if (from == null && to == null) {
      setView(null);
      return;
    }
    let d0 = from ?? 0;
    let d1 = to ?? fullSpan;
    if (d1 < d0) [d0, d1] = [d1, d0];
    d0 = Math.max(0, Math.min(d0, fullSpan));
    d1 = Math.max(0, Math.min(d1, fullSpan));
    if (!(fullSpan > 0) || d1 - d0 < 0.05) return;
    setView({ d0, d1, z0: null, z1: null });
    setFromText(trimNum(d0));
    setToText(trimNum(d1));
  };
  const onPlotDown = (event: ReactPointerEvent<SVGRectElement>) => {
    if (!(fullSpan > 0.5) || plotW < 1) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointerInSvg(event);
    const next = { x0: point.x, y0: point.y, x1: point.x, y1: point.y };
    dragRef.current = next;
    setHover(null);
    setDrag(next);
  };
  const onPlotMove = (event: ReactPointerEvent<SVGRectElement>) => {
    const point = pointerInSvg(event);
    const current = dragRef.current;
    if (!current) {
      const next = nearestIndex(point.x, point.y);
      const index = next >= 0 ? next : null;
      setHover((hovering) => (hovering === index ? hovering : index));
      return;
    }
    const next = { ...current, x1: point.x, y1: point.y };
    dragRef.current = next;
    setDrag(next);
  };
  const onPlotUp = (event: ReactPointerEvent<SVGRectElement>) => {
    const current = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!current) return;
    const dx = Math.abs(current.x1 - current.x0);
    const dy = Math.abs(current.y1 - current.y0);
    if (dx < 8 || dy < 8) {
      const index = nearestIndex(current.x1, current.y1);
      if (index >= 0) togglePin(index);
      else setPinned(null);
      return;
    }
    let d0 = Math.max(0, Math.min(distanceAt(Math.min(current.x0, current.x1)), fullSpan));
    let d1 = Math.max(0, Math.min(distanceAt(Math.max(current.x0, current.x1)), fullSpan));
    if (d1 - d0 < 0.05) return;
    const enclosed = encloseStations(points, d0, d1);
    setView({ d0: enclosed.d0, d1: enclosed.d1, z0: null, z1: null });
  };

  const download = () => {
    const card = cardRef.current;
    if (!card || savingRef.current) return;
    if (points.length > 0 && !card.querySelector("[data-export-chart='true']")) return;
    savingRef.current = true;
    const wasOpen = stationsOpen;
    const closeExport = () => {
      flushSync(() => {
        setForExport(false);
        setExportFrameH(0);
        setStationsOpen(wasOpen);
      });
    };
    const subtitle = [
      chunkStep > 0 ? `Every ${chunkStep} m` : "Pit stations",
      range ? `${formatMeters(range.d0)} to ${formatMeters(range.d1)}` : "",
      range?.z0 != null && range.z1 != null ? `Depth ${formatMeters(Math.min(range.z0, range.z1))} to ${formatMeters(Math.max(range.z0, range.z1))}` : "",
      `Surveyed ${formatMeters(fullSpan)}`,
      `${shown.length} point${shown.length === 1 ? "" : "s"}`,
    ].filter(Boolean).join(" · ");
    let job: Promise<void>;
    try {
      const heldFrame = Math.max(280, Math.round(frameRef.current?.getBoundingClientRect().height ?? 0));
      flushSync(() => {
        setHover(null);
        setPinned(null);
        setDrag(null);
        setSaving(true);
        setExportFrameH(heldFrame);
        setForExport(true);
        setStationsOpen(false);
      });
      const cardBox = card.getBoundingClientRect();
      const frameBox = frameRef.current?.getBoundingClientRect();
      const chrome = Math.max(0, Math.round(cardBox.height - (frameBox?.height ?? heldFrame)));
      const pageFrame = exportChartHeight(cardBox.width, chrome);
      flushSync(() => {
        setExportFrameH(pageFrame);
      });
      const locked: Array<{ el: HTMLElement; css: string }> = [];
      let node: HTMLElement | null = card;
      for (let depth = 0; node && depth < 4; depth += 1, node = node.parentElement) {
        locked.push({ el: node, css: node.style.cssText });
        node.style.setProperty("height", "auto", "important");
        node.style.setProperty("max-height", "none", "important");
        node.style.setProperty("overflow", "visible", "important");
        if (node === card) node.style.setProperty("width", `${Math.round(cardBox.width)}px`, "important");
      }
      try {
        job = cardToPngBlob(card).then((graph) =>
          downloadDepthProfilePdf({
            fileName: `${fileStem(trench)} depth profile.pdf`,
            title: trench?.name || "Depth profile",
            subtitle,
            note: estimated ? "Some spans had no coordinates, so those gaps use the recorded trench length." : undefined,
            graph,
            points: shown.map((point) => ({
              kind: KIND[point.kind].label,
              name: point.name,
              distance: point.distance,
              span: point.span,
              depth: point.depth,
              latitude: point.latitude,
              longitude: point.longitude,
            })),
          })
        );
      } finally {
        locked.forEach((item) => {
          item.el.style.cssText = item.css;
        });
      }
      closeExport();
    } catch (error) {
      console.error(error);
      showErrorToast("Could not download the PDF.");
      closeExport();
      savingRef.current = false;
      setSaving(false);
      return;
    }
    job
      .catch((error) => {
        console.error(error);
        showErrorToast("Could not download the PDF.");
      })
      .finally(() => {
        savingRef.current = false;
        setSaving(false);
      });
  };

  const dragLeft = drag ? Math.max(PAD.l, Math.min(drag.x0, drag.x1)) : 0;
  const dragRight = drag ? Math.min(PAD.l + plotW, Math.max(drag.x0, drag.x1)) : 0;
  const dragTop = drag ? Math.max(PAD.t, Math.min(drag.y0, drag.y1)) : 0;
  const dragBottom = drag ? Math.min(plotBottom, Math.max(drag.y0, drag.y1)) : 0;

  return (
    <section ref={cardRef} className={`depth-graph-card rounded-[6px] border border-[#e6e8ee] bg-white ${roomy ? `flex flex-col p-4 ${forExport ? "h-auto" : "h-full min-h-0"}` : "p-3"}`}>
      <div className="flex shrink-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <SectionTitle title="Depth profile" />
          <p className="mt-1 text-[11px] leading-4 text-gray-500">
            Depth increases downward. Open cut is above the line, ground is below it.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            data-export-ignore="true"
            onClick={download}
            disabled={saving}
            aria-busy={saving}
            title="Download PDF"
            className="inline-flex items-center gap-1 rounded-full border border-[#e6e8ee] bg-white px-2 py-0.5 text-[10px] font-semibold leading-4 text-gray-600 hover:bg-[#f6f7f9] disabled:cursor-wait disabled:opacity-60"
          >
            <span className="inline-flex h-3 w-3 items-center justify-center">
              {saving ? (
                <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2" opacity="0.25" />
                  <path d="M12 4a8 8 0 0 1 8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              ) : (
                <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v10m0 0l-3.5-3.5M12 14l3.5-3.5M5 20h14" />
                </svg>
              )}
            </span>
            Download
          </button>
          {(Object.keys(KIND) as Kind[])
            .filter((kind) => kind !== "sample" || shown.some((point) => point.kind === "sample"))
            .map((kind) => (
            <span
              key={kind}
              className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold"
              style={{
                backgroundColor: `${KIND[kind].color}14`,
                color: KIND[kind].color,
                borderColor: `${KIND[kind].color}33`,
              }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: KIND[kind].color }} />
              {KIND[kind].label}
            </span>
          ))}
        </div>
      </div>

      {points.length > 0 && !forExport && (
        <div className="mt-2 flex shrink-0 flex-wrap items-center gap-1.5">
          <label className="inline-flex items-center gap-1.5 rounded-full border border-[#e6e8ee] bg-white py-0.5 pl-2 pr-1 text-[10px] font-semibold text-gray-500">
            Chunk
            <select
              aria-label="Meter chunk"
              value={String(chunkStep)}
              onChange={(event) => setChunk(Number(event.target.value))}
              className="rounded-full bg-[#f6f7f9] px-1.5 py-0.5 text-[10px] font-semibold text-gray-800 outline-none"
            >
              <option value={0}>Pits</option>
              {chunkChoices.map((step) => (
                <option key={step} value={step}>
                  {step} m
                </option>
              ))}
            </select>
          </label>
          <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-gray-500">
            From
            <input
              aria-label="From metres"
              inputMode="decimal"
              value={fromText}
              placeholder="0"
              onFocus={() => {
                editingRange.current = true;
              }}
              onChange={(event) => setFromText(event.target.value)}
              onBlur={applyRange}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
              className="w-14 rounded-[6px] border border-[#e6e8ee] bg-white px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-gray-800 outline-none focus:border-[#6B5FCF]"
            />
            m
          </label>
          <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-gray-500">
            To
            <input
              aria-label="To metres"
              inputMode="decimal"
              value={toText}
              placeholder={fullSpan > 0 ? trimNum(fullSpan) : "0"}
              onFocus={() => {
                editingRange.current = true;
              }}
              onChange={(event) => setToText(event.target.value)}
              onBlur={applyRange}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
              className="w-14 rounded-[6px] border border-[#e6e8ee] bg-white px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-gray-800 outline-none focus:border-[#6B5FCF]"
            />
            m
          </label>
          {(range || fromText || toText) && (
            <button
              type="button"
              onClick={clearRange}
              className="rounded-full border border-[#e6e8ee] bg-white px-2 py-0.5 text-[10px] font-semibold text-gray-600 hover:bg-[#f6f7f9]"
            >
              Clear
            </button>
          )}
          <span className="text-[10px] leading-4 text-gray-400">
            {area
              ? "Showing the stretch inside the square from the map. Clear returns the whole trench."
              : "Distances use pit coordinates. Drag a square on the graph, or on the map, to view that stretch."}
          </span>
        </div>
      )}

      {points.length === 0 ? (
        <p className="mt-3 rounded-[6px] bg-[#f7f7fb] px-3 py-6 text-center text-sm text-gray-500">
          This trench has no start pit, pits, or end pit to plot.
        </p>
      ) : (
        <>
          <div
            className="mt-3 grid shrink-0 gap-2"
            style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}
          >
            {stats.map((stat, index) => (
              <div
                key={stat.label}
                className={
                  stat.emphasis
                    ? "relative min-w-0 overflow-hidden rounded-[6px] border border-[#6B5FCF] bg-[#f5f3ff] px-2.5 py-2 shadow-sm ring-1 ring-[#6B5FCF]/20"
                    : "relative min-w-0 overflow-hidden rounded-[6px] border border-[#e6e8ee] bg-white px-2.5 py-2"
                }
              >
                <span
                  className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${stat.emphasis ? "from-[#6B5FCF] to-indigo-400" : STAT_BARS[index % STAT_BARS.length]}`}
                />
                <p className={stat.emphasis ? "text-[11px] font-bold uppercase tracking-wide leading-tight text-[#6B5FCF]" : "text-[11px] leading-tight text-gray-500"}>
                  {stat.label}
                </p>
                <p
                  className={`mt-0.5 truncate text-[15px] font-semibold tabular-nums leading-snug ${stat.emphasis ? "font-bold text-[#3d3480]" : "text-gray-900"}`}
                  title={stat.value}
                >
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          <div
            ref={frameRef}
            className={roomy ? `depth-graph-frame relative mt-3 w-full ${forExport ? "shrink-0" : "min-h-[280px] flex-1"}` : "relative mt-3 w-full"}
            style={forExport && exportFrameH > 0 ? { height: exportFrameH } : roomy ? undefined : { height: layout.h }}
          >
            {box.w > 0 && box.h > 0 && (
            <svg
              viewBox={`0 0 ${VB.w} ${VB.h}`}
              width="100%"
              height={VB.h}
              className={roomy ? "absolute inset-0 block h-full w-full" : "block"}
              role="img"
              aria-label="Trench depth against distance"
              data-export-chart="true"
              style={{ fontFamily: "inherit" }}
            >
              <defs>
                <clipPath id={`clip-${uid}`}>
                  <rect x={PAD.l} y={PAD.t} width={plotW} height={plotH} rx="10" />
                </clipPath>
                <linearGradient id={`ground-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#d5dced" />
                  <stop offset="55%" stopColor="#e6e9f3" />
                  <stop offset="100%" stopColor="#f3f4f8" />
                </linearGradient>
              </defs>
              <rect x={PAD.l} y={PAD.t} width={plotW} height={plotH} rx="10" fill="#ffffff" stroke="#e6e8ee" />
              <g clipPath={`url(#clip-${uid})`}>
                {ground && <path d={ground} fill={`url(#ground-${uid})`} />}
                {yTicks.map((tick) => {
                  if (Math.abs(tick - yDomain.min) < 1e-6 || Math.abs(tick - yDomain.max) < 1e-6) return null;
                  if (showSurface && Math.abs(tick) < 1e-6) return null;
                  const y = yOf(tick);
                  return <line key={`y-${tick}`} x1={PAD.l} x2={PAD.l + plotW} y1={y} y2={y} stroke="#d5dbe8" />;
                })}
                {showSurface && <line x1={PAD.l} x2={PAD.l + plotW} y1={yOf(0)} y2={yOf(0)} stroke="#b7bdcc" strokeWidth={1.25} />}
                {linePts.length > 1 && (
                  <path d={line} fill="none" stroke="#6B5FCF" strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" strokeOpacity={0.12} />
                )}
                {linePts.length > 1 && (
                  <path d={line} fill="none" stroke="#ffffff" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
                )}
                {linePts.length > 1 && (
                  <path d={line} fill="none" stroke="#6B5FCF" strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" />
                )}
                {active && (
                  <g pointerEvents="none">
                    <line
                      x1={xOf(active.distance)}
                      x2={xOf(active.distance)}
                      y1={PAD.t}
                      y2={plotBottom}
                      stroke={KIND[active.kind].color}
                      strokeDasharray="2 3"
                      strokeOpacity={0.45}
                    />
                    <line
                      x1={PAD.l}
                      x2={xOf(active.distance)}
                      y1={yOf(active.depth)}
                      y2={yOf(active.depth)}
                      stroke={KIND[active.kind].color}
                      strokeDasharray="2 3"
                      strokeOpacity={0.35}
                    />
                  </g>
                )}
                {shown.map((point, index) => {
                  const on = activeIndex === index;
                  const terminus = point.kind === "start" || point.kind === "end";
                  const radius = on ? 4.5 : point.kind === "sample" ? 2.4 : terminus ? 3.75 : 3.25;
                  return (
                    <circle
                      key={point.key}
                      cx={xOf(point.distance)}
                      cy={yOf(point.depth)}
                      r={radius}
                      fill={KIND[point.kind].color}
                      stroke="#fff"
                      strokeWidth={1.5}
                      pointerEvents="none"
                    />
                  );
                })}
                {active && (
                  <circle
                    cx={xOf(active.distance)}
                    cy={yOf(active.depth)}
                    r={9}
                    fill="none"
                    stroke={KIND[active.kind].color}
                    strokeOpacity={0.35}
                    strokeWidth={1.5}
                    pointerEvents="none"
                  />
                )}
              </g>
              {showSurface && (
                <text x={PAD.l + plotW - 8} y={yOf(0) + 12} textAnchor="end" fontSize="10" fill="#9ca3af">
                  surface
                </text>
              )}
              {yTicks.map((tick) => (
                <text key={`yl-${tick}`} x={PAD.l - 6} y={yOf(tick)} textAnchor="end" dominantBaseline="middle" fontSize="10" fill="#9ca3af">
                  {axisLabel(tick)}
                </text>
              ))}
              {xTicks.map((tick) => (
                <text
                  key={`xl-${tick}`}
                  x={xOf(tick)}
                  y={plotBottom + 14}
                  textAnchor={Math.abs(tick - xDomain.min) < 1e-6 ? "start" : Math.abs(tick - xDomain.max) < 1e-6 ? "end" : "middle"}
                  fontSize="10"
                  fill="#9ca3af"
                >
                  {axisLabel(tick)}
                </text>
              ))}
              <text x={PAD.l + plotW / 2} y={plotBottom + 28} textAnchor="middle" fontSize="10" fill="#9ca3af">
                Distance from start (m)
              </text>
              {depthTag && yOf(depthTag.depth) >= PAD.t && yOf(depthTag.depth) <= plotBottom && (
                <g pointerEvents="none">
                  <rect x={tagX} y={tagY} width={tagW} height={tagH} rx="4" fill="#ffffff" stroke="#e6e8ee" />
                  <text x={tagX + tagW / 2} y={tagY + tagH / 2} textAnchor="middle" dominantBaseline="middle" fontSize="10" fontWeight={600} fill="#3d3480">
                    {formatMeters(depthTag.depth)}
                  </text>
                </g>
              )}
              {drag && dragRight > dragLeft && dragBottom > dragTop && (
                <rect
                  x={dragLeft}
                  y={dragTop}
                  width={dragRight - dragLeft}
                  height={dragBottom - dragTop}
                  fill="#6B5FCF"
                  fillOpacity={0.12}
                  stroke="#6B5FCF"
                  strokeDasharray="4 3"
                  pointerEvents="none"
                />
              )}
              <rect
                x={PAD.l}
                y={PAD.t}
                width={Math.max(plotW, 0)}
                height={Math.max(plotH, 0)}
                fill="transparent"
                style={{ cursor: drag || hover == null ? "crosshair" : "pointer" }}
                onPointerDown={onPlotDown}
                onPointerMove={onPlotMove}
                onPointerUp={onPlotUp}
                onPointerLeave={() => {
                  if (!dragRef.current) setHover(null);
                }}
                onDoubleClick={() => {
                  if (view) clearRange();
                }}
              />
            </svg>
            )}
            {box.w > 0 && box.h > 0 && active && (
              <div
                className="pointer-events-none absolute z-10 w-max max-w-[200px] overflow-hidden rounded-[8px] border border-[#e6e8ee] bg-white text-[11px] shadow-[0_10px_28px_rgba(17,24,39,0.12)]"
                style={{
                  left: `${Math.min(82, Math.max(18, (xOf(active.distance) / VB.w) * 100))}%`,
                  top: `${(yOf(active.depth) / VB.h) * 100}%`,
                  transform: `translate(-50%, ${yOf(active.depth) < 78 ? "12px" : "calc(-100% - 12px)"})`,
                }}
              >
                <div className="flex">
                  <span className="w-1 shrink-0" style={{ background: KIND[active.kind].color }} />
                  <div className="px-2.5 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: KIND[active.kind].color }} />
                      <p className="font-semibold text-gray-900">{KIND[active.kind].label}</p>
                    </div>
                    {active.name !== KIND[active.kind].label && (
                      <p className="mt-0.5 max-w-[160px] truncate text-gray-500" title={active.name}>{active.name}</p>
                    )}
                    <div className="mt-1.5 space-y-0.5">
                      <p className="flex items-center justify-between gap-4">
                        <span className="text-gray-400">Depth</span>
                        <span className="font-semibold tabular-nums text-gray-900">{formatMeters(active.depth)}</span>
                      </p>
                      <p className="flex items-center justify-between gap-4">
                        <span className="text-gray-400">Distance</span>
                        <span className="font-medium tabular-nums text-gray-700">{formatMeters(active.distance)}</span>
                      </p>
                      {active.span != null && (
                        <p className="flex items-center justify-between gap-4">
                          <span className="text-gray-400">Gap</span>
                          <span className="font-medium tabular-nums text-gray-700">{formatMeters(active.span)}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {estimated && (
            <p className="mt-2 text-[11px] leading-relaxed text-amber-700">
              Some spans had no coordinates, so those gaps are spaced from the recorded length.
            </p>
          )}

          {!forExport && (
          <div className="mt-3 shrink-0 overflow-hidden rounded-[6px] border border-[#eef0f3] bg-white">
            <button
              type="button"
              aria-expanded={stationsOpen}
              onClick={() => setStationsOpen((open) => !open)}
              className="flex w-full items-center justify-between gap-2 bg-[#fafafb] px-2.5 py-2 text-left"
            >
              <span className="text-[11px] font-semibold text-gray-700">
                Stations
                <span className="ml-1.5 font-medium text-gray-400">{shown.length}</span>
                {(range || chunkStep > 0) && <span className="ml-1.5 font-medium text-[#6B5FCF]">in view</span>}
              </span>
              <svg
                className={`h-4 w-4 shrink-0 text-gray-400 transition-transform ${stationsOpen ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {stationsOpen && (
            <div className="max-lg:overflow-x-auto">
            <div className="grid grid-cols-[88px_minmax(0,1fr)_68px_58px_minmax(96px,1fr)] gap-2 border-t border-[#eef0f3] bg-[#fafafb] px-2.5 py-2 text-[10px] font-semibold uppercase tracking-wide text-gray-400 max-lg:min-w-[620px]">
              <span>Point</span>
              <span>Name</span>
              <span className="text-right" title="Distance from the trench start">Distance</span>
              <span className="text-right" title="Distance from the previous point">Gap</span>
              <span className="text-right">Depth</span>
            </div>
            {shown.length === 0 ? (
              <p className="border-t border-[#eef0f3] px-2.5 py-4 text-center text-xs text-gray-500">No points in this stretch.</p>
            ) : (
            <ul className="depth-stations-list max-h-56 divide-y divide-[#f3f4f6] overflow-y-auto border-t border-[#eef0f3] max-lg:min-w-[620px]">
              {shown.map((point, index) => {
                const on = activeIndex === index;
                const isDeepest = point.key === deepest?.key;
                const share = depthPeak > 0 ? (point.depth / depthPeak) * 100 : 0;
                return (
                  <li
                    key={point.key}
                    className={`grid cursor-pointer grid-cols-[88px_minmax(0,1fr)_68px_58px_minmax(96px,1fr)] items-center gap-2 px-2.5 py-2 text-xs transition-colors ${on ? "bg-[#f6f5ff] shadow-[inset_2px_0_0_#6B5FCF]" : "hover:bg-[#fafafa]"}`}
                    onMouseEnter={() => setHover(index)}
                    onMouseLeave={() => setHover(null)}
                    onClick={() => togglePin(index)}
                  >
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <span className="w-4 shrink-0 text-[10px] tabular-nums text-gray-300">{index + 1}</span>
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                        style={{ backgroundColor: `${KIND[point.kind].color}14`, color: KIND[point.kind].color }}
                      >
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: KIND[point.kind].color }} />
                        {KIND[point.kind].label}
                      </span>
                    </span>
                    <span className="truncate text-gray-800" title={point.name}>{point.name}</span>
                    <span className="text-right tabular-nums text-gray-500">{formatMeters(point.distance)}</span>
                    <span className="text-right tabular-nums text-gray-500">{point.span == null ? "—" : formatMeters(point.span)}</span>
                    <span className="flex min-w-0 items-center justify-end gap-2">
                      <span className="h-1 min-w-[2.25rem] flex-1 overflow-hidden rounded-full bg-[#e8eaf1]">
                        <span
                          className="block h-full rounded-full"
                          style={{ width: `${share}%`, background: isDeepest ? "#6B5FCF" : KIND[point.kind].color }}
                        />
                      </span>
                      <span className={`w-[52px] shrink-0 text-right font-semibold tabular-nums ${isDeepest ? "text-[#3d3480]" : "text-gray-900"}`}>
                        {formatMeters(point.depth)}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
            )}
            </div>
            )}
          </div>
          )}
        </>
      )}
    </section>
  );
}
