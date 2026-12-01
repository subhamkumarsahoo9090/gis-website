"use client";

import { usePathname } from "next/navigation";
import { LayerGroup } from "./LayerGroup";
import NetworkLayer from "./NetworkLayer";
import AdminLayer from "./AdminLayer";
import StateDistrictTree from "./StateDistrictTree";
import LandbaseLayerList from "./LandbaseLayerList";

interface SidebarProps {
  isOpen: boolean;
  drawerOpen?: boolean;
  onCloseDrawer?: () => void;
}

const ADMIN_ROUTES = ["/users", "/regions"];

export function Sidebar({ isOpen, drawerOpen = false, onCloseDrawer }: SidebarProps) {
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
    <>
    {drawerOpen && (
      <button
        type="button"
        className="app-sidebar-backdrop fixed inset-x-0 bottom-0 z-[1890] border-0 bg-slate-900/40 p-0 lg:hidden"
        style={{ top: "var(--app-header-h, 48px)" }}
        aria-label="Close layers"
        onClick={onCloseDrawer}
      />
    )}
    <aside
      data-drawer={drawerOpen ? "open" : "closed"}
      className={`app-sidebar bg-[#f6f7f9] flex flex-col h-full overflow-hidden transition-all duration-300 ${
        isOpen ? "w-80" : "w-0"
      }`}
    >
      <div className="sidebar-scroll flex-1 overflow-y-auto p-3 custom-scrollbar">
        <div className="mb-2 flex items-center justify-between lg:hidden">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">Layers</span>
          <button
            type="button"
            onClick={onCloseDrawer}
            className="grid h-7 w-7 place-items-center rounded-[6px] text-gray-500 hover:bg-white hover:text-gray-800"
            aria-label="Close layers"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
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
    </>
  );
}
