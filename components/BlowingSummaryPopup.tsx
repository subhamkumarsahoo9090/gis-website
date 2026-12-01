import { MapPopupCard } from "./MapPopupCard";
import { formatWhen } from '@/utils/formatDate';
import { accuracyText, coordPair } from '@/lib/coord';

interface BlowingSummaryPopupProps {
  blowingManhole: any;
  onMoreClick: (blowingManhole: any) => void;
}

export function BlowingSummaryPopup({ blowingManhole, onMoreClick }: BlowingSummaryPopupProps) {
  const rows: Array<[string, string]> = [
    ["Coordinates", coordPair(blowingManhole, "N/A")],
    ["Depth", `${blowingManhole.depth || 0}m`],
    ["Offset", `${blowingManhole.roadoffset || 0}m`],
    ["Accuracy", accuracyText(blowingManhole.accuracy)],
    ["Centre line", `${blowingManhole.centreLineDistance || 0}m`],
    ["Size", blowingManhole.sizeOfManhole || "N/A"],
    ["Type", blowingManhole.typeOfManhole || "N/A"],
    ["Roadside", blowingManhole.roadside || "N/A"],
  ];
  if (blowingManhole.landmarks?.length) rows.push(["Landmarks", String(blowingManhole.landmarks.length)]);
  if (blowingManhole.images?.length) rows.push(["Images", String(blowingManhole.images.length)]);
  if (blowingManhole.videos?.length) rows.push(["Videos", String(blowingManhole.videos.length)]);
  rows.push(["Updated", formatWhen(blowingManhole.updatedAt || Date.now())]);

  return (
    <MapPopupCard
      title={blowingManhole.name || "Blowing manhole"}
      tag="BLOWING"
      rows={rows}
      onView={() => onMoreClick(blowingManhole)}
    />
  );
}
