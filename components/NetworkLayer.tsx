"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, ChevronRight, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/context/contextProvider";
import { useMapIcons } from "@/hooks/useMapIcons";
import { loadView, saveView } from "@/lib/viewState";

/* ---------- Reusable Checkbox ---------- */
interface TitleCheckBoxProps {
  title?: React.ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}

const TitleCheckBox: React.FC<TitleCheckBoxProps> = ({
  title,
  checked,
  onChange,
  className = "",
}) => {
  return (
    <label
      className={`flex items-center gap-2 cursor-pointer group select-none ${className}`}
      onClick={(e) => {
          e.preventDefault();
          onChange(!checked);
        }}
    >
      <div
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onChange(!checked);
        }}
        className={`relative shrink-0 flex items-center justify-center w-4 h-4 rounded-[4px] border-2 transition-all duration-200 ${
          checked
            ? "bg-blue-600 border-blue-600"
            : "border-gray-300 bg-white group-hover:border-blue-400"
        }`}
      >
        {checked && <CheckCircle2 className="w-3 h-3 text-white" />}
      </div>

      {title && (
        <span className="transition-colors group-hover:text-blue-600">
          {title}
        </span>
      )}
    </label>
  );
};

/* ---------- Types ---------- */
type SectionKey = "structure1" | "layers" | "pointManagement";

const SECTION_TITLES: Record<SectionKey, string> = {
  structure1: "Network Infrastructure",
  layers: "Layers",
  pointManagement: "Point Management",
};

interface LayerItem {
  title: string;
  iconKey: string;
  checked: boolean;
}

type BodyType = Record<SectionKey, LayerItem[]>;

/* ---------- Initial Data ---------- */
const initialBody: BodyType = {
  structure1: [
    { title: "OFC", iconKey: "ofc", checked: false },
    { title: "Trench", iconKey: "trench", checked: false },
    { title: "PIT", iconKey: "pit", checked: false },
    { title: "Manhole", iconKey: "manhole", checked: false },
    { title: "blowingManholes", iconKey: "blowing-manhole", checked: false },
    { title: "Pole", iconKey: "pole", checked: false },
    { title: "Span", iconKey: "span", checked: false },
    { title: "Loop", iconKey: "loop", checked: false },
    { title: "Route Indicator", iconKey: "route-indicator", checked: false },
  ],
  layers: [
    { title: "Splitter", iconKey: "splitter", checked: false },
    { title: "Coupler", iconKey: "coupler", checked: false },
    { title: "FDP", iconKey: "fdp", checked: false },
    { title: "FDC", iconKey: "fdc", checked: false },
    { title: "Rack", iconKey: "rack", checked: false },
    { title: "Equipment", iconKey: "equipment", checked: false },
    { title: "CPE", iconKey: "cpe", checked: false },
  ],
  pointManagement: [
    { title: "GP", iconKey: "gp", checked: false },
    { title: "FPOI", iconKey: "fpoi", checked: false },
    { title: "P2P", iconKey: "p2p", checked: false },
    { title: "Depth", iconKey: "depth", checked: false },
    { title: "Depth Point", iconKey: "depth-point", checked: false },
    { title: "Geo Tagged Video", iconKey: "geo-tagged-video", checked: false },
  ],
};

function LayerIndicator({ url }: { url?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);
  if (!url || failed) {
    return <span className="shrink-0 w-4 h-4 flex items-center justify-center"><span className="w-1.5 h-1.5 rounded-full bg-gray-300" /></span>;
  }
  return <img src={url} alt="" className="shrink-0 w-4 h-4 object-contain" onError={() => setFailed(true)} />;
}

