"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { MediaGallery } from "./MediaGallery";
import { StoredRecord } from "./StoredRecord";
import { SpecCards } from "./DetailBits";
import { DetailActionBar } from "./RecordDownloadButton";
import { MapPopupCard } from "./MapPopupCard";
import { collectMedia } from "@/lib/media";
import { coordPair, fullDecimal, latText, lngText, markerPosition } from "@/lib/coord";

export interface AssetView {
  title: string;
  tag: string;
  subtitle: string;
  rows: Array<[string, string]>;
  cards: Array<[string, string]>;
  latitude?: number;
  longitude?: number;
  latitudeExact?: string;
  longitudeExact?: string;
  record: Record<string, unknown>;
  exclude: string[];
  images?: string[];
  videos?: string[];
}

const text = (value: unknown, suffix = "") =>
  value == null || value === "" ? "—" : `${value}${suffix}`;

/** Popup rows and drawer content for one map record. */
export function describeAsset(kind: string, item: any): AssetView {
  const position = markerPosition(item);
  const located = position
    ? {
        latitude: position[0],
        longitude: position[1],
        latitudeExact: item.latitudeExact as string | undefined,
        longitudeExact: item.longitudeExact as string | undefined,
      }
    : {};
  const media = collectMedia(item);
  const common = {
    record: item as Record<string, unknown>,
    images: media.images,
    videos: media.videos,
    ...located,
  };

  switch (kind) {
    case "pole":
      return {
        ...common,
        title: item.name || "Pole",
        tag: "POLE",
        subtitle: "View pole specifications, location and media",
        rows: [
          ["Height", text(item.height, " m")],
          ["Roadside", text(item.roadside)],
          ["Road offset", text(item.roadoffset, " m")],
          ["Accuracy", fullDecimal(item.accuracy, "m") || "N/A"],
        ],
        cards: [
          ["Height", text(item.height, " m")],
          ["Road Offset", text(item.roadoffset, " m")],
          ["Roadside", text(item.roadside)],
          ["Accuracy", fullDecimal(item.accuracy, "m") || "—"],
        ],
        exclude: ["name", "height", "roadside", "roadoffset", "accuracy", "latitude", "longitude"],
      };
    case "span":
      return {
        ...common,
        latitude: undefined,
        longitude: undefined,
        title: item.name || "Span",
        tag: "SPAN",
        subtitle: "View span specifications and media",
        rows: [
          ["From", text(item.startPole?.name)],
          ["To", text(item.endPole?.name)],
          ["Length", text(item.trenchLength, " m")],
          ["Accuracy", fullDecimal(item.accuracy ?? item.startPole?.accuracy, "m") || "N/A"],
        ],
        cards: [
          ["Span Name", text(item.spanName)],
          ["Length", text(item.trenchLength, " m")],
          ["Type", text(item.trenchType)],
          ["Ownership", text(item.ownershipType)],
        ],
        exclude: ["name", "spanName", "trenchLength", "trenchType", "ownershipType"],
      };
    case "fdpa":
      return {
        ...common,
        title: item.pole?.name ? `FDP · ${item.pole.name}` : "FDP",
        tag: "FDP",
        subtitle: "View FDP specifications and media",
        rows: [
          ["Type", text(item.typeOfManhole)],
          ["Size", text(item.sizeOfManhole)],
          ["Depth", text(item.depth, " m")],
        ],
        cards: [
          ["Type", text(item.typeOfManhole)],
          ["Size", text(item.sizeOfManhole)],
          ["Depth", text(item.depth, " m")],
          ["Roadside", text(item.roadside)],
        ],
        exclude: ["typeOfManhole", "sizeOfManhole", "depth", "roadside", "pole", "latitude", "longitude"],
      };
    case "depthPoint":
      return {
        ...common,
        title: item.name || "Depth point",
        tag: "DEPTH",
        subtitle: "View depth point measurements and media",
        rows: [
          ["Depth", text(item.depth, " m")],
          ["Roadside", text(item.roadside)],
          ["Road offset", text(item.roadoffset, " m")],
          ["Accuracy", fullDecimal(item.accuracy, "m") || "N/A"],
        ],
        cards: [
          ["Depth", text(item.depth, " m")],
          ["Road Offset", text(item.roadoffset, " m")],
          ["Roadside", text(item.roadside)],
          ["Accuracy", fullDecimal(item.accuracy, "m") || "—"],
        ],
        exclude: ["name", "depth", "roadside", "roadoffset", "accuracy", "latitude", "longitude"],
      };
    case "landbase":
      return {
        ...common,
        title: item.name || "Landbase",
        tag: String(item.layerName || "Landbase").toUpperCase(),
        subtitle: "View landbase point and media",
        rows: [
          ["Layer", text(item.layerName)],
          ["Classification", text(item.classification)],
          ["Accuracy", fullDecimal(item.accuracy, "m") || "—"],
        ],
        cards: [
          ["Layer", text(item.layerName)],
          ["Classification", text(item.classification)],
          ["Category", text(item.category)],
          ["Accuracy", fullDecimal(item.accuracy, "m") || "—"],
        ],
        exclude: ["name", "layerName", "classification", "category", "subCategory", "accuracy", "latitude", "longitude", "geometryType"],
      };
    default:
      return {
        ...common,
        title: item.assetType || "Asset",
        tag: String(item.assetType || "Asset").toUpperCase(),
        subtitle: "View location and media",
        rows: ([
          ["Type", text(item.pointType)],
          ["Indicator No", text(item.indicatorNumber)],
          ["Indicator Type", text(item.indicatorType)],
          ["Splitter Type", text(item.splitterType)],
          ["Accuracy", fullDecimal(item.accuracy, "m") || "N/A"],
        ] as Array<[string, string]>).filter(([, value]) => value !== "—"),
        cards: ([
          ["Type", text(item.pointType)],
          ["Indicator No", text(item.indicatorNumber)],
          ["Indicator Type", text(item.indicatorType)],
          ["Splitter Type", text(item.splitterType)],
          ["Accuracy", fullDecimal(item.accuracy, "m") || "—"],
        ] as Array<[string, string]>).filter(([, value]) => value !== "—"),
        exclude: ["assetType", "pointType", "name", "indicatorNumber", "indicatorType", "splitterType", "accuracy", "latitude", "longitude"],
      };
  }
}

