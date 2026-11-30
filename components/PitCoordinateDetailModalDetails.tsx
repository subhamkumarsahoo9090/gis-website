"use client";

import { useState } from "react";
import { MediaGallery } from "./MediaGallery";
import { StoredRecord } from "./StoredRecord";
import { SectionTitle, SpecCards, UploadDropzone } from "./DetailBits";
import { collectMedia } from "@/lib/media";
import { coordPair, latText, lngText } from "@/lib/coord";

interface PitCoordinateDetailModalDetailsProps {
  pitCoordinate: any;
  activeImageIndex: number;
  setActiveImageIndex: React.Dispatch<React.SetStateAction<number>>;
  trenchInfo: any;
  isLoadingTrench: boolean;
  newImages: File[];
  newVideos: File[];
  handleImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleVideoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleUploadMedia: () => void;
}

export function PitCoordinateDetailModalDetails({
  pitCoordinate,
  trenchInfo,
  isLoadingTrench,
  newImages,
  newVideos,
  handleImageUpload,
  handleVideoUpload,
  handleUploadMedia,
}: PitCoordinateDetailModalDetailsProps) {
  const [copied, setCopied] = useState(false);
  const media = collectMedia(pitCoordinate);
  const hasCoords = pitCoordinate.latitude != null && pitCoordinate.longitude != null;
  const trench = trenchInfo || pitCoordinate.trenchPicked;

  const handleCopyCoords = async () => {
    try {
      await navigator.clipboard.writeText(coordPair(pitCoordinate));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const specs = [
    { label: "Depth", value: `${pitCoordinate.depth || 0}m` },
    { label: "Road Offset", value: `${pitCoordinate.roadoffset || 0}m` },
    { label: "Roadside", value: pitCoordinate.roadside || "N/A" },
    {
      label: "Accuracy",
      value: pitCoordinate.accuracy != null && pitCoordinate.accuracy !== "" ? `${pitCoordinate.accuracy}m` : "N/A",
    },
  ];

  return (
    <div className="space-y-5">
      <SpecCards items={specs} />

      <div className="space-y-3">
        <SectionTitle title="Location Details" />
        <div className="rounded-[6px] border border-[#e6e8ee] bg-gradient-to-r from-[#f5f3ff] to-[#f0f9ff] px-3 py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0 truncate font-mono text-sm text-gray-800">
              <span className="text-gray-500">Lat</span> {latText(pitCoordinate)}
              <span className="text-gray-500 ml-3">Long</span> {lngText(pitCoordinate)}
            </div>
            {hasCoords && (
              <div className="shrink-0 flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleCopyCoords}
                  className="h-7 px-2 inline-flex items-center gap-1 rounded-[6px] bg-white/80 border border-[#e6e8ee] text-[11px] font-medium text-gray-700 hover:bg-white hover:text-[#6B5FCF] transition-colors"
                >
                  {copied ? "Copied" : "Copy"}
                </button>
                <a
                  href={`https://www.google.com/maps?q=${latText(pitCoordinate, "")},${lngText(pitCoordinate, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-7 px-2 inline-flex items-center gap-1 rounded-[6px] bg-[#6B5FCF] text-[11px] font-medium text-white hover:bg-[#5a4fbf] transition-colors"
                >
                  Map
                </a>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <SectionTitle title="Trench" />
        {isLoadingTrench ? (
          <div className="rounded-[6px] border border-[#e6e8ee] bg-[#f6f7f9] p-4 animate-pulse space-y-2">
            <div className="h-4 bg-gray-200 rounded w-2/3" />
            <div className="h-3 bg-gray-200 rounded w-1/2" />
          </div>
        ) : trench ? (
          <div className="bg-white border border-[#e6e8ee] rounded-[6px] overflow-hidden">
            <div className="px-3 py-3 border-b border-[#eef0f3] bg-gradient-to-r from-[#faf9ff] to-[#f5f7ff]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B5FCF]">Assigned trench</p>
              <p className="text-base font-semibold text-gray-900 mt-0.5 truncate">{trench.name || "N/A"}</p>
            </div>
            <div className="grid grid-cols-2 divide-x divide-[#eef0f3]">
              {[
                ["Type", trench.trenchType || "N/A"],
                ["Length", trench.trenchLength != null ? `${trench.trenchLength}m` : "N/A"],
              ].map(([label, value]) => (
                <div key={label} className="px-3 py-2.5 min-w-0">
                  <p className="text-[11px] text-gray-500">{label}</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5 truncate">{value}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-[6px] border border-[#e6e8ee] bg-[#f6f7f9] px-3 py-3">
            <p className="text-sm font-semibold text-gray-800">No trench assigned</p>
            <p className="text-xs text-gray-500 mt-0.5">This depth point is not linked to a trench</p>
          </div>
        )}
      </div>

      {(pitCoordinate.prevCoordinate || pitCoordinate.nextCoordinate) && (
        <div className="space-y-3">
          <SectionTitle title="Connections" />
          <div className="grid grid-cols-2 gap-2">
            {[
              ["Previous", pitCoordinate.prevCoordinate?.name],
              ["Next", pitCoordinate.nextCoordinate?.name],
            ]
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={label} className="rounded-[6px] border border-[#e6e8ee] bg-white px-3 py-2.5">
                  <p className="text-[11px] text-gray-500">{label}</p>
                  <p className="text-sm font-semibold text-gray-900 truncate mt-0.5">{value}</p>
                </div>
              ))}
          </div>
        </div>
      )}

      <StoredRecord
        data={pitCoordinate}
        exclude={[
          "name",
          "depth",
          "roadoffset",
          "roadside",
          "latitude",
          "longitude",
          "accuracy",
          "trenchPicked",
          "prevCoordinate",
          "nextCoordinate",
        ]}
      />

      <UploadDropzone
        newImages={newImages}
        newVideos={newVideos}
        onImages={handleImageUpload}
        onVideos={handleVideoUpload}
        onUpload={handleUploadMedia}
      />

      <MediaGallery
        images={media.images}
        videos={media.videos}
        title={pitCoordinate.name ? `${pitCoordinate.name} media` : "Depth media"}
      />
    </div>
  );
}
