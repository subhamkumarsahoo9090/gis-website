"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { ExternalDataPanel } from "./ExternalDataPanel";
import { setExternalPanelOpen, useExternalData } from "@/lib/externalData";
import { useAuth } from "@/context/contextProvider";
import { LucideIcon, ChartLine, NotepadText } from "lucide-react";
import RowReportPopup from "./RowReportPopup";

interface TipStyle {
  top: number;
  left: number;
  caret: number;
  visibility: "hidden" | "visible";
}

function FeatureTooltip({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [style, setStyle] = useState<TipStyle>({
    top: 0,
    left: 0,
    caret: 0,
    visibility: "hidden",
  });

  const show = () => setOpen(true);

  const hide = () => setOpen(false);

  useLayoutEffect(() => {
    if (!open) return;
    const anchor = anchorRef.current;
    const tip = tipRef.current;
    if (!anchor || !tip) return;

    const anchorBox = anchor.getBoundingClientRect();
    const tipBox = tip.getBoundingClientRect();
    const center = anchorBox.left + anchorBox.width / 2;
    const margin = 8;
    let left = center - tipBox.width / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - tipBox.width - margin));

    setStyle({
      top: anchorBox.top - tipBox.height - 6,
      left,
      caret: center - left,
      visibility: "visible",
    });
  }, [open, label]);

  return (
    <span
      ref={anchorRef}
      className="inline-flex"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {open &&
        createPortal(
          <div
            ref={tipRef}
            role="tooltip"
            className="fixed z-[5000] pointer-events-none"
            style={{ top: style.top, left: style.left, visibility: style.visibility }}
          >
            <div className="relative bg-[#222] text-white text-[12px] leading-tight font-normal px-2 py-1.5 rounded-[4px] whitespace-nowrap shadow-[0_2px_6px_rgba(0,0,0,0.35)]">
              {label}
              <span
                className="absolute top-full h-0 w-0 -translate-x-1/2 border-x-[5px] border-x-transparent border-t-[5px] border-t-[#222]"
                style={{ left: style.caret }}
              />
            </div>
          </div>,
          document.body
        )}
    </span>
  );
}

interface SubAction {
  icon: LucideIcon;
  label: string;
  color?: "purple" | "indigo";
  onClick?: () => void;
}

interface ToolbarGroupProps {
  mainIcon: React.ReactNode;
  title: string;
  subActions?: SubAction[];
  colorClass?: "indigo" | "purple" | "blue";
  onClick?: () => void;
  active?: boolean;
}

const ToolbarGroup = ({
  mainIcon: MainIcon,
  title,
  subActions = [],
  onClick,
  active = false,
}: ToolbarGroupProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isDropdown = subActions.length > 0;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <FeatureTooltip label={title}>
        <button
          onClick={() => (isDropdown ? setIsOpen(!isOpen) : onClick?.())}
          className={`p-2.5 rounded-lg transition-all duration-200 group relative flex items-center justify-center bg-transparent`}
          aria-label={title}
        >
          <span className={`transition-colors ${active ? "text-indigo-600" : "text-gray-700 group-hover:text-indigo-600"}`}>
            {MainIcon}
          </span>
          {(isOpen || active) && (
            <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 bg-indigo-600 rounded-full"></span>
          )}
        </button>
      </FeatureTooltip>

      {/* Animated Dropdown Menu */}
      {isDropdown && (
        <div
          className={`absolute top-full right-0 mt-3 p-1.5 bg-white rounded-xl shadow-2xl border border-indigo-50 flex gap-1 transition-all duration-300 origin-top transform z-[1010] ${isOpen
              ? 'opacity-100 scale-100 translate-y-0'
              : 'opacity-0 scale-95 -translate-y-4 pointer-events-none'
            }`}
        >
          {subActions.map((action, idx) => (
            <FeatureTooltip key={idx} label={action.label}>
              <button
                onClick={() => {
                  action.onClick?.();
                  setIsOpen(false);
                }}
                className={`flex items-center justify-center p-2.5 rounded-lg transition-all duration-200 group
                  ${action.color === 'purple' ? 'hover:bg-purple-50' : 'hover:bg-indigo-50'}
                `}
                aria-label={action.label}
              >
                <div className={`p-1.5 rounded-md transition-colors
                  ${action.color === 'purple'
                    ? 'bg-purple-100 text-purple-600 group-hover:bg-purple-600 group-hover:text-white'
                    : 'bg-indigo-100 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white'}
                ` } >
                  <action.icon size={18} />
                </div>
              </button>
            </FeatureTooltip>
          ))}
        </div>
      )}
    </div>
  );
};

function ExternalDataIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12h6.5" />
      <path d="M5 8.5 8.5 12 5 15.5" />
      <rect x="11" y="4" width="10" height="16" rx="2" />
      <path d="M14 8.5h4" />
      <path d="M14 12h4" />
      <path d="M14 15.5h3" />
    </svg>
  );
}

interface IconDataItem {
  id: string;
  title: string;
  icon: React.ReactNode;
  subActions: any;
  onClick?: () => void;
  active?: boolean;
}

interface ToolbarProps {
  onToggleSidebar?: () => void;
}

export function Toolbar({ onToggleSidebar }: ToolbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { depthPick, setDepthPick, toggleLayer } = useAuth();
  const [showRowReport, setShowRowReport] = useState(false);
  const { panelOpen } = useExternalData();

  const iconData: IconDataItem[] = [
    {
      id: "depth-graph",
      title: depthPick ? "Cancel map selection" : "Depth graph from the map",
      icon: <ChartLine size={20} />,
      subActions: [],
      active: depthPick,
      onClick: () => {
        if (depthPick) {
          setDepthPick(false);
          return;
        }
        toggleLayer("Trench", true);
        setDepthPick(true);
        if (pathname !== "/") router.push("/");
      },
    },
    {
      id: "row",
      title: "Row Report",
      icon: <NotepadText size={20} />,
      subActions: [],
      onClick: () => setShowRowReport(true),
    },
    {
      id: "external data view",
      title: "External Data View",
      icon: <ExternalDataIcon />,
      subActions: [],
      active: panelOpen,
      onClick: () => setExternalPanelOpen(!panelOpen),
    },
  ];

  return (
    <>
      <div className="app-toolbar w-full bg-[#f6f7f9] border-b border-gray-200 flex items-center justify-end px-6 py-1.5" style={{minHeight: '40px', height: '40px'}}>
        <div className="flex items-center space-x-1">
          {iconData.map((group, index) => (
            <ToolbarGroup
              key={index}
              mainIcon={group.icon}
              title={group.title}
              subActions={group.subActions}
              onClick={group.onClick}
              active={group.active}
            />
          ))}
        </div>
      </div>

      <ExternalDataPanel open={panelOpen} onClose={() => setExternalPanelOpen(false)} />

      {showRowReport && <RowReportPopup onClose={() => setShowRowReport(false)} />}
    </>
  );
}