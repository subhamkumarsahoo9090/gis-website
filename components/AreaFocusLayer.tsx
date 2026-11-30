"use client";

import { useEffect, useRef } from "react";
import { GeoJSON, Marker, Rectangle, useMap } from "react-leaflet";
import L from "leaflet";
import { useAuth } from "@/context/contextProvider";
import { MAP_HOME } from "@/lib/viewState";

const searchPin = L.divIcon({
  className: "search-pin",
  iconSize: [28, 36],
  iconAnchor: [14, 34],
  html: `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="36" viewBox="0 0 24 32" aria-hidden="true"><path d="M12 0C5.4 0 0 5.4 0 12c0 9 12 20 12 20s12-11 12-20C24 5.4 18.6 0 12 0z" fill="#e11d48"/><circle cx="12" cy="12" r="4.5" fill="#fff"/></svg>`,
});

const BOUNDARY_STYLE = {
  color: "#6B5FCF",
  weight: 2,
  dashArray: "6 4",
  fillColor: "#6B5FCF",
  fillOpacity: 0.06,
};

function flyHome(map: L.Map) {
  map.flyTo([MAP_HOME.lat, MAP_HOME.lng], MAP_HOME.zoom, { animate: true, duration: 0.6 });
}

export function AreaFocusLayer() {
  const map = useMap();
  const { mapFocus, mapHome } = useAuth();
  const searchWasOpen = useRef(false);
  const seenHome = useRef(mapHome);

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
    if (mapFocus?.ephemeral) searchWasOpen.current = true;
    const returnFromSearch = searchWasOpen.current && !mapFocus?.ephemeral;
    if (!mapFocus && !returnFromSearch) return;
    let frame = 0;
    let timer = 0;
    const place = () => {
      const container = map.getContainer();
      if (container.clientWidth < 80 || container.clientHeight < 80) return;
      map.invalidateSize({ pan: false });
      if (returnFromSearch && !mapFocus) {
        searchWasOpen.current = false;
        return;
      }
      if (!mapFocus) return;
      if (mapFocus.point) {
        const [[south, west], [north, east]] = mapFocus.bounds;
        const span = Math.max(Math.abs(north - south), Math.abs(east - west));
        const zoom = span < 0.08 ? 18 : span < 0.2 ? 15 : span < 0.8 ? 12 : span < 2 ? 9 : 7;
        map.flyTo(mapFocus.point, zoom, { animate: true, duration: 0.6 });
        return;
      }
      searchWasOpen.current = false;
      const [[south, west], [north, east]] = mapFocus.bounds;
      const center = map.getCenter();
      const inside =
        center.lat >= south && center.lat <= north && center.lng >= west && center.lng <= east;
      if (!mapFocus.restoreView || !inside) {
        map.fitBounds(mapFocus.bounds, { padding: [40, 40], animate: false });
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

  useEffect(() => {
    if (mapHome === seenHome.current) return;
    seenHome.current = mapHome;
    let frame = 0;
    const place = () => {
      const container = map.getContainer();
      if (container.clientWidth < 80 || container.clientHeight < 80) return;
      flyHome(map);
    };
    map.whenReady(() => {
      frame = requestAnimationFrame(place);
    });
    return () => cancelAnimationFrame(frame);
  }, [map, mapHome]);

  if (!mapFocus) return null;

  const key = `${mapFocus.id}-${mapFocus.requestedAt}`;
  const boundary = !mapFocus.showBoundary ? null : mapFocus.geojson ? (
    <GeoJSON key={key} data={mapFocus.geojson} style={BOUNDARY_STYLE} interactive={false} />
  ) : (
    <Rectangle key={key} bounds={mapFocus.bounds} pathOptions={BOUNDARY_STYLE} interactive={false} />
  );
  const pin = mapFocus.point ? (
    <Marker key={`${key}-pin`} position={mapFocus.point} icon={searchPin} interactive={false} zIndexOffset={1000} />
  ) : null;
  if (!boundary && !pin) return null;
  return (
    <>
      {boundary}
      {pin}
    </>
  );
}
