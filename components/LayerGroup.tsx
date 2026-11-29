"use client";

import { useEffect, useState } from "react";
import TitleCheckBox from "./TitleCheckBox";
import { loadView, saveView } from "@/lib/viewState";

interface Layer {
  id: string;
  label: string;
  count: number;
}

interface LayerGroupProps {
  title: string;
  layers: any;
  defaultExpanded?: boolean;
}

export function LayerGroup({ title, layers, defaultExpanded = false }: LayerGroupProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [ready, setReady] = useState(false);
  const [selectedLayers, setSelectedLayers] = useState<Set<string>>(new Set());

  useEffect(() => {
    const saved = loadView().sidebar?.[title];
    if (typeof saved === "boolean") setIsExpanded(saved);
    setReady(true);
  }, [title]);

  useEffect(() => {
    if (!ready) return;
    saveView({ sidebar: { [title]: isExpanded } });
  }, [ready, isExpanded, title]);

  const toggleLayer = (id: string) => {
    const newSelected = new Set(selectedLayers);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedLayers(newSelected);
  };

  return (
    <div className="border border-[#e6e8ee] rounded-[6px] overflow-hidden bg-white">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        aria-expanded={isExpanded}
        className="w-full px-3 py-2.5 bg-white hover:bg-[#fafafa] flex items-center justify-between transition-colors duration-200"
      >
        <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-500 whitespace-nowrap">
          <span className="w-1 h-3.5 rounded-full bg-gradient-to-b from-[#6B5FCF] to-sky-400" />
          {title}
        </span>
        <svg
          className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 ${
            isExpanded ? "rotate-180" : ""
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {isExpanded && (
        <div className="border-t border-[#eef0f3] px-2 py-2 bg-white">
          {layers}
        </div>
      )}
    </div>
  );
}
