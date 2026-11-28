"use client";

import { useState } from "react";
import TitleCheckBox from "./TitleCheckBox";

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
  const [selectedLayers, setSelectedLayers] = useState<Set<string>>(new Set());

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
        className="w-full px-3.5 py-3 bg-white hover:bg-[#fafafa] flex items-center justify-between text-sm font-semibold text-gray-800 transition-colors duration-200"
      >
        <span>{title}</span>
        <svg
          className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${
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
        <div className="border-t border-[#eef0f3] px-3 py-3 bg-white">
          {layers}
        </div>
      )}
    </div>
  );
}
