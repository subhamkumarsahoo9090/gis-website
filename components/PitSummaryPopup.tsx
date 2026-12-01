import { MapPopupCard } from "./MapPopupCard";
import { formatWhen } from '@/utils/formatDate';
import { accuracyText, coordPair } from '@/lib/coord';

interface PitSummaryPopupProps {
  pit: any;
  onMoreClick: (pit: any) => void;
  caption?: string;
}

export function PitSummaryPopup({ pit, onMoreClick, caption }: PitSummaryPopupProps) {
  const rows: Array<[string, string]> = [
    ["Coordinates", coordPair(pit)],
    ["Depth", `${pit.depth || 0}m`],
    ["Offset", `${pit.roadoffset || 0}m`],
    ["Accuracy", accuracyText(pit.accuracy)],
    ["Man Hole", pit.isManHole ? "Yes" : "No"],
    ["Coupler", pit.isCoupler ? "Yes" : "No"],
  ];
  if (pit.images?.length > 0) rows.push(["Images", String(pit.images.length)]);
  if (pit.videos?.length > 0) rows.push(["Videos", String(pit.videos.length)]);
  rows.push(["Updated", formatWhen(pit.updatedAt || Date.now())]);

  return (
    <MapPopupCard
      title={pit.name}
      tag="PIT"
      caption={caption}
      captionTone={caption === "Trench End" ? "alert" : caption ? "ok" : undefined}
      rows={rows}
      onView={() => onMoreClick(pit)}
    />
  );
}
