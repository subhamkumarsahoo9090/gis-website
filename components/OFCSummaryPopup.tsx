import { MapPopupCard } from "./MapPopupCard";
import { OFC } from "@/types/ofc";
import { formatWhen } from "@/utils/formatDate";
import { accuracyText } from "@/lib/coord";

interface OFCSummaryPopupProps {
  ofc: OFC;
  onMoreClick?: any;
  pointStatus: "start" | "end";
}

const OFCSummaryPopup = ({ ofc, onMoreClick, pointStatus }: OFCSummaryPopupProps) => {
  const rows: Array<[string, string]> = [
    ["Length", `${ofc.lengthOfOfcUsed || 0}m`],
    ["Accuracy", accuracyText(ofc.accuracy, pointStatus === "end" ? ofc.endManholePit?.accuracy : ofc.startManholePit?.accuracy)],
    ["Start reading", String(ofc.startReading || 0)],
    ["End reading", String(ofc.endReading || 0)],
    ["Type", ofc.typeOfOFC || "N/A"],
    ["Drum ID", ofc.drumId || "N/A"],
    ["From", ofc.startManholePit?.name || "N/A"],
    ["To", ofc.endManholePit?.name || "N/A"],
    ["Updated", formatWhen(ofc?.updatedAt || Date.now())],
  ];

  return (
    <MapPopupCard
      title={ofc.makeAndSize || "OFC Cable"}
      tag="OFC"
      caption={pointStatus === "start" ? "Start point" : "End point"}
      rows={rows}
      onView={onMoreClick ? () => onMoreClick(ofc, pointStatus) : undefined}
    />
  );
};

export default OFCSummaryPopup;