/* ---------- Main Component ---------- */
const NetworkLayer = () => {
  const { layers, toggleLayer } = useAuth();
  const iconUrls = useMapIcons();
  const pathname = usePathname();
  const router = useRouter();

  const openMap = () => {
    if (pathname !== "/") {
      router.push("/");
    }
  };

  const [expanded, setExpanded] = useState<Record<SectionKey, boolean>>({
    structure1: false,
    layers: false,
    pointManagement: false,
  });
  const [sectionsReady, setSectionsReady] = useState(false);

  useEffect(() => {
    const saved = loadView().networkSections;
    if (saved) {
      setExpanded((prev) => ({
        structure1: typeof saved.structure1 === "boolean" ? saved.structure1 : prev.structure1,
        layers: typeof saved.layers === "boolean" ? saved.layers : prev.layers,
        pointManagement: typeof saved.pointManagement === "boolean" ? saved.pointManagement : prev.pointManagement,
      }));
    }
    setSectionsReady(true);
  }, []);

  useEffect(() => {
    if (!sectionsReady) return;
    saveView({ networkSections: expanded });
  }, [expanded, sectionsReady]);

  const toggleSection = (section: SectionKey) => {
    setExpanded((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  // Create dynamic body based on context layers
  const withLayerState = (items: LayerItem[]) =>
    items.map((item) => ({
      ...item,
      checked: Boolean(layers[item.title as keyof typeof layers]),
    }));

  const body: BodyType = {
    structure1: withLayerState(initialBody.structure1),
    layers: withLayerState(initialBody.layers),
    pointManagement: withLayerState(initialBody.pointManagement),
  };

  return (
    <div className="w-full">
      <div className="w-full">
        <div className="space-y-1">
          {(Object.entries(body) as [SectionKey, LayerItem[]][]).map(
            ([key, items]) => {
              const isExpanded = expanded[key];
              const allChecked = items.every((v) => v.checked);
              const someChecked = items.some((v) => v.checked) && !allChecked;

              return (
                <div key={key}>
                  {/* Section Header */}
                  <div
                    className="flex items-center justify-between gap-2 px-2 py-1.5 cursor-pointer bg-[#f6f7f9] hover:bg-[#eef0f4] rounded-[6px]"
                    onClick={() => toggleSection(key)}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span onClick={(e) => e.stopPropagation()} title="Select all">
                        <TitleCheckBox
                          checked={allChecked}
                          onChange={(checked) => {
                            items.forEach((item) =>
                              toggleLayer(item.title, checked)
                            );
                            openMap();
                          }}
                        />
                      </span>
                      <span className="block truncate whitespace-nowrap text-[13px] font-medium tracking-[0.01em] text-gray-800 select-none">
                        {SECTION_TITLES[key]}
                      </span>

                      {someChecked && (
                        <div className="shrink-0 w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                      )}
                    </div>

                    <div className="shrink-0 flex items-center text-gray-400">
                      <span className="text-[10px] mr-1.5 font-medium tabular-nums text-gray-500 bg-white px-1.5 py-px rounded-[6px] border border-[#e6e8ee]">
                        {items.filter((i) => i.checked).length}/{items.length}
                      </span>
                      {isExpanded ? (
                        <ChevronDown size={14} />
                      ) : (
                        <ChevronRight size={14} />
                      )}
                    </div>
                  </div>

                  {/* Section Body */}
                  {isExpanded && (
                    <div className="pl-3 pr-1 py-0.5">
                      {items.map((item, idx) => (
                        <div
                          key={idx}
                          className={`px-2 py-[3px] rounded-[6px] transition-colors ${
                            item.checked
                              ? "bg-blue-50/30"
                              : "hover:bg-gray-50"
                          }`}
                        >
                          <TitleCheckBox
                            title={
                              <span className="flex items-center gap-2">
                                <LayerIndicator url={iconUrls[item.iconKey]} />
                                <span
                                  className={`text-[13px] leading-5 ${
                                    item.checked
                                      ? "text-blue-700 font-medium"
                                      : "text-gray-600"
                                  }`}
                                >
                                  {item.title == "blowingManholes" ? "Blowing Manholes" : item.title}
                                </span>
                              </span>
                            }
                            checked={item.checked}
                            onChange={(checked) => {
                              toggleLayer(item.title, checked);
                              openMap();
                            }}
                            className="flex-1"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            }
          )}
        </div>
      </div>

      {/* Scrollbar styling */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
};

export default NetworkLayer;
