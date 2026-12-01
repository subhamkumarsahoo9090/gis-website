import { useState } from "react";
import { ChevronLeft, ChevronRight, Image as ImageIcon, Video } from "lucide-react";
import { PitSummaryPopup } from "./PitSummaryPopup";
import { formatWhen } from "@/utils/formatDate";

interface StackedPitsPopupProps {
  pits: any[];
  onMoreClick: (pit: any) => void;
}

/** Popup for several pits saved at exactly the same coordinates. */
export function StackedPitsPopup({ pits, onMoreClick }: StackedPitsPopupProps) {
  const [selected, setSelected] = useState<any | null>(null);

  if (selected) {
    return (
      <div className="[&_p]:m-0">
        <button
          type="button"
          onClick={() => setSelected(null)}
          className="mb-1.5 inline-flex items-center gap-0.5 text-[11px] font-medium text-[#6B5FCF] hover:underline"
        >
          <ChevronLeft className="w-3 h-3" />
          All {pits.length} pits here
        </button>
        <PitSummaryPopup pit={selected} onMoreClick={onMoreClick} />
      </div>
    );
  }

  return (
    <div className="map-popup-card w-[250px] bg-white text-left [&_p]:m-0">
      <div className="mb-2 px-2.5 py-2 bg-[#f4f2fc] border border-[#e6e8ee] rounded-[6px] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-gray-900 leading-tight">{pits.length} pits at this spot</div>
          <div className="text-[11px] text-gray-500 leading-tight mt-0.5">Saved with the same coordinates</div>
        </div>
        <span className="shrink-0 text-[11px] font-semibold text-white bg-[#6B5FCF] px-2 py-0.5 rounded-[6px]">PIT</span>
      </div>

      <div className="max-h-[220px] overflow-y-auto border border-[#e6e8ee] rounded-[6px]">
        {pits.map((pit) => {
          const images = pit.images?.length || 0;
          const videos = pit.videos?.length || 0;
          return (
            <button
              key={pit._id}
              type="button"
              onClick={() => setSelected(pit)}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 border-b border-[#eef0f3] last:border-0 text-left hover:bg-[#f6f7f9]"
            >
              <span className="flex-1 min-w-0">
                <span className="block text-xs font-medium text-gray-900 truncate">{pit.name || "Unnamed pit"}</span>
                <span className="block text-[10px] text-gray-400">
                  {pit.createdAt ? formatWhen(pit.createdAt) : ""}
                </span>
              </span>
              <span
                className={`inline-flex items-center gap-0.5 text-[10px] font-medium ${images ? "text-gray-700" : "text-gray-300"}`}
                title={`${images} image(s)`}
              >
                <ImageIcon className="w-3 h-3" />
                {images}
              </span>
              <span
                className={`inline-flex items-center gap-0.5 text-[10px] font-medium ${videos ? "text-gray-700" : "text-gray-300"}`}
                title={`${videos} video(s)`}
              >
                <Video className="w-3 h-3" />
                {videos}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
