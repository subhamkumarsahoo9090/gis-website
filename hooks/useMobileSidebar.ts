"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

/** Desktop keeps the in-flow sidebar. Phones and tablets use a separate overlay. */
export function useMobileSidebar() {
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  return {
    isSidebarOpen,
    drawerOpen,
    toggleSidebar: () => setIsSidebarOpen((open) => !open),
    toggleDrawer: () => setDrawerOpen((open) => !open),
    closeDrawer: () => setDrawerOpen(false),
  };
}
