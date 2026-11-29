"use client";

import { ReactNode } from "react";
import { Marker, Polyline, Popup } from "react-leaflet";
import L from "leaflet";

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

const located = (item: any) => Number.isFinite(item?.latitude) && Number.isFinite(item?.longitude);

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
      {items.filter(located).map((item) => (
        <Marker key={item._id} position={[item.latitude, item.longitude]} icon={icon} {...remember(kind, item._id)}>
          <Popup maxWidth={320}>{popup(item)}</Popup>
        </Marker>
      ))}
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
        const start = span.startPole;
        const end = span.endPole;
        if (!located(start) || !located(end)) return null;
        return (
          <Polyline
            key={span._id}
            positions={[[start.latitude, start.longitude], [end.latitude, end.longitude]]}
            pathOptions={{ color: "#5d4037", weight: 4, opacity: 0.9 }}
            {...remember(kind, span._id)}
          >
            <Popup maxWidth={320}>{popup(span)}</Popup>
          </Polyline>
        );
      })}
    </>
  );
}
