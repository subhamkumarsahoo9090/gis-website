"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { MediaGallery } from "./MediaGallery";
import { StoredRecord } from "./StoredRecord";

export interface AssetView {
  title: string;
  tag: string;
  subtitle: string;
  rows: Array<[string, string]>;
  cards: Array<[string, string]>;
  latitude?: number;
  longitude?: number;
  record: Record<string, unknown>;
  exclude: string[];
  images?: string[];
  videos?: string[];
}

const text = (value: unknown, suffix = "") =>
  value == null || value === "" ? "—" : `${value}${suffix}`;

/** Popup rows and drawer content for one map record. */
export function describeAsset(kind: string, item: any): AssetView {
  const located =
    Number.isFinite(item.latitude) && Number.isFinite(item.longitude)
      ? { latitude: item.latitude as number, longitude: item.longitude as number }
      : {};
  const common = {
    record: item as Record<string, unknown>,
    images: item.images as string[] | undefined,
    videos: item.videos as string[] | undefined,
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
        ],
        cards: [
          ["Height", text(item.height, " m")],
          ["Roadside", text(item.roadside)],
          ["Road Offset", text(item.roadoffset, " m")],
          ["Accuracy", text(item.accuracy, " m")],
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
        ],
        cards: [
          ["Depth", text(item.depth, " m")],
          ["Roadside", text(item.roadside)],
          ["Road Offset", text(item.roadoffset, " m")],
          ["Accuracy", text(item.accuracy, " m")],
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
          ["Accuracy", text(item.accuracy, " m")],
        ],
        cards: [
          ["Layer", text(item.layerName)],
          ["Classification", text(item.classification)],
          ["Category", text(item.category)],
          ["Accuracy", text(item.accuracy, " m")],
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
          ["Indicator No", text(item.indicatorNumber)],
          ["Indicator Type", text(item.indicatorType)],
          ["Splitter Type", text(item.splitterType)],
        ] as Array<[string, string]>).filter(([, value]) => value !== "—"),
        cards: ([
          ["Accuracy", text(item.accuracy, " m")],
          ["Indicator No", text(item.indicatorNumber)],
          ["Indicator Type", text(item.indicatorType)],
          ["Splitter Type", text(item.splitterType)],
        ] as Array<[string, string]>).filter(([, value]) => value !== "—"),
        exclude: ["assetType", "indicatorNumber", "indicatorType", "splitterType", "accuracy", "latitude", "longitude"],
      };
  }
}

export function AssetSummaryPopup({ view, onMore }: { view: AssetView; onMore: () => void }) {
  const rows: Array<[string, string]> = [...view.rows];
  if (view.latitude != null && view.longitude != null) {
    rows.unshift(["Coordinates", `${view.latitude.toFixed(6)}, ${view.longitude.toFixed(6)}`]);
  }
  if (view.images?.length) rows.push(["Images", String(view.images.length)]);
  if (view.videos?.length) rows.push(["Videos", String(view.videos.length)]);

  return (
    <div className="w-[250px] bg-white text-left [&_p]:m-0">
      <div className="mb-2 px-2.5 py-2 bg-[#f4f2fc] border border-[#e6e8ee] rounded-[6px] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-gray-900 truncate leading-tight">{view.title}</div>
          <div className="text-[11px] text-gray-500 leading-tight mt-0.5">{view.subtitle}</div>
        </div>
        <span className="shrink-0 text-[11px] font-semibold text-white bg-[#6B5FCF] px-2 py-0.5 rounded-[6px]">{view.tag}</span>
      </div>
      <div className="border border-[#e6e8ee] rounded-[6px] overflow-hidden">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3 px-2.5 py-1.5 border-b border-[#eef0f3] last:border-0">
            <span className="text-[11px] text-gray-500 shrink-0">{label}</span>
            <span className="text-xs font-medium text-gray-900 text-right truncate">{value}</span>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={onMore}
        className="mt-2 w-full h-8 px-2 text-sm font-semibold text-white bg-[#6B5FCF] rounded-[6px] hover:bg-[#5D4FBF]"
      >
        View Detail
      </button>
    </div>
  );
}

export function AssetDetailDrawer({ view, onClose }: { view: AssetView; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const hasCoords = view.latitude != null && view.longitude != null;
  const coords = hasCoords ? `${view.latitude!.toFixed(6)}, ${view.longitude!.toFixed(6)}` : "";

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
    <div className="fixed inset-x-0 bottom-0 z-[2000]" style={{ top: 88 }}>
      <button
        type="button"
        aria-label="Close details"
        className="absolute top-0 bottom-0 right-0 bg-slate-900/40"
        style={{ left: "var(--sidebar-w, 0px)" }}
        onClick={onClose}
      />
      <div className="absolute top-0 right-0 h-full bg-white border-l border-[#e6e8ee] shadow-xl flex flex-col" style={{ width: "40vw" }}>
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
            <div className="grid grid-cols-2 gap-2">
              {view.cards.map(([label, value]) => (
                <div key={label} className="rounded-[6px] border border-[#e6e8ee] bg-white px-3 py-2.5">
                  <p className="text-[11px] text-gray-500">{label}</p>
                  <p className="text-sm font-semibold text-gray-900 truncate" title={value}>{value}</p>
                </div>
              ))}
            </div>
          )}

          {hasCoords && (
            <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-[6px] border border-[#e6e8ee] bg-[#f7f6fe]">
              <span className="text-sm font-mono text-gray-800">
                <span className="text-gray-400">Lat</span> {view.latitude!.toFixed(6)}{" "}
                <span className="text-gray-400 ml-2">Lng</span> {view.longitude!.toFixed(6)}
              </span>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={copyCoords} className="h-7 px-2 inline-flex items-center gap-1 text-xs font-medium text-gray-700 bg-white border border-[#e6e8ee] rounded-[6px] hover:bg-gray-50">
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </button>
                <a
                  href={`https://www.google.com/maps?q=${view.latitude},${view.longitude}`}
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
      </div>
    </div>
  );
}
