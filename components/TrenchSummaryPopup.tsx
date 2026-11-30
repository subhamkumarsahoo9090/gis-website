import { MapPopupCard } from "./MapPopupCard";
import { formatWhen } from "@/utils/formatDate";
import { accuracyText } from "@/lib/coord";

interface TrenchSummaryPopupProps {
  trench: any;
  onMoreClick?: (trench: any) => void;
  pitType?: 'start' | 'end';
}

const TrenchSummaryPopup = ({ trench, onMoreClick, pitType }: TrenchSummaryPopupProps) => {
  const rows: Array<[string, string]> = [
    ["Length", `${trench.trenchLength || 0}m`],
    ["Accuracy", accuracyText(trench.accuracy, trench.startPit?.accuracy)],
    ["Width", `${trench.trenchWidth || 0}m`],
    ["Height", `${trench.trenchHeight || 0}m`],
    ["Type", trench.trenchType || "N/A"],
    ["Service", trench.trenchServiceType || "N/A"],
    ["Ducts", String(trench.numberOfDucts || 0)],
    ["Start", trench.startPit?.name || "N/A"],
    ["End", trench.endPit?.name || "N/A"],
    ["OFC", trench.isOFC ? "Yes" : "No"],
    ["Acquired", trench.isAcquire ? "Yes" : "No"],
    ["Updated", formatWhen(trench.updatedAt || Date.now())],
  ];

  return (
    <MapPopupCard
      title={trench.name || "Trench"}
      tag="TRENCH"
      rows={rows}
      onView={onMoreClick ? () => {
        if (pitType === "start") onMoreClick(trench.startPit);
        else if (pitType === "end") onMoreClick(trench.endPit);
        else onMoreClick(trench);
      } : undefined}
    />
  );
};

export default TrenchSummaryPopup;
