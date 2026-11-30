import { MapPopupCard } from "./MapPopupCard";
import type { Rack } from "@/services/rack.service";
import { formatWhen } from "@/utils/formatDate";
import { coordPair, fullDecimal } from "@/lib/coord";

interface RackSummaryPopupProps {
  rack: Rack;
  onMoreClick: (rack: Rack) => void;
}

export function RackSummaryPopup({ rack, onMoreClick }: RackSummaryPopupProps) {
  const rows: Array<[string, string]> = [
    ["Rack type", rack.rackType],
    ["Coordinates", coordPair(rack)],
  ];
  if (fullDecimal(rack.accuracy)) rows.push(["Accuracy", fullDecimal(rack.accuracy, "m")]);
  if (rack.images?.length) rows.push(["Images", String(rack.images.length)]);
  if (rack.videos?.length) rows.push(["Videos", String(rack.videos.length)]);
  rows.push(["Updated", formatWhen(rack.updatedAt || rack.createdAt)]);

  return (
    <MapPopupCard
      title={`${rack.rackType} Rack`}
      tag="RACK"
      caption="Network rack"
      rows={rows}
      onView={() => onMoreClick(rack)}
    />
  );
}