export function AssetSummaryPopup({ view, onMore }: { view: AssetView; onMore: () => void }) {
  const rows: Array<[string, string]> = [...view.rows];
  if (view.latitude != null && view.longitude != null) {
    rows.unshift(["Coordinates", coordPair(view)]);
  }
  if (view.images?.length) rows.push(["Images", String(view.images.length)]);
  if (view.videos?.length) rows.push(["Videos", String(view.videos.length)]);

  return (
    <MapPopupCard
      title={view.title}
      tag={view.tag}
      caption={view.subtitle}
      rows={rows}
      onView={onMore}
    />
  );
}

export function AssetDetailDrawer({ view, onClose }: { view: AssetView; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, []);
  const hasCoords = view.latitude != null && view.longitude != null;
  const coords = hasCoords ? coordPair(view) : "";

  const copyCoords = async () => {
    try {
      await navigator.clipboard.writeText(coords);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[2000]">
      <button
        type="button"
        aria-label="Close details"
        className="absolute inset-0 bg-slate-900/35 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        className="asset-drawer absolute right-0 bottom-0 z-10 bg-white border-l border-[#e6e8ee] shadow-2xl flex flex-col outline-none"
        style={{ top: 0, width: "40vw" }}
        tabIndex={-1}
        ref={panelRef}
      >
        <div className="h-1 bg-gradient-to-r from-[#6B5FCF] via-indigo-500 to-sky-400" />
        <div className="px-4 py-3 border-b border-[#eef0f3] bg-gradient-to-b from-[#f5f3ff] to-white">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-gray-900 truncate">{view.title}</h2>
                <span className="shrink-0 px-2 py-0.5 rounded-[6px] text-[10px] font-semibold uppercase tracking-wide bg-[#6B5FCF]/10 text-[#6B5FCF]">
                  {view.tag}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5 truncate">{view.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 text-gray-500 hover:text-gray-800 p-1.5 rounded-[6px] hover:bg-white hover:shadow-sm transition-all duration-200"
              aria-label="Close"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {view.cards.length > 0 && (
            <SpecCards items={view.cards.map(([label, value]) => ({ label, value }))} />
          )}

          {hasCoords && (
            <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-[6px] border border-[#e6e8ee] bg-[#f7f6fe]">
              <span className="min-w-0 break-all font-mono text-[12px] leading-snug text-gray-800">
                <span className="text-gray-400">Lat</span> {latText(view)}{" "}
                <span className="text-gray-400 ml-2">Long</span> {lngText(view)}
              </span>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={copyCoords} className="h-7 px-2 inline-flex items-center gap-1 text-xs font-medium text-gray-700 bg-white border border-[#e6e8ee] rounded-[6px] hover:bg-gray-50">
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </button>
                <a
                  href={`https://www.google.com/maps?q=${latText(view, "")},${lngText(view, "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="h-7 px-2 inline-flex items-center gap-1 text-xs font-semibold text-white bg-[#6B5FCF] rounded-[6px] hover:bg-[#5D4FBF]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Map
                </a>
              </div>
            </div>
          )}

          <StoredRecord data={view.record} exclude={view.exclude} />
          <MediaGallery images={view.images} videos={view.videos} title={`${view.title} media`} />
        </div>
        <DetailActionBar record={view.record} fileName={`${view.tag}-${view.title || "export"}`} />
      </div>
    </div>
  );
}
