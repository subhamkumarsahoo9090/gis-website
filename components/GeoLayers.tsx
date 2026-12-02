"use client";

import { ReactNode } from "react";
import { Marker, Polyline } from "react-leaflet";
import { InfoPopup } from "./InfoPopup";
import L from "leaflet";
import { markerPosition } from "@/lib/coord";

function remember(kind: string, id: string) {
  return {
    eventHandlers: {
      add: (event: L.LeafletEvent) => {
        const target = event.target as L.Layer & { options: Record<string, unknown> };
        target.options.gisKind = kind;
        target.options.gisId = id;
      },
    },
  };
}

/** One marker per record, skipping records without coordinates. */
export function PointMarkers({
  kind,
  items,
  icon,
  popup,
}: {
  kind: string;
  items: any[];
  icon: L.Icon | L.DivIcon;
  popup: (item: any) => ReactNode;
}) {
  return (
    <>
      {items.map((item) => {
        const position = markerPosition(item);
        if (!position) return null;
        return (
          <Marker key={item._id} position={position} icon={icon} {...remember(kind, item._id)}>
            <InfoPopup maxWidth={320}>{popup(item)}</InfoPopup>
          </Marker>
        );
      })}
    </>
  );
}

/** A span is the line between its two poles. */
export function SpanLines({
  kind,
  spans,
  popup,
}: {
  kind: string;
  spans: any[];
  popup: (span: any) => ReactNode;
}) {
  return (
    <>
      {spans.map((span) => {
        const start = markerPosition(span.startPole);
        const end = markerPosition(span.endPole);
        if (!start || !end) return null;
        return (
          <Polyline
            key={span._id}
            positions={[start, end]}
            pathOptions={{ color: "#5d4037", weight: 4, opacity: 0.9 }}
            {...remember(kind, span._id)}
          >
            <InfoPopup maxWidth={320}>{popup(span)}</InfoPopup>
          </Polyline>
        );
      })}
    </>
  );
}
