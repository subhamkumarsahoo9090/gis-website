"use client";

import { usePathname } from "next/navigation";
import { LayerGroup } from "./LayerGroup";
import NetworkLayer from "./NetworkLayer";
import AdminLayer from "./AdminLayer";
import StateDistrictTree from "./StateDistrictTree";
import LandbaseLayerList from "./LandbaseLayerList";

interface SidebarProps {
  isOpen: boolean;
}

const ADMIN_ROUTES = ["/users", "/regions"];

export function Sidebar({ isOpen }: SidebarProps) {
  const pathname = usePathname();
  const isAdminRoute = ADMIN_ROUTES.some((route) => pathname?.startsWith(route));

  const allLayers = [
    {
      title: "Network Assets",
      layer: <NetworkLayer />,
      defaultExpanded: !isAdminRoute,
    },
    {
      title: "State / District",
      layer: <StateDistrictTree />,
      defaultExpanded: false,
    },
    {
      title: "Landbase Layers",
      layer: <LandbaseLayerList />,
      defaultExpanded: false,
    },
    {
      title: "Admin Layers",
      layer: <AdminLayer />,
      defaultExpanded: isAdminRoute,
    },
  ];

  return (
    <aside
      className={`bg-[#f6f7f9] flex flex-col h-full overflow-hidden transition-all duration-300 ${
        isOpen ? "w-80" : "w-0"
      }`}
    >
      <div className="flex-1 overflow-y-auto p-3 custom-scrollbar">
        <div className="flex flex-col gap-2">
          {allLayers.map((layerGroup) => (
            <LayerGroup
              key={layerGroup.title}
              title={layerGroup.title}
              layers={layerGroup.layer}
              defaultExpanded={layerGroup.defaultExpanded}
            />
          ))}
        </div>
      </div>
    </aside>
  );
}
