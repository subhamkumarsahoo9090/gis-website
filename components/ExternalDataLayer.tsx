"use client";

import { CircleMarker, Polygon, Polyline, Popup, useMap } from "react-leaflet";
import { useEffect, useRef } from "react";
import { useExternalData, type ExternalFile } from "@/lib/externalData";
import type { KmlFeature } from "@/lib/kml";

function ringColor(hex: string) {
  const red = parseInt(hex.slice(1, 3), 16);
  const green = parseInt(hex.slice(3, 5), 16);
  const blue = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;
  return luminance > 0.82 ? "#1f2937" : "#ffffff";
}

function FlyToFile({ file, token }: { file: ExternalFile | undefined; token: number }) {
  const map = useMap();
  const seen = useRef(0);
  useEffect(() => {
    if (!file?.bounds || !token || seen.current === token) return;
    seen.current = token;
    const bounds = file.bounds;
    let attempts = 0;
    let timer = 0;
    const fit = () => {
      const size = map.getSize();
      if ((size.x < 50 || size.y < 50) && attempts < 8) {
        attempts += 1;
        timer = window.setTimeout(fit, 150);
        return;
      }
      map.invalidateSize();
      map.fitBounds(bounds, {
        paddingTopLeft: [36, 36],
        paddingBottomRight: [400, 48],
        maxZoom: 16,
        animate: false,
      });
    };
    map.whenReady(fit);
    return () => window.clearTimeout(timer);
  }, [file, token, map]);
  return null;
}

function FeaturePopup({ feature }: { feature: KmlFeature }) {
  return (
    <div className="min-w-[180px] max-w-[260px] text-xs">
      <div className="mb-1 flex items-center gap-2 font-semibold text-gray-900">
        <span className="inline-block h-2.5 w-2.5 rounded-full border border-black/10" style={{ background: feature.color }} />
        <span>{feature.name || "Imported shape"}</span>
      </div>
      {feature.attributes.length > 0 && (
        <table className="w-full border-separate border-spacing-y-0.5">
          <tbody>
            {feature.attributes.map((attribute, index) => (
              <tr key={`${attribute.label}-${index}`}>
                <td className="pr-2 align-top text-gray-500">{attribute.label}</td>
                <td className="break-all text-gray-900">{attribute.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function Shape({ feature }: { feature: KmlFeature }) {
  const popup = (
    <Popup maxWidth={280}>
      <FeaturePopup feature={feature} />
    </Popup>
  );
  if (feature.kind === "point") {
    return (
      <CircleMarker
        center={feature.positions[0]}
        radius={feature.radius || 6}
        pathOptions={{
          color: ringColor(feature.color),
          weight: 2,
          fillColor: feature.color,
          fillOpacity: feature.fillOpacity || 1,
          opacity: 1,
        }}
      >
        {popup}
      </CircleMarker>
    );
  }
  if (feature.kind === "polygon") {
    return (
      <Polygon
        positions={feature.holes.length ? [feature.positions, ...feature.holes] : feature.positions}
        pathOptions={{
          color: feature.color,
          weight: feature.weight,
          opacity: feature.opacity,
          fillColor: feature.fillColor,
          fillOpacity: feature.fillOpacity,
        }}
      >
        {popup}
      </Polygon>
    );
  }
  return (
    <Polyline
      positions={feature.positions}
      pathOptions={{
        color: feature.color,
        weight: feature.weight,
        opacity: feature.opacity,
        lineCap: "round",
        lineJoin: "round",
      }}
    >
      {popup}
    </Polyline>
  );
}

export function ExternalDataLayer() {
  const { files, focus } = useExternalData();
  const target = files.find((file) => file.id === focus?.id);
  return (
    <>
      <FlyToFile file={target} token={focus?.token ?? 0} />
      {files
        .filter((file) => file.visible)
        .flatMap((file) => file.features.map((feature) => <Shape key={feature.id} feature={feature} />))}
    </>
  );
}
