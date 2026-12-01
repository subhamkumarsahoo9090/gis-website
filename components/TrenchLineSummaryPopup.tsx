import { MapPopupCard } from "./MapPopupCard";
import { formatWhen } from "@/utils/formatDate";
import { accuracyText } from "@/lib/coord";

interface TrenchLineSummaryPopupProps {
  trench: any;
  onMoreClick?: (trench: any) => void;
  onGraph?: (trench: any) => void;
}

const TrenchLineSummaryPopup = ({ trench, onMoreClick, onGraph }: TrenchLineSummaryPopupProps) => {
  const rows: Array<[string, string]> = [
    ["Height", `${trench.trenchHeight || 0}m`],
    ["Width", `${trench.trenchWidth || 0}m`],
    ["Length", `${trench.trenchLength || 0}m`],
    ["Accuracy", accuracyText(trench.accuracy, trench.startPit?.accuracy)],
    ["Ducts", String(trench.numberOfDucts || 0)],
    ["Strata", trench.strataType || "N/A"],
    ["Type", trench.trenchType || "N/A"],
    ["Start", trench.startPit?.name || "N/A"],
    ["End", trench.endPit?.name || "N/A"],
  ];
  if (trench.images?.length) rows.push(["Images", String(trench.images.length)]);
  if (trench.videos?.length) rows.push(["Videos", String(trench.videos.length)]);
  if (trench.status) rows.push(["Status", trench.status]);
  rows.push(["Updated", formatWhen(trench?.createdAt || Date.now())]);

  return (
    <MapPopupCard
      title={trench.name || "Trench"}
      tag="TRENCH"
      rows={rows}
      onView={onMoreClick ? () => onMoreClick(trench) : undefined}
      onGraph={onGraph ? () => onGraph(trench) : undefined}
    />
  );
};

export default TrenchLineSummaryPopup;
