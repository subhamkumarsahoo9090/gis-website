"use client";

import { useState } from "react";
import { Header } from "./Header";
import { Toolbar } from "./Toolbar";
import { Sidebar } from "./Sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <Header />
      <Toolbar onToggleSidebar={() => setIsSidebarOpen((open) => !open)} />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar isOpen={isSidebarOpen} />
        <main className="flex-1 overflow-y-auto bg-[#f6f7f9]">
          {children}
        </main>
      </div>
    </div>
  );
}
