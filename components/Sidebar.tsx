"use client";

import { useState } from "react";
import { LayerGroup } from "./LayerGroup";
import NetworkLayer from "./NetworkLayer";
import AdminLayer from "./AdminLayer";

interface SidebarProps {
  isOpen: boolean;
}

export function Sidebar({ isOpen }: SidebarProps) {
  const [filtersOpen, setFiltersOpen] = useState(true);

  const allLayers = [
    {
      title: "NETWORK LAYERS",
      layer: <NetworkLayer />,
    },
    {
      title: "Admin Layers",
      layer: <AdminLayer />,
    },
  ];

  return (
    <aside
      className={`bg-[#f6f7f9] border-r border-gray-200 flex flex-col h-full overflow-hidden transition-all duration-300 ${
        isOpen ? "w-80" : "w-0 border-r-0"
      }`}
    >
      <div className="flex-1 overflow-y-auto p-3 custom-scrollbar">
        <button
          type="button"
          onClick={() => setFiltersOpen((open) => !open)}
          aria-expanded={filtersOpen}
          className="w-full text-sm bg-[#6B5FCF] text-white px-4 py-2.5 rounded-[6px] hover:bg-[#5D4FBF] font-semibold transition-colors duration-200 flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
          </svg>
          <span>Advanced Filters</span>
        </button>

        {filtersOpen && (
          <div className="mt-3 flex flex-col gap-2">
            {allLayers.map((layerGroup) => (
              <LayerGroup
                key={layerGroup.title}
                title={layerGroup.title}
                layers={layerGroup.layer}
                defaultExpanded
              />
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
