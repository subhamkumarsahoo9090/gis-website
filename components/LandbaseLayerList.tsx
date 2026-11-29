"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ImageUp, Loader2, MapPin, Search } from "lucide-react";
import { iconImageUrl, iconService, setCachedIconUrl } from "@/services/icon.service";
import { useMapIcons } from "@/hooks/useMapIcons";
import { useAuth } from "@/context/contextProvider";
import { showErrorToast, showSuccessToast } from "@/utils/toast";

const MAX_ICON_BYTES = 5 * 1024 * 1024;

type SymbolType = "fill" | "line" | "pin";

interface LandbaseLayer {
  id: string;
  name: string;
  symbol: SymbolType;
  stroke: string;
  fill?: string;
}

export const LANDBASE_LAYERS: LandbaseLayer[] = [
  { id: "rcc-cubic-m", name: "RCC Cubic M", symbol: "fill", stroke: "#c026d3", fill: "#f5d0fe" },
  { id: "landbase-route-indicator", name: "Route Indicator", symbol: "pin", stroke: "#f2c94c" },
  { id: "dwc-gi-sheet", name: "DWC GI Sheet", symbol: "fill", stroke: "#f59e0b", fill: "#bae6fd" },
  { id: "road", name: "Road", symbol: "line", stroke: "#c2410c" },
  { id: "landbase-3d-ref", name: "3D Ref", symbol: "pin", stroke: "#22c55e" },
  { id: "crossing", name: "Crossing", symbol: "line", stroke: "#1f2937" },
  { id: "dwc-pipe", name: "DWC Pipe", symbol: "fill", stroke: "#f97316", fill: "#fed7aa" },
  { id: "landbase-pit", name: "Pit", symbol: "pin", stroke: "#7f1d1d" },
  { id: "culvert", name: "Culvert", symbol: "line", stroke: "#3b82f6" },
  { id: "electric-utility", name: "Electric Utility", symbol: "line", stroke: "#ef4444" },
  { id: "row", name: "ROW", symbol: "line", stroke: "#b45309" },
  { id: "landbase-landmark", name: "Landmark", symbol: "pin", stroke: "#dc2626" },
  { id: "gas-pipeline", name: "Gas Pipeline", symbol: "line", stroke: "#eab308" },
  { id: "road-edge", name: "Road Edge", symbol: "pin", stroke: "#6b7280" },
  { id: "hydrology", name: "Hydrology", symbol: "line", stroke: "#22d3ee" },
  { id: "plot-boundary", name: "Plot Boundary", symbol: "pin", stroke: "#7f1d1d" },
  { id: "buildings", name: "Buildings", symbol: "fill", stroke: "#84cc16", fill: "#ecfccb" },
  { id: "critical-patch", name: "Critical Patch", symbol: "pin", stroke: "#22c55e" },
  { id: "gi-pipe", name: "GI Pipe", symbol: "fill", stroke: "#a855f7", fill: "#ffffff" },
  { id: "water-body", name: "Water Body", symbol: "fill", stroke: "#0ea5e9", fill: "#7dd3fc" },
  { id: "forest", name: "Forest", symbol: "fill", stroke: "#16a34a", fill: "#86efac" },
  { id: "ug-utility", name: "UG Utility", symbol: "line", stroke: "#db2777" },
  { id: "cc-cubic-m", name: "CC Cubic M", symbol: "fill", stroke: "#a855f7", fill: "#f3e8ff" },
  { id: "rcc-split-pipe", name: "RCC Split Pipe", symbol: "fill", stroke: "#3b82f6", fill: "#ffffff" },
  { id: "rcc-full-round-pipe", name: "RCC Full Round Pipe", symbol: "fill", stroke: "#6366f1", fill: "#c7d2fe" },
  { id: "railway", name: "Double Track Railway Line", symbol: "line", stroke: "#15803d" },
];

function LegendSymbol({ layer, iconUrl }: { layer: LandbaseLayer; iconUrl?: string }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [iconUrl]);

  if (iconUrl && !failed) {
    return (
      <img
        src={iconUrl}
        alt=""
        className="w-4 h-4 object-contain"
        onError={() => setFailed(true)}
      />
    );
  }
  if (layer.symbol === "pin") {
    return <MapPin size={13} strokeWidth={2.5} style={{ color: layer.stroke }} fill={layer.stroke} fillOpacity={0.25} />;
  }
  if (layer.symbol === "line") {
    return (
      <span className="w-[13px] h-[4px] rounded-[1px]" style={{ backgroundColor: layer.stroke }} />
    );
  }
  return (
    <span
      className="w-[12px] h-[10px] rounded-[2px] border-[1.5px]"
      style={{ borderColor: layer.stroke, backgroundColor: layer.fill }}
    />
  );
}

