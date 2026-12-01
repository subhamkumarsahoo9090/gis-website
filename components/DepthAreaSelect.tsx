"use client";

import { useEffect, useRef, useState } from "react";
import { Rectangle, useMap } from "react-leaflet";
import type { LatLng } from "leaflet";
import { overlapMeters, type MapArea } from "@/lib/depthArea";

type Line = { id: string; coords: [number, number][] };

export function DepthAreaSelect({
  active,
  lines,
  onPick,
  onEmpty,
}: {
  active: boolean;
  lines: Line[];
  onPick: (trenchId: string, area: MapArea) => void;
  onEmpty: () => void;
}) {
  const map = useMap();
  const [box, setBox] = useState<MapArea | null>(null);
  const linesRef = useRef(lines);
  const onPickRef = useRef(onPick);
  const onEmptyRef = useRef(onEmpty);
  linesRef.current = lines;
  onPickRef.current = onPick;
  onEmptyRef.current = onEmpty;

  useEffect(() => {
    if (!active) {
      setBox(null);
      return;
    }
    map.dragging.disable();
    const container = map.getContainer();
    const cursor = container.style.cursor;
    container.style.cursor = "crosshair";
    let origin: { x: number; y: number; latlng: LatLng } | null = null;

    const areaBetween = (start: LatLng, end: LatLng): MapArea => ({
      south: Math.min(start.lat, end.lat),
      north: Math.max(start.lat, end.lat),
      west: Math.min(start.lng, end.lng),
      east: Math.max(start.lng, end.lng),
    });

    const down = (event: PointerEvent) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      origin = { x: event.clientX, y: event.clientY, latlng: map.mouseEventToLatLng(event) };
      setBox(null);
    };
    const move = (event: PointerEvent) => {
      if (!origin) return;
      setBox(areaBetween(origin.latlng, map.mouseEventToLatLng(event)));
    };
    const up = (event: PointerEvent) => {
      if (!origin) return;
      const start = origin;
      origin = null;
      if (Math.abs(event.clientX - start.x) < 12 || Math.abs(event.clientY - start.y) < 12) {
        setBox(null);
        return;
      }
      const area = areaBetween(start.latlng, map.mouseEventToLatLng(event));
      setBox(area);
      const best = linesRef.current.reduce<{ id: string; meters: number } | null>((chosen, line) => {
        const meters = overlapMeters(line.coords, area);
        if (meters > 0.5 && (!chosen || meters > chosen.meters)) return { id: line.id, meters };
        return chosen;
      }, null);
      if (!best) {
        onEmptyRef.current();
        return;
      }
      onPickRef.current(best.id, area);
    };

    container.addEventListener("pointerdown", down, true);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      map.dragging.enable();
      container.style.cursor = cursor;
      container.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [active, map]);

  if (!box) return null;
  return (
    <Rectangle
      bounds={[
        [box.south, box.west],
        [box.north, box.east],
      ]}
      pathOptions={{ color: "#6B5FCF", weight: 2, fillColor: "#6B5FCF", fillOpacity: 0.16, dashArray: "6 4" }}
      interactive={false}
    />
  );
}
