"use client";

import { useMemo, useState } from "react";
import { coordNumber, markerPosition } from "@/lib/coord";
import { refId } from "@/lib/refId";
import { SectionTitle } from "./DetailBits";

type Kind = "start" | "pit" | "end";

type ProfilePoint = {
  key: string;
  kind: Kind;
  name: string;
  depth: number;
  distance: number;
};

const KIND: Record<Kind, { label: string; color: string }> = {
  start: { label: "Start", color: "#16a34a" },
  pit: { label: "Pit", color: "#ff6b35" },
  end: { label: "End", color: "#dc2626" },
};

const VB = { w: 560, h: 240 };
const PAD = { l: 48, r: 16, t: 16, b: 28 };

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

function niceCeil(value: number) {
  if (!(value > 0)) return 1;
  const padded = value * 1.08;
  const exp = 10 ** Math.floor(Math.log10(padded));
  const frac = padded / exp;
  const nice = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 2.5 ? 2.5 : frac <= 5 ? 5 : 10;
  return nice * exp;
}

function tickLabel(value: number) {
  if (Math.abs(value) >= 100) return value.toFixed(0);
  if (Math.abs(value) >= 10) return value.toFixed(1);
  return value.toFixed(2);
}

function formatMeters(value: number) {
  if (!Number.isFinite(value)) return "—";
  const digits = Math.abs(value) >= 100 ? 1 : 2;
  return `${value.toFixed(digits)} m`;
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
}: {
  trench: any;
  pitCoordinates?: any[];
}) {
  const { points, estimated } = useMemo(
    () => buildProfile(trench, pitCoordinates),
    [trench, pitCoordinates]
  );
  const [hover, setHover] = useState<number | null>(null);

  const xMax = niceCeil(points.reduce((max, point) => Math.max(max, point.distance), 0));
  const yMax = niceCeil(points.reduce((max, point) => Math.max(max, point.depth), 0));
  const plotW = VB.w - PAD.l - PAD.r;
  const plotH = VB.h - PAD.t - PAD.b;
  const xOf = (distance: number) => PAD.l + (distance / xMax) * plotW;
  const yOf = (depth: number) => PAD.t + (depth / yMax) * plotH;
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  const line = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${xOf(point.distance).toFixed(2)} ${yOf(point.depth).toFixed(2)}`)
    .join(" ");
  const area =
    points.length > 1
      ? `${line} L ${xOf(points[points.length - 1].distance).toFixed(2)} ${yOf(0).toFixed(2)} L ${xOf(points[0].distance).toFixed(2)} ${yOf(0).toFixed(2)} Z`
      : "";
  const active = hover != null ? points[hover] : null;
  const pitCount = points.filter((point) => point.kind === "pit").length;
  const span = points.length ? points[points.length - 1].distance : 0;

  return (
    <section className="rounded-[6px] border border-[#e6e8ee] bg-white p-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <SectionTitle title="Depth profile" />
          <p className="mt-1 text-[11px] text-gray-500">
            Depth increases downward. Distance runs from the start pit through each pit to the end pit.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3 pt-0.5 text-[11px] text-gray-600">
          {(Object.keys(KIND) as Kind[]).map((kind) => (
            <span key={kind} className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full" style={{ background: KIND[kind].color }} />
              {KIND[kind].label}
            </span>
          ))}
        </div>
      </div>

      {points.length === 0 ? (
        <p className="mt-3 text-sm text-gray-500">This trench has no start pit, pits, or end pit to plot.</p>
      ) : (
        <>
          <div className="relative mt-2">
            <svg viewBox={`0 0 ${VB.w} ${VB.h}`} className="block h-auto w-full" role="img" aria-label="Trench depth against distance">
              {ticks.map((step) => {
                const y = yOf(yMax * step);
                const x = xOf(xMax * step);
                const xAnchor = step === 0 ? "start" : step === 1 ? "end" : "middle";
                return (
                  <g key={step}>
                    <line x1={PAD.l} x2={VB.w - PAD.r} y1={y} y2={y} stroke="#eef0f3" />
                    {step > 0 && <line x1={x} x2={x} y1={PAD.t} y2={PAD.t + plotH} stroke="#eef0f3" />}
                    <text x={PAD.l - 6} y={y + 3} textAnchor="end" fontSize="11" fill="#6b7280">
                      {tickLabel(yMax * step)}
                    </text>
                    <text x={x} y={VB.h - 8} textAnchor={xAnchor} fontSize="11" fill="#6b7280">
                      {tickLabel(xMax * step)}
                    </text>
                  </g>
                );
              })}
              <line x1={PAD.l} x2={PAD.l} y1={PAD.t} y2={PAD.t + plotH} stroke="#cbd5e1" />
              <line x1={PAD.l} x2={VB.w - PAD.r} y1={PAD.t + plotH} y2={PAD.t + plotH} stroke="#cbd5e1" />
              {area && <path d={area} fill="#6B5FCF" fillOpacity={0.12} />}
              {points.length > 1 && <path d={line} fill="none" stroke="#6B5FCF" strokeWidth={2.5} strokeLinejoin="round" />}
              {active && (
                <line
                  x1={xOf(active.distance)}
                  x2={xOf(active.distance)}
                  y1={PAD.t}
                  y2={PAD.t + plotH}
                  stroke="#6B5FCF"
                  strokeDasharray="3 3"
                  strokeOpacity={0.45}
                />
              )}
              {points.map((point, index) => (
                <g key={point.key} onMouseEnter={() => setHover(index)} onMouseLeave={() => setHover(null)}>
                  <circle cx={xOf(point.distance)} cy={yOf(point.depth)} r={12} fill="transparent" />
                  <circle
                    cx={xOf(point.distance)}
                    cy={yOf(point.depth)}
                    r={hover === index ? 6 : 4.5}
                    fill={KIND[point.kind].color}
                    stroke="#fff"
                    strokeWidth={1.5}
                  />
                </g>
              ))}
            </svg>
            {active && (
              <div
                className="pointer-events-none absolute z-10 w-max max-w-[180px] rounded-[6px] bg-gray-900 px-2 py-1.5 text-[11px] leading-snug text-white shadow-lg"
                style={{
                  left: `${Math.min(88, Math.max(12, (xOf(active.distance) / VB.w) * 100))}%`,
                  top: `${(yOf(active.depth) / VB.h) * 100}%`,
                  transform: `translate(-50%, ${yOf(active.depth) < 72 ? "8px" : "calc(-100% - 8px)"})`,
                }}
              >
                <p className="font-semibold">{KIND[active.kind].label} · {active.name}</p>
                <p>Depth {formatMeters(active.depth)}</p>
                <p>Distance {formatMeters(active.distance)}</p>
              </div>
            )}
          </div>
          <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-gray-500">
            <span>Depth (m), downward</span>
            <span>Distance from start (m)</span>
          </div>
          <p className="mt-1 text-[11px] text-gray-500">
            Surveyed {formatMeters(span)}
            {Number(trench?.trenchLength) > 0 ? ` · Recorded length ${formatMeters(Number(trench.trenchLength))}` : ""}
            {pitCount === 0 ? " · No pits between start and end" : ` · ${pitCount} pit${pitCount === 1 ? "" : "s"}`}
            {estimated ? " · Gaps without coordinates are spaced from the recorded length" : ""}
          </p>
          <div className="mt-2 overflow-hidden rounded-[6px] border border-[#eef0f3]">
            <div className="grid grid-cols-[88px_1fr_88px_72px] gap-2 bg-[#f6f7f9] px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
              <span>Point</span>
              <span>Name</span>
              <span className="text-right">Distance</span>
              <span className="text-right">Depth</span>
            </div>
            <ul className="max-h-40 overflow-y-auto">
              {points.map((point, index) => (
                <li
                  key={point.key}
                  className={`grid grid-cols-[88px_1fr_88px_72px] items-center gap-2 px-2 py-1.5 text-xs ${hover === index ? "bg-[#f5f3ff]" : ""}`}
                  onMouseEnter={() => setHover(index)}
                  onMouseLeave={() => setHover(null)}
                >
                  <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                    <span className="h-2 w-2 rounded-full" style={{ background: KIND[point.kind].color }} />
                    {KIND[point.kind].label}
                  </span>
                  <span className="truncate text-gray-800" title={point.name}>{point.name}</span>
                  <span className="text-right tabular-nums text-gray-600">{formatMeters(point.distance)}</span>
                  <span className="text-right tabular-nums font-medium text-gray-900">{formatMeters(point.depth)}</span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}
