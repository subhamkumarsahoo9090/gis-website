"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { coordNumber, markerPosition } from "@/lib/coord";
import { downloadCardPng } from "@/lib/downloadCardPng";
import { refId } from "@/lib/refId";
import { showErrorToast } from "@/utils/toast";
import { SectionTitle } from "./DetailBits";

type Kind = "start" | "pit" | "end";

type ProfilePoint = {
  key: string;
  kind: Kind;
  name: string;
  depth: number;
  distance: number;
};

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

function axisTicks(max: number, step: number) {
  const count = Math.max(1, Math.round(max / step));
  return Array.from({ length: count + 1 }, (_, index) => Number((step * index).toFixed(8)));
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

function downloadName(trench: { name?: string } | null | undefined) {
  const raw = String(trench?.name || "depth-profile")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return `${(raw || "depth-profile").slice(0, 80)} depth profile.png`;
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
    return {
      key: `${node.kind}-${id}-${index}`,
      kind: node.kind,
      name: displayName(node.kind, node.point),
      depth: depthOf(node.point),
      distance,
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

export function TrenchDepthGraph({
  trench,
  pitCoordinates = [],
  variant = "panel",
}: {
  trench: any;
  pitCoordinates?: any[];
  variant?: "panel" | "page";
}) {
  const uid = useId().replace(/:/g, "");
  const frameRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const savingRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const roomy = variant === "page";
  const layout = roomy ? PAGE : PANEL;
  const PAD = layout.pad;
  const chartH = roomy ? Math.max(box.h, 280) : layout.h;
  const VB = { w: Math.max(box.w, 320), h: chartH };
  const { points, estimated } = useMemo(
    () => buildProfile(trench, pitCoordinates),
    [trench, pitCoordinates]
  );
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
  const activeIndex = hover ?? pinned;

  const xScale = axisScale(points.reduce((max, point) => Math.max(max, point.distance), 0));
  const yScale = axisScale(points.reduce((max, point) => Math.max(max, point.depth), 0));
  const xMax = xScale.max;
  const yMax = yScale.max;
  const xTicks = axisTicks(xMax, xScale.step);
  const yTicks = axisTicks(yMax, yScale.step);
  const plotW = VB.w - PAD.l - PAD.r;
  const plotH = VB.h - PAD.t - PAD.b;
  const xOf = (distance: number) => PAD.l + (distance / xMax) * plotW;
  const yOf = (depth: number) => PAD.t + (depth / yMax) * plotH;

  const line = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${xOf(point.distance).toFixed(2)} ${yOf(point.depth).toFixed(2)}`)
    .join(" ");
  const plotBottom = PAD.t + plotH;
  const ground =
    points.length > 1
      ? `${line} L ${xOf(points[points.length - 1].distance).toFixed(2)} ${plotBottom.toFixed(2)} L ${xOf(points[0].distance).toFixed(2)} ${plotBottom.toFixed(2)} Z`
      : "";
  const active = activeIndex != null ? points[activeIndex] : null;
  const pitCount = points.filter((point) => point.kind === "pit").length;
  const span = points.length ? points[points.length - 1].distance : 0;
  const recorded = Number(trench?.trenchLength);
  const recordedOk = Number.isFinite(recorded) && recorded > 0;
  const deepest = points.reduce<ProfilePoint | null>((best, point) => (!best || point.depth > best.depth ? point : best), null);
  const deepestIndex = deepest ? points.findIndex((point) => point.key === deepest.key) : -1;
  const depthPeak = points.reduce((max, point) => Math.max(max, point.depth), 0);
  const depthTag = deepest && deepest.depth > 0 && activeIndex !== deepestIndex ? deepest : null;
  const tagW = 52;
  const tagH = 16;
  const tagX = depthTag
    ? Math.min(Math.max(xOf(depthTag.distance) - tagW / 2, PAD.l + 4), PAD.l + plotW - tagW - 4)
    : 0;
  const tagAbove = depthTag ? yOf(depthTag.depth) - tagH - 8 : 0;
  const tagY = depthTag ? (tagAbove >= PAD.t + 4 ? tagAbove : yOf(depthTag.depth) + 10) : 0;

  const stats = [
    { label: "Surveyed", value: formatMeters(span), emphasis: false },
    ...(recordedOk ? [{ label: "Recorded", value: formatMeters(recorded), emphasis: false }] : []),
    { label: pitCount === 1 ? "Pit" : "Pits", value: String(pitCount), emphasis: false },
    { label: "Deepest", value: deepest ? formatMeters(deepest.depth) : "—", emphasis: true },
  ];

  const focus = (index: number | null) => setHover(index);
  const togglePin = (index: number) => setPinned((current) => (current === index ? null : index));

  const download = () => {
    const card = cardRef.current;
    if (!card || savingRef.current) return;
    if (points.length > 0 && !card.querySelector("[data-export-chart='true']")) return;
    savingRef.current = true;
    const wasOpen = stationsOpen;
    const frameH = Math.round(frameRef.current?.getBoundingClientRect().height ?? 0);
    const closeExport = () => {
      flushSync(() => {
        setForExport(false);
        setExportFrameH(0);
        setStationsOpen(wasOpen);
      });
    };
    let job: Promise<void>;
    try {
      flushSync(() => {
        setSaving(true);
        setExportFrameH(frameH);
        setForExport(true);
        setStationsOpen(true);
      });
      const locked: Array<{ el: HTMLElement; css: string }> = [];
      let node: HTMLElement | null = card;
      for (let depth = 0; node && depth < 4; depth += 1, node = node.parentElement) {
        locked.push({ el: node, css: node.style.cssText });
        node.style.setProperty("height", "auto", "important");
        node.style.setProperty("max-height", "none", "important");
        node.style.setProperty("overflow", "visible", "important");
      }
      try {
        job = downloadCardPng(card, downloadName(trench));
      } finally {
        locked.forEach((item) => {
          item.el.style.cssText = item.css;
        });
      }
      closeExport();
    } catch (error) {
      console.error(error);
      showErrorToast("Could not download the graph.");
      closeExport();
      savingRef.current = false;
      setSaving(false);
      return;
    }
    job
      .catch((error) => {
        console.error(error);
        showErrorToast("Could not download the graph.");
      })
      .finally(() => {
        savingRef.current = false;
        setSaving(false);
      });
  };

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
            title="Download graph"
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
          {(Object.keys(KIND) as Kind[]).map((kind) => (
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
            style={roomy ? (forExport && exportFrameH > 0 ? { height: exportFrameH } : undefined) : { height: layout.h }}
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
                  if (tick <= 0 || tick >= yMax) return null;
                  const y = yOf(tick);
                  return <line key={`y-${tick}`} x1={PAD.l} x2={PAD.l + plotW} y1={y} y2={y} stroke="#d5dbe8" />;
                })}
                <line x1={PAD.l} x2={PAD.l + plotW} y1={yOf(0)} y2={yOf(0)} stroke="#b7bdcc" strokeWidth={1.25} />
                {points.length > 1 && (
                  <path d={line} fill="none" stroke="#6B5FCF" strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" strokeOpacity={0.12} />
                )}
                {points.length > 1 && (
                  <path d={line} fill="none" stroke="#ffffff" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
                )}
                {points.length > 1 && (
                  <path d={line} fill="none" stroke="#6B5FCF" strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" />
                )}
              </g>
              <text x={PAD.l + plotW - 8} y={yOf(0) + 12} textAnchor="end" fontSize="10" fill="#9ca3af">
                surface
              </text>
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
                  textAnchor={tick === 0 ? "start" : tick === xMax ? "end" : "middle"}
                  fontSize="10"
                  fill="#9ca3af"
                >
                  {axisLabel(tick)}
                </text>
              ))}
              <text x={PAD.l + plotW / 2} y={plotBottom + 28} textAnchor="middle" fontSize="10" fill="#9ca3af">
                Distance from start (m)
              </text>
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
              {points.map((point, index) => {
                const on = activeIndex === index;
                const terminus = point.kind !== "pit";
                return (
                  <g
                    key={point.key}
                    style={{ cursor: "pointer" }}
                    onMouseEnter={() => focus(index)}
                    onMouseLeave={() => focus(null)}
                    onClick={() => togglePin(index)}
                  >
                    <circle cx={xOf(point.distance)} cy={yOf(point.depth)} r={14} fill="transparent" />
                    <circle
                      cx={xOf(point.distance)}
                      cy={yOf(point.depth)}
                      r={on ? 4.5 : terminus ? 3.75 : 3.25}
                      fill={KIND[point.kind].color}
                      stroke="#fff"
                      strokeWidth={1.5}
                    />
                  </g>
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
              {depthTag && (
                <g pointerEvents="none">
                  <rect x={tagX} y={tagY} width={tagW} height={tagH} rx="4" fill="#ffffff" stroke="#e6e8ee" />
                  <text x={tagX + tagW / 2} y={tagY + tagH / 2} textAnchor="middle" dominantBaseline="middle" fontSize="10" fontWeight={600} fill="#3d3480">
                    {formatMeters(depthTag.depth)}
                  </text>
                </g>
              )}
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

          <div className={`mt-3 shrink-0 rounded-[6px] border border-[#eef0f3] bg-white ${forExport ? "overflow-visible" : "overflow-hidden"}`}>
            <button
              type="button"
              aria-expanded={stationsOpen}
              onClick={() => setStationsOpen((open) => !open)}
              className="flex w-full items-center justify-between gap-2 bg-[#fafafb] px-2.5 py-2 text-left"
            >
              <span className="text-[11px] font-semibold text-gray-700">
                Stations
                <span className="ml-1.5 font-medium text-gray-400">{points.length}</span>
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
            <div className="grid grid-cols-[92px_minmax(0,1fr)_70px_minmax(108px,1fr)] gap-2 border-t border-[#eef0f3] bg-[#fafafb] px-2.5 py-2 text-[10px] font-semibold uppercase tracking-wide text-gray-400 max-lg:min-w-[520px]">
              <span>Point</span>
              <span>Name</span>
              <span className="text-right">Distance</span>
              <span className="text-right">Depth</span>
            </div>
            <ul className={`depth-stations-list ${forExport ? "" : "max-h-56 overflow-y-auto"} divide-y divide-[#f3f4f6] border-t border-[#eef0f3] max-lg:min-w-[520px]`}>
              {points.map((point, index) => {
                const on = activeIndex === index;
                const isDeepest = point.key === deepest?.key;
                const share = depthPeak > 0 ? (point.depth / depthPeak) * 100 : 0;
                return (
                  <li
                    key={point.key}
                    className={`grid cursor-pointer grid-cols-[92px_minmax(0,1fr)_70px_minmax(108px,1fr)] items-center gap-2 px-2.5 py-2 text-xs transition-colors ${on ? "bg-[#f6f5ff] shadow-[inset_2px_0_0_#6B5FCF]" : "hover:bg-[#fafafa]"}`}
                    onMouseEnter={() => focus(index)}
                    onMouseLeave={() => focus(null)}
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
            </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
