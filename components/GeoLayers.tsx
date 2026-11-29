"use client";

import { ReactNode } from "react";
import { Marker, Polyline, Popup } from "react-leaflet";
import L from "leaflet";

const located = (item: any) => Number.isFinite(item?.latitude) && Number.isFinite(item?.longitude);

/** One marker per record, skipping records without coordinates. */
export function PointMarkers({
  items,
  icon,
  popup,
}: {
  items: any[];
  icon: L.Icon | L.DivIcon;
  popup: (item: any) => ReactNode;
}) {
  return (
    <>
      {items.filter(located).map((item) => (
        <Marker key={item._id} position={[item.latitude, item.longitude]} icon={icon}>
          <Popup maxWidth={320}>{popup(item)}</Popup>
        </Marker>
      ))}
    </>
  );
}

/** A span is the line between its two poles. */
export function SpanLines({
  spans,
  popup,
}: {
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
          >
            <Popup maxWidth={320}>{popup(span)}</Popup>
          </Polyline>
        );
      })}
    </>
  );
}
