"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { withExactCoords } from "@/lib/coord";
import type { MapArea } from "@/lib/depthArea";
import { pitCoordinatesService } from "@/services/pitCoordinates.service";
import { trenchService } from "@/services/trench.service";
import { TrenchDepthGraph } from "./TrenchDepthGraph";

function unwrapRecord(body: any) {
  if (body?.data && typeof body.data === "object" && !Array.isArray(body.data)) return body.data;
  return body;
}

function normalizePits(items: any[]) {
  return items.map((item) => {
    const prev = item?.prevCoordinate && typeof item.prevCoordinate === "object" ? item.prevCoordinate : null;
    const next = item?.nextCoordinate && typeof item.nextCoordinate === "object" ? item.nextCoordinate : null;
    return {
      ...withExactCoords(item),
      prevCoordinate: prev ? withExactCoords(prev) : item?.prevCoordinate ?? null,
      nextCoordinate: next ? withExactCoords(next) : item?.nextCoordinate ?? null,
    };
  });
}

function areaFrom(params: { get: (key: string) => string | null }): MapArea | null {
  const south = Number(params.get("south"));
  const north = Number(params.get("north"));
  const west = Number(params.get("west"));
  const east = Number(params.get("east"));
  if (![south, north, west, east].every(Number.isFinite)) return null;
  const box = {
    south: Math.min(south, north),
    north: Math.max(south, north),
    west: Math.min(west, east),
    east: Math.max(west, east),
  };
  if (box.north - box.south < 1e-8 || box.east - box.west < 1e-8) return null;
  return box;
}

export function TrenchDepthView({ trenchId }: { trenchId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const area = useMemo(() => areaFrom(searchParams), [searchParams]);
  const [trench, setTrench] = useState<any>(null);
  const [pits, setPits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!trenchId) {
      setMissing(true);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setMissing(false);
    Promise.all([
      trenchService.getTrenchById(trenchId),
      pitCoordinatesService.getPitCoordinateByTrenchId(trenchId),
    ])
      .then(([trenchResponse, pitResponse]) => {
        if (cancelled) return;
        const record = unwrapRecord(trenchResponse.data);
        if (!record?._id) {
          setMissing(true);
          return;
        }
        setTrench({
          ...record,
          startPit: record.startPit ? withExactCoords(record.startPit) : record.startPit,
          endPit: record.endPit ? withExactCoords(record.endPit) : record.endPit,
        });
        const pitsBody = pitResponse.data?.data;
        setPits(Array.isArray(pitsBody) ? normalizePits(pitsBody) : []);
      })
      .catch(() => {
        if (!cancelled) setMissing(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [trenchId]);

  const ends = [trench?.startPit?.name, trench?.endPit?.name].filter(Boolean).join(" to ");

  return (
    <div className="depth-page flex h-full min-h-0 flex-1 flex-col bg-[#f6f7f9]">
      <div className="flex items-center justify-between gap-3 border-b border-[#e6e8ee] bg-white px-5 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[6px] border border-[#e6e8ee] bg-white px-2.5 text-sm font-medium text-gray-700 hover:bg-[#f6f7f9]"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Map
          </button>
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="truncate text-sm font-semibold text-gray-900">{trench?.name || "Depth profile"}</h1>
            <span className="shrink-0 rounded-[6px] bg-[#6B5FCF]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#6B5FCF]">
              Depth profile
            </span>
            <span className="max-sm:hidden truncate text-[11px] text-gray-500">
              {area ? "Map selection" : ends || "Trench cross-section"}
            </span>
          </div>
        </div>
      </div>

      <div className="depth-page-body flex min-h-0 flex-1 flex-col overflow-hidden p-4">
        {loading ? (
          <div className="flex h-64 items-center justify-center text-sm text-gray-500">Loading depth profile…</div>
        ) : missing || !trench ? (
          <div className="rounded-[6px] border border-[#e6e8ee] bg-white px-4 py-10 text-center text-sm text-gray-500">
            This trench could not be loaded.
          </div>
        ) : (
          <div className="depth-page-graph min-h-0 flex-1">
            <TrenchDepthGraph trench={trench} pitCoordinates={pits} variant="page" area={area} />
          </div>
        )}
      </div>
    </div>
  );
}
