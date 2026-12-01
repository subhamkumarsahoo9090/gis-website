import { MapPopupCard } from "./MapPopupCard";
import { formatWhen } from '@/utils/formatDate';
import { accuracyText, coordPair } from '@/lib/coord';

interface ManholeSummaryPopupProps {
  manhole: any;
  onMoreClick?: (manhole: any) => void;
}

const ManholeSummaryPopup = ({ manhole, onMoreClick }: ManholeSummaryPopupProps) => {
  const pit = manhole?.pit;
  const rows: Array<[string, string]> = [
    ["Coordinates", coordPair(pit, "N/A")],
    ["Depth", `${manhole?.depth || 0}m`],
    ["Accuracy", accuracyText(manhole?.accuracy, pit?.accuracy)],
    ["Roadside", manhole?.roadside || "N/A"],
    ["Center dist.", `${manhole?.centreLineDistance || 0}m`],
    ["Type of pit", manhole?.typeOfPit || "N/A"],
    ["Size", manhole?.sizeOfPit || "N/A"],
    ["Landmark", manhole?.nearestLandmark || "N/A"],
  ];
  if (manhole?.images?.length) rows.push(["Images", String(manhole.images.length)]);
  if (manhole?.videos?.length) rows.push(["Videos", String(manhole.videos.length)]);
  rows.push(["Updated", formatWhen(manhole?.updatedAt || Date.now())]);

  return (
    <MapPopupCard
      title={pit?.name ? `Manhole – ${pit.name}` : "Manhole"}
      tag="MANHOLE"
      rows={rows}
      onView={onMoreClick ? () => onMoreClick(manhole) : undefined}
    />
  );
};

export default ManholeSummaryPopup;
