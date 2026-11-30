"use client";

import { ReactNode, useEffect, useRef } from "react";

interface DetailDrawerProps {
  title: string;
  tag: string;
  subtitle: string;
  onClose: () => void;
  children: ReactNode;
  onModify?: () => void;
}

/** Right-side details panel used by Pit and every other asset. */
export function DetailDrawer({ title, tag, subtitle, onClose, children, onModify }: DetailDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="fixed inset-0 z-[2000]">
      <button
        type="button"
        aria-label="Close details"
        className="absolute inset-0 bg-slate-900/35 backdrop-blur-sm detail-backdrop"
        onClick={onClose}
      />
      <div
        className="absolute right-0 bottom-0 z-10 bg-white border-l border-[#e6e8ee] shadow-2xl flex flex-col detail-drawer outline-none"
        style={{ top: 0, width: "40vw" }}
        tabIndex={-1}
        ref={panelRef}
      >
        <style>{`
          @keyframes detail-drawer-in {
            from { transform: translateX(100%); }
            to { transform: translateX(0); }
          }
          .detail-drawer { animation: detail-drawer-in 0.28s ease-out; }
          @keyframes detail-backdrop-in {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          .detail-backdrop { animation: detail-backdrop-in 0.28s ease-out; }
        `}</style>
        <div className="h-1 bg-gradient-to-r from-[#6B5FCF] via-indigo-500 to-sky-400" />
        <div className="px-4 py-3 border-b border-[#eef0f3] bg-gradient-to-b from-[#f5f3ff] to-white">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-gray-900 truncate">{title}</h2>
                <span className="shrink-0 px-2 py-0.5 rounded-[6px] text-[10px] font-semibold uppercase tracking-wide bg-[#6B5FCF]/10 text-[#6B5FCF]">
                  {tag}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5 truncate">{subtitle}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 text-gray-500 hover:text-gray-800 p-1.5 rounded-[6px] hover:bg-white hover:shadow-sm hover:rotate-90 transition-all duration-200"
              aria-label="Close"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">{children}</div>

        {onModify && (
          <div className="px-4 py-2.5 border-t border-[#eef0f3] bg-[#f6f7f9] flex items-center justify-end">
            <button
              type="button"
              onClick={onModify}
              className="h-9 px-4 text-sm font-semibold rounded-[6px] text-white bg-gradient-to-r from-[#6B5FCF] to-indigo-500 shadow-md shadow-indigo-200 hover:from-[#5a4fbf] hover:to-indigo-600 transition-all duration-200"
            >
              Modify Details
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
