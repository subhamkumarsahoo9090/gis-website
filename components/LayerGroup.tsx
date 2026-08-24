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
    <div className="border-2 border-gray-200 rounded-xl overflow-hidden bg-white shadow-md hover:shadow-lg transition-shadow duration-300">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full px-4 py-3 bg-gradient-to-r from-gray-50 to-gray-100 hover:from-indigo-50 hover:to-purple-50 flex items-center justify-between text-sm font-semibold text-gray-800 transition-all duration-200 group"
      >
        <span className="group-hover:text-indigo-700 transition-colors">{title}</span>
        <svg
          className={`w-4 h-4 transition-transform duration-300 group-hover:text-indigo-600 ${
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
        <div className="p-3 space-y-2 bg-gradient-to-b from-white to-gray-50">
          {layers}
        </div>
      )}
    </div>
  );
}