function Checkbox({
  checked,
  indeterminate = false,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? "mixed" : checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      className={`shrink-0 w-[14px] h-[14px] rounded-[3px] border-[1.5px] flex items-center justify-center transition-colors ${
        checked || indeterminate
          ? "bg-[#6B5FCF] border-[#6B5FCF]"
          : "bg-white border-gray-300 hover:border-gray-400"
      }`}
    >
      {checked ? (
        <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" />
        </svg>
      ) : indeterminate ? (
        <span className="w-2 h-0.5 bg-white rounded-full" />
      ) : null}
    </button>
  );
}

function LabelToggle({ active, onChange, title }: { active: boolean; onChange: () => void; title: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      title={title}
      aria-pressed={active}
      className={`shrink-0 w-[18px] h-[16px] rounded-[3px] border text-[9px] font-bold leading-none transition-colors ${
        active
          ? "bg-gray-800 border-gray-800 text-white"
          : "bg-white border-gray-300 text-gray-400 hover:border-gray-400 hover:text-gray-600"
      }`}
    >
      L
    </button>
  );
}

const uploadErrorMessage = (error: any) => {
  const status = error?.response?.status;
  if (status === 401) return "Your session has expired. Please log in again.";
  if (status === 403) return "Only admins can change icons.";
  if (status === 404) return "This icon isn't registered on the server.";
  return error?.response?.data?.message || "Couldn't upload the icon. Please try again.";
};

