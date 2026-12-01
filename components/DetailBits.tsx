"use client";

const ACCENTS = [
  { bar: "from-violet-500 to-indigo-500" },
  { bar: "from-sky-500 to-cyan-400" },
  { bar: "from-amber-500 to-orange-400" },
  { bar: "from-emerald-500 to-teal-400" },
];

export function SectionTitle({ title }: { title: string }) {
  return (
    <h3 className="flex items-center gap-2 text-[13px] font-semibold text-gray-800">
      <span className="w-1 h-4 rounded-full bg-gradient-to-b from-[#6B5FCF] to-sky-400" />
      {title}
    </h3>
  );
}

const FULL_DECIMAL = /^(accuracy|lat|long|latitude|longitude)$/i;

/** Other measurements stay short. Accuracy, lat, and long keep every stored digit. */
function tidyValue(label: string, value: string) {
  if (FULL_DECIMAL.test(label.trim())) return value;
  return value.replace(/(-?\d+\.\d{3,})(\s*[a-zA-Z%]*)/g, (_, num: string, unit: string) => {
    const n = Number(num);
    if (!Number.isFinite(n)) return `${num}${unit}`;
    const rounded = n.toFixed(2);
    const suffix = unit.trim();
    return suffix ? `${rounded} ${suffix}` : rounded;
  });
}

/** Short values stay readable. Longer ones step down so the whole string still fits. */
function valueSize(shown: string) {
  const len = shown.length;
  if (len <= 8) return "text-[15px]";
  if (len <= 12) return "text-sm";
  if (len <= 18) return "text-[13px]";
  return "text-xs";
}

/** Same label-over-value grid used by Other details. A short last row stretches so the right side is not left blank. */
export function DetailGrid({
  items,
  columns = 2,
}: {
  items: Array<{ label: string; value: string }>;
  columns?: 2 | 3;
}) {
  const rows: Array<typeof items> = [];
  for (let i = 0; i < items.length; i += columns) rows.push(items.slice(i, i + columns));

  return (
    <dl className="space-y-2 rounded-lg border border-gray-200 bg-white px-3 py-2.5">
      {rows.map((row, rowIndex) => (
        <div key={rowIndex} className="grid gap-x-3" style={{ gridTemplateColumns: `repeat(${row.length}, minmax(0, 1fr))` }}>
          {row.map((item, index) => {
            const highlight = item.label === "Accuracy";
            return (
              <div
                key={`${item.label}-${index}`}
                className={highlight ? "min-w-0 rounded-[6px] bg-[#f5f3ff] px-1.5 py-1 ring-1 ring-[#6B5FCF]/30" : "min-w-0"}
              >
                <dt className={highlight ? "text-[10px] font-bold uppercase tracking-wide leading-tight text-[#6B5FCF]" : "text-[10px] leading-tight text-gray-500"}>{item.label}</dt>
                <dd className={highlight ? "mt-0.5 text-xs font-bold leading-snug text-[#3d3480] break-words" : "mt-0.5 text-xs font-semibold leading-snug text-gray-900 break-words"}>{item.value || "N/A"}</dd>
              </div>
            );
          })}
        </div>
      ))}
    </dl>
  );
}

export function SpecCards({ items }: { items: Array<{ label: string; value: string }> }) {
  const cols = Math.min(Math.max(items.length, 1), 5);
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {items.map((item, index) => {
        const highlight = item.label === "Accuracy";
        const precise = FULL_DECIMAL.test(item.label.trim());
        const shown = tidyValue(item.label, item.value);
        return (
          <div
            key={item.label}
            className={
              highlight
                ? "relative min-w-0 overflow-hidden rounded-[6px] border border-[#6B5FCF] bg-[#f5f3ff] px-2 py-2 shadow-sm ring-1 ring-[#6B5FCF]/20"
                : "relative min-w-0 overflow-hidden rounded-[6px] border border-[#e6e8ee] bg-white px-2 py-2"
            }
          >
            <span className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${highlight ? "from-[#6B5FCF] to-indigo-400" : ACCENTS[index % ACCENTS.length].bar}`} />
            <p className={highlight ? "text-[11px] font-bold uppercase tracking-wide text-[#6B5FCF] leading-tight break-words" : "text-[11px] text-gray-500 leading-tight break-words"}>
              {item.label}
            </p>
            <p
              className={
                highlight
                  ? `mt-0.5 font-bold leading-snug text-[#3d3480] ${precise ? "break-all text-[11px]" : `break-words ${valueSize(shown)}`}`
                  : `mt-0.5 font-semibold leading-snug text-gray-900 ${precise ? "break-all text-[11px]" : `break-words ${valueSize(shown)}`}`
              }
              title={item.value}
            >
              {shown}
            </p>
          </div>
        );
      })}
    </div>
  );
}

export function UploadDropzone({
  newImages,
  newVideos,
  onImages,
  onVideos,
  onUpload,
}: {
  newImages: File[];
  newVideos: File[];
  onImages: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onVideos: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUpload: () => void;
}) {
  const fields = [
    {
      label: "Upload Images",
      hint: "PNG, JPG, WEBP",
      accept: "image/*",
      onChange: onImages,
      count: newImages.length,
      icon: "M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z",
    },
    {
      label: "Upload Videos",
      hint: "MP4, MOV, WEBM",
      accept: "video/*",
      onChange: onVideos,
      count: newVideos.length,
      icon: "M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z",
    },
  ];

  return (
    <div className="space-y-3">
      <SectionTitle title="Upload Media" />
      <div className="grid grid-cols-2 gap-2">
        {fields.map((item) => (
          <label
            key={item.label}
            className={`group relative min-w-0 flex flex-col items-center justify-center gap-1.5 px-3 py-4 rounded-[6px] border-2 border-dashed cursor-pointer text-center transition-all duration-200 ${
              item.count > 0
                ? "border-[#6B5FCF] bg-[#f5f3ff]"
                : "border-[#d9dce5] bg-[#fafbfc] hover:border-[#6B5FCF] hover:bg-[#f5f3ff]"
            }`}
          >
            <span className="w-9 h-9 rounded-[6px] bg-white shadow-sm flex items-center justify-center text-[#6B5FCF] transition-transform duration-200 group-hover:scale-110">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={item.icon} />
              </svg>
            </span>
            <span className="text-xs font-semibold text-gray-800">{item.label}</span>
            <span className="text-[11px] text-gray-500">
              {item.count > 0 ? `${item.count} file(s) selected` : `Click to browse · ${item.hint}`}
            </span>
            <input type="file" accept={item.accept} multiple onChange={item.onChange} className="sr-only" />
          </label>
        ))}
      </div>
      {(newImages.length > 0 || newVideos.length > 0) && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onUpload}
            className="h-9 px-4 text-sm font-semibold rounded-[6px] text-white bg-gradient-to-r from-[#6B5FCF] to-indigo-500 hover:from-[#5a4fbf] hover:to-indigo-600"
          >
            Upload Media
          </button>
          <span className="text-xs text-gray-500">
            {newImages.length > 0 && `${newImages.length} image(s)`}
            {newImages.length > 0 && newVideos.length > 0 && ", "}
            {newVideos.length > 0 && `${newVideos.length} video(s)`}
          </span>
        </div>
      )}
    </div>
  );
}
