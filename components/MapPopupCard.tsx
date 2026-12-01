"use client";

interface MapPopupCardProps {
  title: string;
  tag: string;
  caption?: string;
  /** Pit start/end captions keep their colour. Everything else stays grey. */
  captionTone?: "ok" | "alert";
  rows: Array<[string, string]>;
  onView?: () => void;
  onGraph?: () => void;
}

/** Map marker popup. Same shell as Pit; only the rows change per module. */
export function MapPopupCard({ title, tag, caption, captionTone, rows, onView, onGraph }: MapPopupCardProps) {
  const captionClass =
    captionTone === "alert" ? "text-red-600 font-semibold" : captionTone === "ok" ? "text-emerald-600 font-semibold" : "text-gray-500";

  return (
    <div className="map-popup-card w-[250px] bg-white text-left [&_p]:m-0">
      <div className="mb-2 rounded-[6px] border border-[#e6e8ee] overflow-hidden">
        <div className="px-2.5 py-2 bg-[#f4f2fc] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-gray-900 truncate leading-tight">{title}</div>
            {caption && <div className={`text-[11px] leading-tight mt-0.5 truncate ${captionClass}`}>{caption}</div>}
          </div>
          <span className="shrink-0 text-[11px] font-semibold text-white bg-[#6B5FCF] px-2 py-0.5 rounded-[6px]">
            {tag}
          </span>
        </div>
      </div>

      <div className="border border-[#e6e8ee] rounded-[6px] overflow-hidden">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3 px-2.5 py-1.5 border-b border-[#eef0f3] last:border-0">
            <span className="text-[11px] text-gray-500 shrink-0">{label}</span>
            <span className={`text-xs font-medium text-gray-900 text-right min-w-0 ${/^(coordinates|accuracy|lat|long|latitude|longitude)$/i.test(label) ? "break-all" : "truncate"}`}>
              {value}
            </span>
          </div>
        ))}
      </div>

      {(onView || onGraph) && (
        <div className="flex gap-2 pt-2">
          {onView && (
            <button
              type="button"
              onClick={onView}
              className={`${onGraph ? "flex-1" : "w-full"} h-8 px-2 text-sm font-semibold text-white bg-[#6B5FCF] rounded-[6px] hover:bg-[#5D4FBF]`}
            >
              View Detail
            </button>
          )}
          {onGraph && (
            <button
              type="button"
              onClick={onGraph}
              className={`${onView ? "flex-1" : "w-full"} h-8 px-2 text-sm font-semibold text-white bg-[#6B5FCF] rounded-[6px] hover:bg-[#5D4FBF]`}
            >
              Depth graph
            </button>
          )}
        </div>
      )}
    </div>
  );
}
