import type { Rack } from "@/services/rack.service";
import { formatWhen } from "@/utils/formatDate";

interface RackSummaryPopupProps {
  rack: Rack;
  onMoreClick: (rack: Rack) => void;
}

export function RackSummaryPopup({ rack, onMoreClick }: RackSummaryPopupProps) {
  const rows: Array<[string, string]> = [
    ["Rack type", rack.rackType],
    ["Coordinates", `${rack.latitude.toFixed(6)}, ${rack.longitude.toFixed(6)}`],
  ];
  if (rack.accuracy != null) rows.push(["Accuracy", `${rack.accuracy} m`]);
  if (rack.images?.length) rows.push(["Images", String(rack.images.length)]);
  if (rack.videos?.length) rows.push(["Videos", String(rack.videos.length)]);
  rows.push(["Updated", formatWhen(rack.updatedAt || rack.createdAt)]);

  return (
    <div className="w-[250px] bg-white text-left [&_p]:m-0">
      <div className="mb-2 px-2.5 py-2 bg-[#f4f2fc] border border-[#e6e8ee] rounded-[6px] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-gray-900 truncate leading-tight">{rack.rackType} Rack</div>
          <div className="text-[11px] text-gray-500 leading-tight mt-0.5">Network rack</div>
        </div>
        <span className="shrink-0 text-[11px] font-semibold text-white bg-[#6B5FCF] px-2 py-0.5 rounded-[6px]">RACK</span>
      </div>

      <div className="border border-[#e6e8ee] rounded-[6px] overflow-hidden">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3 px-2.5 py-1.5 border-b border-[#eef0f3] last:border-0">
            <span className="text-[11px] text-gray-500 shrink-0">{label}</span>
            <span className="text-xs font-medium text-gray-900 text-right truncate">{value}</span>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => onMoreClick(rack)}
        className="mt-2 w-full h-8 px-2 text-sm font-semibold text-white bg-[#6B5FCF] rounded-[6px] hover:bg-[#5D4FBF]"
      >
        View Detail
      </button>
    </div>
  );
}
