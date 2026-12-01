"use client";

import { Marker, Polygon, Polyline, Popup, Tooltip, useMap } from "react-leaflet";
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { useExternalData, type ExternalFile } from "@/lib/externalData";
import type { KmlFeature, KmlIconAsset } from "@/lib/kml";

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

const pointIcons = new Map<string, L.Icon | L.DivIcon>();

function symbolEdge(zoom: number) {
  if (zoom < 13) return 10;
  if (zoom < 16) return 14;
  return 18;
}

function symbolSize(asset: KmlIconAsset, edge: number) {
  const longest = Math.max(asset.width, asset.height, 1);
  const fitted = Math.min(longest, edge);
  const factor = fitted / longest;
  return {
    width: Math.max(8, Math.round(asset.width * factor)),
    height: Math.max(8, Math.round(asset.height * factor)),
  };
}

const sharpUrls = new Map<string, string>();

function sharpen(asset: KmlIconAsset, edge: number): Promise<void> {
  const { width, height } = symbolSize(asset, edge);
  const key = `${asset.url}@${width}x${height}`;
  if (sharpUrls.has(key)) return Promise.resolve();
  const scale = Math.max(2, Math.ceil(window.devicePixelRatio || 1));
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width * scale;
      canvas.height = height * scale;
      const context = canvas.getContext("2d");
      if (!context) {
        sharpUrls.set(key, asset.url);
        resolve();
        return;
      }
      context.imageSmoothingEnabled = false;
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      sharpUrls.set(key, canvas.toDataURL("image/png"));
      resolve();
    };
    image.onerror = () => {
      sharpUrls.set(key, asset.url);
      resolve();
    };
    image.src = asset.url;
  });
}

function pointIcon(feature: KmlFeature, icons: Record<string, KmlIconAsset> | undefined, zoom: number) {
  const href = feature.iconHref || "";
  const asset = href ? icons?.[href] : undefined;
  if (asset?.url) {
    const { width, height } = symbolSize(asset, symbolEdge(zoom));
    const url = sharpUrls.get(`${asset.url}@${width}x${height}`) || asset.url;
    const key = `img:${width}x${height}:${url.length}:${url.slice(-32)}`;
    let icon = pointIcons.get(key);
    if (!icon) {
      icon = L.icon({
        iconUrl: url,
        className: "external-symbol",
        iconSize: [width, height],
        iconAnchor: [width / 2, height / 2],
        popupAnchor: [0, -height / 2],
      });
      pointIcons.set(key, icon);
    }
    return icon;
  }
  const radius = feature.radius || 6;
  const size = radius * 2 + 2;
  const key = `dot:${feature.color}:${size}`;
  let icon = pointIcons.get(key);
  if (!icon) {
    icon = L.divIcon({
      className: "external-point",
      html: `<span style="display:block;box-sizing:border-box;width:${size}px;height:${size}px;border-radius:999px;background:${feature.color};border:2px solid #fff;box-shadow:0 0 0 1px rgba(15,23,42,.55)"></span>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
      popupAnchor: [0, -radius],
    });
    pointIcons.set(key, icon);
  }
  return icon;
}

function Shape({ feature, icons, zoom }: { feature: KmlFeature; icons?: Record<string, KmlIconAsset>; zoom: number }) {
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
      <Marker position={positions[0]} icon={pointIcon(feature, icons, zoom)} keyboard={false} zIndexOffset={500}>
        {details}
      </Marker>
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

function useMapZoom() {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useEffect(() => {
    const update = () => setZoom(map.getZoom());
    map.on("zoomend", update);
    return () => {
      map.off("zoomend", update);
    };
  }, [map]);
  return zoom;
}

export function ExternalDataLayer() {
  const { files, focus } = useExternalData();
  const zoom = useMapZoom();
  const target = files.find((file) => file.id === focus?.id);
  const [, setSharpTick] = useState(0);
  useEffect(() => {
    const jobs: Promise<void>[] = [];
    const seen = new Set<string>();
    for (const file of files) {
      for (const asset of Object.values(file.icons || {})) {
        if (!asset?.url || seen.has(asset.url)) continue;
        seen.add(asset.url);
        for (const edge of [10, 14, 18]) jobs.push(sharpen(asset, edge));
      }
    }
    if (!jobs.length) return;
    let cancel = false;
    void Promise.all(jobs).then(() => {
      if (!cancel) setSharpTick((tick) => tick + 1);
    });
    return () => {
      cancel = true;
    };
  }, [files]);
  return (
    <>
      <FlyToFile file={target} token={focus?.token ?? 0} />
      {files
        .filter((file) => file.visible)
        .flatMap((file) => file.features.map((feature) => <Shape key={feature.id} feature={feature} icons={file.icons} zoom={zoom} />))}
    </>
  );
}
