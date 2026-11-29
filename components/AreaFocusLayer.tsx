"use client";

import { useEffect } from "react";
import { GeoJSON, Rectangle, useMap } from "react-leaflet";
import { useAuth } from "@/context/contextProvider";

const BOUNDARY_STYLE = {
  color: "#6B5FCF",
  weight: 2,
  dashArray: "6 4",
  fillColor: "#6B5FCF",
  fillOpacity: 0.06,
};

export function AreaFocusLayer() {
  const map = useMap();
  const { mapFocus } = useAuth();

  // Keep Leaflet's cached size in sync with the container (sidebar toggle, route change).
  useEffect(() => {
    const container = map.getContainer();
    const observer = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);

  // A long animated flyTo leaves unpainted regions on some Chrome/GPU setups,
  // so jump straight to the area instead.
  useEffect(() => {
    if (!mapFocus) return;
    let frame = 0;
    map.whenReady(() => {
      frame = requestAnimationFrame(() => {
        map.invalidateSize({ pan: false });
        map.fitBounds(mapFocus.bounds, { padding: [40, 40], animate: false });
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [map, mapFocus]);

  if (!mapFocus?.showBoundary) return null;

  const key = `${mapFocus.id}-${mapFocus.requestedAt}`;
  return mapFocus.geojson ? (
    <GeoJSON key={key} data={mapFocus.geojson} style={BOUNDARY_STYLE} interactive={false} />
  ) : (
    <Rectangle key={key} bounds={mapFocus.bounds} pathOptions={BOUNDARY_STYLE} interactive={false} />
  );
}
