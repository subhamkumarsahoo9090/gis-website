"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import type { Rack } from "@/services/rack.service";
import { MediaGallery } from "./MediaGallery";
import { StoredRecord } from "./StoredRecord";
import { SpecCards } from "./DetailBits";
import { DetailActionBar } from "./RecordDownloadButton";
import { collectMedia } from "@/lib/media";
import { coordPair, fullDecimal, latText, lngText } from "@/lib/coord";

interface RackDetailModalProps {
  rack: Rack;
  onClose: () => void;
}

function SectionTitle({ title }: { title: string }) {
  return (
    <h3 className="flex items-center gap-2 font-bold text-lg text-gray-800">
      <span className="w-1 h-5 rounded-full bg-gradient-to-b from-[#6B5FCF] to-sky-400" />
      {title}
    </h3>
  );
}

export function RackDetailModal({ rack, onClose }: RackDetailModalProps) {
  const [copied, setCopied] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, []);
  const coords = coordPair(rack);

  const copyCoords = async () => {
    try {
      await navigator.clipboard.writeText(coords);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const createdBy =
    rack.createdBy && typeof rack.createdBy === "object"
      ? [rack.createdBy.name, rack.createdBy.role].filter(Boolean).join(" · ")
      : "";

  const cards = [
    { label: "Rack Type", value: rack.rackType },
    { label: "Created By", value: createdBy || "—" },
    { label: "Accuracy", value: fullDecimal(rack.accuracy, "m") || "—" },
  ];

  return (
    <div className="fixed inset-0 z-[2000]">
      <button
        type="button"
        aria-label="Close details"
        className="absolute inset-0 bg-slate-900/35 backdrop-blur-sm rack-backdrop"
        onClick={onClose}
      />
      <div
        className="absolute right-0 bottom-0 z-10 bg-white border-l border-[#e6e8ee] shadow-2xl flex flex-col rack-drawer outline-none"
        style={{ top: 0, width: "40vw" }}
        tabIndex={-1}
        ref={panelRef}
      >
        <style>{`
          @keyframes rack-drawer-in { from { transform: translateX(100%); } to { transform: translateX(0); } }
          .rack-drawer { animation: rack-drawer-in 0.28s ease-out; }
          @keyframes rack-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
          .rack-backdrop { animation: rack-backdrop-in 0.28s ease-out; }
        `}</style>
        <div className="h-1 bg-gradient-to-r from-[#6B5FCF] via-indigo-500 to-sky-400" />
        <div className="px-4 py-3 border-b border-[#eef0f3] bg-gradient-to-b from-[#f5f3ff] to-white">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-gray-900 truncate">{rack.rackType} Rack</h2>
                <span className="shrink-0 px-2 py-0.5 rounded-[6px] text-[10px] font-semibold uppercase tracking-wide bg-[#6B5FCF]/10 text-[#6B5FCF]">
                  Rack
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5 truncate">View rack type, location and media</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 text-gray-500 hover:text-gray-800 p-1.5 rounded-[6px] hover:bg-white hover:shadow-sm hover:rotate-90 transition-all duration-200"
              aria-label="Close"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          <SpecCards items={cards} />

          <div className="space-y-3">
            <SectionTitle title="Location Details" />
            <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-[6px] border border-[#e6e8ee] bg-[#f7f6fe]">
              <span className="min-w-0 break-all font-mono text-[12px] leading-snug text-gray-800">
                <span className="text-gray-400">Lat</span> {latText(rack)}{" "}
                <span className="text-gray-400 ml-2">Long</span> {lngText(rack)}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={copyCoords}
                  className="h-7 px-2 inline-flex items-center gap-1 text-xs font-medium text-gray-700 bg-white border border-[#e6e8ee] rounded-[6px] hover:bg-gray-50"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? "Copied" : "Copy"}
                </button>
                <a
                  href={`https://www.google.com/maps?q=${latText(rack, "")},${lngText(rack, "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="h-7 px-2 inline-flex items-center gap-1 text-xs font-semibold text-white bg-[#6B5FCF] rounded-[6px] hover:bg-[#5D4FBF]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Map
                </a>
              </div>
            </div>
          </div>

          <StoredRecord
            data={rack as unknown as Record<string, unknown>}
            exclude={["rackType", "accuracy", "createdBy", "latitude", "longitude"]}
          />

          <MediaGallery images={collectMedia(rack).images} videos={collectMedia(rack).videos} title={`${rack.rackType} rack media`} />
        </div>
        <DetailActionBar record={rack} fileName={`rack-${rack.rackType || rack._id || "export"}`} />
      </div>
    </div>
  );
}
