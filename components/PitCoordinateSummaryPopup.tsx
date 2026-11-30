"use client";

import { MapPopupCard } from "./MapPopupCard";

import { formatWhen } from "@/utils/formatDate";
import { collectMedia } from "@/lib/media";
import { coordPair } from "@/lib/coord";

interface PitCoordinateSummaryPopupProps {
  pitCoordinate: any;
  onMoreClick: (pitCoordinate: any) => void;
}

export function PitCoordinateSummaryPopup({
  pitCoordinate,
  onMoreClick
}: PitCoordinateSummaryPopupProps) {
  const media = collectMedia(pitCoordinate);
  const rows: Array<[string, string]> = [
    ["Coordinates", coordPair(pitCoordinate)],
    ["Depth", `${pitCoordinate.depth || 0}m`],
    ["Offset", `${pitCoordinate.roadoffset || 0}m`],
    ["Roadside", pitCoordinate.roadside || "N/A"],
  ];
  if (pitCoordinate.trenchPicked?.name) rows.push(["Trench", pitCoordinate.trenchPicked.name]);
  if (media.images.length) rows.push(["Images", String(media.images.length)]);
  if (media.videos.length) rows.push(["Videos", String(media.videos.length)]);
  rows.push(["Updated", formatWhen(pitCoordinate.updatedAt || Date.now())]);

  return (
    <MapPopupCard
      title={pitCoordinate.name}
      tag="DEPTH"
      rows={rows}
      onView={() => onMoreClick(pitCoordinate)}
    />
  );
}

