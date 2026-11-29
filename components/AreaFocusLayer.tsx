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
    const observer = new ResizeObserver(() => {
      if (container.clientWidth < 80 || container.clientHeight < 80) return;
      map.invalidateSize({ pan: false });
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);

  // Jump to the area once the container has a real size. A saved camera from a
  // half-drawn map can sit far outside the boundary, so that view is replaced.
  useEffect(() => {
    if (!mapFocus) return;
    let frame = 0;
    let timer = 0;
    const place = () => {
      const container = map.getContainer();
      if (container.clientWidth < 80 || container.clientHeight < 80) return;
      map.invalidateSize({ pan: false });
      const [[south, west], [north, east]] = mapFocus.bounds;
      const center = map.getCenter();
      const inside =
        center.lat >= south && center.lat <= north && center.lng >= west && center.lng <= east;
      if (!mapFocus.restoreView || !inside) {
        map.fitBounds(mapFocus.bounds, { padding: [40, 40], animate: false });
      } else {
        map.setView(center, map.getZoom(), { animate: false });
      }
    };
    map.whenReady(() => {
      frame = requestAnimationFrame(place);
      timer = window.setTimeout(place, 200);
    });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [map, mapFocus]);

  if (!mapFocus?.showBoundary) return null;

  const key = `${mapFocus.id}-${mapFocus.requestedAt}`;
  return mapFocus.geojson ? (
    <GeoJSON key={key} data={mapFocus.geojson} style={BOUNDARY_STYLE} interactive={false} />
  ) : (
    <Rectangle key={key} bounds={mapFocus.bounds} pathOptions={BOUNDARY_STYLE} interactive={false} />
  );
}
