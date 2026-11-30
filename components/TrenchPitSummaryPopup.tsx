import { MapPopupCard } from "./MapPopupCard";
import { formatWhen } from "@/utils/formatDate";
import { accuracyText, latText, lngText } from "@/lib/coord";

interface TrenchPitSummaryPopupProps {
  pit: any;
  onMoreClick?: (pit: any) => void;
}

const TrenchPitSummaryPopup = ({ pit, onMoreClick }: TrenchPitSummaryPopupProps) => {

  const rows: Array<[string, string]> = [
    ["Coordinates", `${latText(pit)} , ${lngText(pit)}`],
    ["Depth", `${pit.depth || 0}m`],
    ["Road offset", `${pit.roadoffset || 0}m`],
    ["Roadside", pit.roadside || "N/A"],
    ["Accuracy", accuracyText(pit.accuracy)],
    ["Updated", formatWhen(pit?.createdAt || Date.now())],
  ];

  return (
    <MapPopupCard
      title={pit?.name || "Pit"}
      tag="PIT"
      rows={rows}
      onView={onMoreClick ? () => onMoreClick(pit) : undefined}
    />
  );
};

export default TrenchPitSummaryPopup;
