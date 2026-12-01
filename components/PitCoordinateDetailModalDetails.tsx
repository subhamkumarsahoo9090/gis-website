"use client";

import { useState } from "react";
import { MediaGallery } from "./MediaGallery";
import { StoredRecord } from "./StoredRecord";
import { DetailGrid, SectionTitle, SpecCards, UploadDropzone } from "./DetailBits";
import { collectMedia } from "@/lib/media";
import { coordPair, fullDecimal, latText, lngText } from "@/lib/coord";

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
      value: fullDecimal(pitCoordinate.accuracy, "m") || "N/A",
    },
  ];

  return (
    <div className="space-y-5">
      <SpecCards items={specs} />

      <div className="space-y-3">
        <SectionTitle title="Location Details" />
        <div className="rounded-[6px] border border-[#e6e8ee] bg-gradient-to-r from-[#f5f3ff] to-[#f0f9ff] px-3 py-2.5">
          <div className="flex items-center gap-3">
            <div className="flex-1 min-w-0 break-all font-mono text-[12px] leading-snug text-gray-800">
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

      <section className="space-y-1.5">
        <h3 className="text-[13px] font-semibold text-gray-800">Trench</h3>
        {isLoadingTrench ? (
          <div className="h-14 animate-pulse rounded-lg border border-gray-200 bg-[#f6f7f9]" />
        ) : (
          <DetailGrid
            columns={3}
            items={[
              { label: "Name", value: trench?.name || "Not assigned" },
              { label: "Type", value: trench?.trenchType || "N/A" },
              { label: "Length", value: trench?.trenchLength != null ? `${trench.trenchLength}m` : "N/A" },
            ]}
          />
        )}
      </section>

      {(pitCoordinate.prevCoordinate?.name || pitCoordinate.nextCoordinate?.name) && (
        <section className="space-y-1.5">
          <h3 className="text-[13px] font-semibold text-gray-800">Connections</h3>
          <DetailGrid
            columns={2}
            items={[
              { label: "Previous", value: pitCoordinate.prevCoordinate?.name || "N/A" },
              { label: "Next", value: pitCoordinate.nextCoordinate?.name || "N/A" },
            ].filter((item) => item.value !== "N/A")}
          />
        </section>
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
