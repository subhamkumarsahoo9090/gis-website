"use client";

import { Header } from "./Header";
import { Toolbar } from "./Toolbar";
import { Sidebar } from "./Sidebar";
import { useMobileSidebar } from "@/hooks/useMobileSidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { isSidebarOpen, drawerOpen, toggleSidebar, toggleDrawer, closeDrawer } = useMobileSidebar();

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <Header onToggleSidebar={toggleDrawer} sidebarOpen={drawerOpen} />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar isOpen={isSidebarOpen} drawerOpen={drawerOpen} onCloseDrawer={closeDrawer} />
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <Toolbar onToggleSidebar={toggleSidebar} />
          <main className="app-main flex min-h-0 flex-1 flex-col overflow-y-auto bg-[#f6f7f9]">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
