"use client";

import React, { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, ChevronRight, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/context/contextProvider";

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
        className={`relative flex items-center justify-center w-5 h-5 rounded-[6px] border-2 transition-all duration-200 ${
          checked
            ? "bg-blue-600 border-blue-600"
            : "border-gray-300 bg-white group-hover:border-blue-400"
        }`}
      >
        {checked && <CheckCircle2 className="w-4 h-4 text-white" />}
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
type SectionKey = "structure1";

interface LayerItem {
  title: string;
  checked: boolean;
}

type BodyType = Record<SectionKey, LayerItem[]>;

/* ---------- Initial Data ---------- */
const initialBody: BodyType = {
  structure1: [
    { title: "PIT", checked: false },
    { title: "Manhole", checked: false },
    { title: "OFC", checked: false },
    { title: "Trench", checked: false },
    { title: "Coupler", checked: false },
    { title: "blowingManholes", checked: false },
  ],
};

/* ---------- Main Component ---------- */
const NetworkLayer = () => {
  const { layers, toggleLayer } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const openMap = () => {
    if (pathname !== "/") {
      router.push("/");
    }
  };

  const [expanded, setExpanded] = useState<Record<SectionKey, boolean>>({
    structure1: true,
  });

  const toggleSection = (section: SectionKey) => {
    setExpanded((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  // Create dynamic body based on context layers
  const body: BodyType = {
    structure1: initialBody.structure1.map((item) => ({
      ...item,
      checked: Boolean(layers[item.title as keyof typeof layers]),
    })),
  };

  return (
    <div className="w-full">
      <div className="w-full">
        <div className="space-y-2">
          {(Object.entries(body) as [SectionKey, LayerItem[]][]).map(
            ([key, items]) => {
              const isExpanded = expanded[key];
              const allChecked = items.every((v) => v.checked);
              const someChecked = items.some((v) => v.checked) && !allChecked;

              return (
                <div key={key}>
                  {/* Section Header */}
                  <div
                    className="flex items-center justify-between px-2 py-2 cursor-pointer bg-[#f6f7f9] hover:bg-[#eef0f4] rounded-[6px]"
                    onClick={() => toggleSection(key)}
                  >
                    <div
                      className="flex items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <TitleCheckBox
                        title={
                          <span className="font-bold text-sm text-gray-800">
                            {key.replace("structure", "Structure ")}
                          </span>
                        }
                        checked={allChecked}
                        onChange={(checked) => {
                          items.forEach((item) =>
                            toggleLayer(item.title, checked)
                          );
                          openMap();
                        }}
                      />

                      {someChecked && (
                        <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                      )}
                    </div>

                    <div className="flex items-center text-gray-400">
                      <span className="text-[10px] mr-2 font-medium bg-white px-2 py-0.5 rounded-[6px] border border-[#e6e8ee]">
                        {items.filter((i) => i.checked).length}/{items.length}
                      </span>
                      {isExpanded ? (
                        <ChevronDown size={16} />
                      ) : (
                        <ChevronRight size={16} />
                      )}
                    </div>
                  </div>

                  {/* Section Body */}
                  {isExpanded && (
                    <div className="p-3 space-y-1.5">
                      {items.map((item, idx) => (
                        <div
                          key={idx}
                          className={`px-2 py-1.5 rounded-[6px] transition-colors ${
                            item.checked
                              ? "bg-blue-50/30"
                              : "hover:bg-gray-50"
                          }`}
                        >
                          <TitleCheckBox
                            title={
                              <span
                                className={`text-sm ${
                                  item.checked
                                    ? "text-blue-700 font-medium"
                                    : "text-gray-600"
                                }`}
                              >
                                {item.title == "blowingManholes" ? "Blowing Manholes" : item.title}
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
