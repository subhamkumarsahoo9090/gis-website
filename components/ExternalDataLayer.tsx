"use client";

import { CircleMarker, Polygon, Polyline, Popup, Tooltip, useMap } from "react-leaflet";
import { useEffect, useRef } from "react";
import { useExternalData, type ExternalFile } from "@/lib/externalData";
import type { KmlFeature } from "@/lib/kml";

function ringColor(hex: string) {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex || "")) return "#ffffff";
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
        paddingBottomRight: [390, 48],
        maxZoom: 16,
        animate: true,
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

function drawnPositions(feature: KmlFeature): [number, number][] {
  return (feature.positions || []).filter(
    (pair): pair is [number, number] =>
      Array.isArray(pair) && Number.isFinite(pair[0]) && Number.isFinite(pair[1])
  );
}

function Shape({ feature }: { feature: KmlFeature }) {
  const positions = drawnPositions(feature);
  if (feature.kind === "point" ? positions.length < 1 : positions.length < (feature.kind === "polygon" ? 3 : 2)) {
    return null;
  }
  const weight = feature.weight || 3;
  const details = (
    <>
      <Tooltip direction="top" opacity={1}>
        <span className="text-xs font-medium text-gray-900">{feature.name || "Imported shape"}</span>
      </Tooltip>
      <Popup maxWidth={280}>
        <FeaturePopup feature={feature} />
      </Popup>
    </>
  );
  const hover = {
    mouseover: (event: { target: { setStyle: (style: object) => void; bringToFront?: () => void } }) => {
      event.target.setStyle({ weight: weight + 3 });
      event.target.bringToFront?.();
    },
    mouseout: (event: { target: { setStyle: (style: object) => void } }) => {
      event.target.setStyle({ weight });
    },
  };
  if (feature.kind === "point") {
    return (
      <CircleMarker
        center={positions[0]}
        radius={feature.radius || 6}
        pathOptions={{
          color: ringColor(feature.color),
          weight: 2,
          fillColor: feature.color,
          fillOpacity: feature.fillOpacity || 1,
          opacity: 1,
        }}
        eventHandlers={hover}
      >
        {details}
      </CircleMarker>
    );
  }
  if (feature.kind === "polygon") {
    return (
      <Polygon
        positions={feature.holes.length ? [positions, ...feature.holes] : positions}
        pathOptions={{
          color: feature.color,
          weight,
          opacity: feature.opacity,
          fillColor: feature.fillColor,
          fillOpacity: feature.fillOpacity,
        }}
        eventHandlers={hover}
      >
        {details}
      </Polygon>
    );
  }
  return (
    <Polyline
      positions={positions}
      pathOptions={{
        color: feature.color,
        weight,
        opacity: feature.opacity,
        lineCap: "round",
        lineJoin: "round",
      }}
      eventHandlers={hover}
    >
      {details}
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
