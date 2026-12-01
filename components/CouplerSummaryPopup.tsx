import { MapPopupCard } from "./MapPopupCard";
import { formatWhen } from '@/utils/formatDate';
import { accuracyText, coordPair } from '@/lib/coord';

interface CouplerSummaryPopupProps {
  coupler: any;
  onMoreClick?: (coupler: any) => void;
}

const CouplerSummaryPopup = ({ coupler, onMoreClick }: CouplerSummaryPopupProps) => {
  const pit = coupler?.pit;
  const rows: Array<[string, string]> = [
    ["Coordinates", coordPair(pit, "N/A")],
    ["Depth", `${coupler?.depth || 0}m`],
    ["Type", coupler?.couplerType || "N/A"],
    ["Make / size", coupler?.makeAndSize || "N/A"],
    ["Center dist.", `${coupler?.centerLineDistance || 0}m`],
    ["Roadside", coupler?.roadside || "N/A"],
    ["Landmark", coupler?.nearestLandmark || "N/A"],
    ["Accuracy", accuracyText(coupler?.accuracy, pit?.accuracy)],
  ];
  if (coupler?.images?.length) rows.push(["Images", String(coupler.images.length)]);
  if (coupler?.videos?.length) rows.push(["Videos", String(coupler.videos.length)]);
  rows.push(["Updated", formatWhen(coupler?.updatedAt || Date.now())]);

  return (
    <MapPopupCard
      title={pit?.name ? `Coupler – ${pit.name}` : "Coupler"}
      tag="COUPLER"
      rows={rows}
      onView={onMoreClick ? () => onMoreClick(coupler) : undefined}
    />
  );
};

export default CouplerSummaryPopup;