function IconEditor({
  layer,
  currentUrl,
  onSaved,
  onClose,
}: {
  layer: LandbaseLayer;
  currentUrl?: string;
  onSaved: (url: string) => void;
  onClose: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const pickFile = (picked?: File) => {
    if (!picked) return;
    if (!picked.type.startsWith("image/")) {
      showErrorToast("Please choose an image file.");
      return;
    }
    if (picked.size > MAX_ICON_BYTES) {
      showErrorToast("Icon must be 5 MB or smaller.");
      return;
    }
    setFile(picked);
  };

  const save = async () => {
    if (!file || saving) return;
    setSaving(true);
    try {
      const res = await iconService.uploadIcon(layer.id, file);
      onSaved(`${iconImageUrl(res.data.imagePath)}?v=${Date.now()}`);
      showSuccessToast(`${layer.name} icon updated`);
      onClose();
    } catch (error) {
      console.error("Icon upload failed:", error);
      showErrorToast(uploadErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="ml-6 mr-1 mt-1 mb-1.5 p-2 bg-white border border-[#e6e8ee] rounded-[6px] shadow-sm"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5">
          <span className="w-9 h-9 flex items-center justify-center rounded-[6px] border border-[#e6e8ee] bg-[#f6f7f9]">
            <LegendSymbol layer={layer} iconUrl={currentUrl} />
          </span>
          <span className="text-gray-300 text-xs">→</span>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            title="Choose a new icon"
            className={`w-9 h-9 flex items-center justify-center rounded-[6px] border transition-colors ${
              previewUrl
                ? "border-[#6B5FCF] bg-white"
                : "border-dashed border-gray-300 bg-white text-gray-400 hover:border-gray-400 hover:text-gray-600"
            }`}
          >
            {previewUrl ? (
              <img src={previewUrl} alt="New icon preview" className="w-6 h-6 object-contain" />
            ) : (
              <ImageUp size={14} />
            )}
          </button>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-medium text-gray-800 truncate">
            {file ? file.name : "Choose a new icon"}
          </p>
          <p className="text-[10px] text-gray-400">PNG, JPG or SVG, up to 5 MB</p>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          pickFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div className="flex justify-end gap-1.5 mt-2">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="h-7 px-2.5 text-[12px] font-medium text-gray-600 bg-white border border-[#e6e8ee] rounded-[6px] hover:bg-gray-50 disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={save}
          disabled={!file || saving}
          className="h-7 px-2.5 inline-flex items-center gap-1 text-[12px] font-semibold text-white bg-[#6B5FCF] rounded-[6px] hover:bg-[#5D4FBF] disabled:opacity-50"
        >
          {saving && <Loader2 size={12} className="animate-spin" />}
          {saving ? "Saving..." : "Save icon"}
        </button>
      </div>
    </div>
  );
}

const LandbaseLayerList = () => {
  const { landbaseVisible, setLandbaseVisible } = useAuth();
  const visible = useMemo(
    () => new Set(Object.keys(landbaseVisible).filter((id) => landbaseVisible[id])),
    [landbaseVisible]
  );
  const setVisible = (updater: Set<string> | ((current: Set<string>) => Set<string>)) =>
    setLandbaseVisible((prev) => {
      const current = new Set(Object.keys(prev).filter((id) => prev[id]));
      const next = typeof updater === "function" ? updater(current) : updater;
      const record: Record<string, boolean> = {};
      next.forEach((id) => {
        record[id] = true;
      });
      return record;
    });
  const [labels, setLabels] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const iconUrls = useMapIcons();
  const [editingId, setEditingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? LANDBASE_LAYERS.filter((l) => l.name.toLowerCase().includes(q)) : LANDBASE_LAYERS;
  }, [query]);

  const allVisible = visible.size === LANDBASE_LAYERS.length;
  const someVisible = visible.size > 0 && !allVisible;
  const allLabels = labels.size === LANDBASE_LAYERS.length;

  const toggleIn = (setter: typeof setVisible, id: string) =>
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search landbase layers..."
          className="w-full h-8 pl-8 pr-2 text-[13px] bg-white border border-[#e6e8ee] rounded-[6px] placeholder:text-gray-400 focus:outline-none focus:border-gray-400 transition-colors"
        />
      </div>

      <div className="flex items-center gap-2 px-1.5 py-1.5 bg-[#f6f7f9] rounded-[6px]">
        <Checkbox
          checked={allVisible}
          indeterminate={someVisible}
          label="Select all landbase layers"
          onChange={() =>
            setVisible(allVisible ? new Set() : new Set(LANDBASE_LAYERS.map((l) => l.id)))
          }
        />
        <span className="flex-1 text-[13px] font-medium text-gray-800">Select All</span>
        <span className="text-[10px] font-medium tabular-nums text-gray-500 bg-white px-1.5 py-px rounded-[6px] border border-[#e6e8ee]">
          {visible.size}/{LANDBASE_LAYERS.length}
        </span>
        <LabelToggle
          active={allLabels}
          title={allLabels ? "Hide all labels" : "Show all labels"}
          onChange={() =>
            setLabels(allLabels ? new Set() : new Set(LANDBASE_LAYERS.map((l) => l.id)))
          }
        />
      </div>

      <ul className="ml-[7px] pl-2 border-l border-dotted border-gray-300">
        {filtered.map((layer) => {
          const isVisible = visible.has(layer.id);
          const isEditing = editingId === layer.id;
          return (
            <li key={layer.id} className="relative">
              <span className="absolute -left-2 top-[12px] w-1.5 border-t border-dotted border-gray-300" />
              <div
                className={`group flex items-center gap-2 pl-1 pr-1.5 py-[3px] rounded-[4px] cursor-pointer transition-colors ${
                  isVisible ? "bg-gray-100" : "hover:bg-gray-50"
                }`}
                onClick={() => toggleIn(setVisible, layer.id)}
              >
                <Checkbox
                  checked={isVisible}
                  label={`Show ${layer.name}`}
                  onChange={() => toggleIn(setVisible, layer.id)}
                />
                <span className="shrink-0 w-4 flex items-center justify-center">
                  <LegendSymbol layer={layer} iconUrl={iconUrls[layer.id]} />
                </span>
                <span
                  className={`flex-1 min-w-0 truncate text-[13px] leading-5 ${
                    isVisible ? "text-gray-900 font-medium" : "text-gray-700"
                  }`}
                  title={layer.name}
                >
                  {layer.name}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingId((current) => (current === layer.id ? null : layer.id));
                  }}
                  title={`Change ${layer.name} icon`}
                  aria-label={`Change ${layer.name} icon`}
                  aria-expanded={isEditing}
                  className={`shrink-0 w-[18px] h-[16px] flex items-center justify-center rounded-[3px] border transition-colors ${
                    isEditing
                      ? "bg-[#6B5FCF] border-[#6B5FCF] text-white"
                      : "bg-white border-gray-300 text-gray-400 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:border-gray-400 hover:text-gray-600"
                  }`}
                >
                  <ImageUp size={10} strokeWidth={2.5} />
                </button>
                <LabelToggle
                  active={labels.has(layer.id)}
                  title={labels.has(layer.id) ? `Hide ${layer.name} labels` : `Show ${layer.name} labels`}
                  onChange={() => toggleIn(setLabels, layer.id)}
                />
              </div>
              {isEditing && (
                <IconEditor
                  layer={layer}
                  currentUrl={iconUrls[layer.id]}
                  onSaved={(url) => setCachedIconUrl(layer.id, url)}
                  onClose={() => setEditingId(null)}
                />
              )}
            </li>
          );
        })}
        {filtered.length === 0 && (
          <li className="py-1 pl-1 text-[11px] text-gray-400">No layers match this search</li>
        )}
      </ul>
    </div>
  );
};

export default LandbaseLayerList;
