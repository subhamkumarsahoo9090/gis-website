"use client";

import { useState } from "react";
import { LayerGroup } from "./LayerGroup";
import { title } from "process";
import NetworkLayer from "./NetworkLayer";
import StateAndDistrict from "./StateAndDistrict";
import LandbaseLayers from "./LandbaseLayers";
import AdminLayer from "./AdminLayer";

interface SidebarProps {
  isOpen: boolean;
}

export function Sidebar({ isOpen }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const allLayers = [
    {
title: "NETWORK LAYERS",
layer:<NetworkLayer/>
  },
//     {
// title: "State/District",
// layer:<StateAndDistrict/>
//   },
//     {
// title: "LANDBASE LAYERS",
// layer:<LandbaseLayers/>
//   },
    {
title: "Admin Layers",
layer:<AdminLayer/>
  },

]

  return (
    <aside
      className={`bg-gradient-to-b from-gray-50 to-gray-100 border-r border-gray-200 shadow-xl transition-all duration-300 ${
        isCollapsed ? "w-14" : "w-80"
      } flex flex-col`}
    >

      {!isCollapsed && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
          <div className="mb-4">
            <button className="w-full text-sm bg-[#6B5FCF] text-white px-4 py-2.5 rounded-lg hover:bg-[#5D4FBF] font-semibold shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center space-x-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
              </svg>
              <span>Advanced Filters</span>
            </button>
          </div>

    
          {
            allLayers.map((layerGroup, index) => (
              <LayerGroup key={index} title={layerGroup.title} layers={layerGroup.layer} />
            ))
          }
        </div>
      )}
    </aside>
  );
}
