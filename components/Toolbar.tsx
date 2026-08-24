"use client";

import React, { useEffect, useRef, useState } from "react";
import SidebarDrawer from "./SidebarDrawer";
import NetworkLibrarySidebar from "./NetworkLibrarySidebar";
import {
  Eye,
  MapPin,
  Navigation,
  Layers,
  Ruler,
  Download,
  Share2,
  Link as LinkIcon,
  Settings,
  Printer,
  History,
  BarChart3,
  Table as TableIcon,
  UploadCloud,
  Box,
  Filter,
  Sun,
  Maximize,
  HelpCircle,
  Menu,
  LucideIcon,
  Wrench,
  ClipboardMinus,
  Merge,
  PanelsLeftBottom,
  Redo,
  TextSearch,
  Network,
  NotepadText,
  SquareKanban,
  Lightbulb,
  Info,
  CalendarRange
} from "lucide-react";
import { PiNotebookDuotone, PiPolygonDuotone } from "react-icons/pi";
import FloatingPopup from "./MinimizePopupScreen";
import FiberCutTracing from "./FiberCutTracing";
import SurveyReport from "./SurveyReport";
import { RiStickyNoteAddLine } from "react-icons/ri";
import {  FaRoute } from "react-icons/fa6";
import { TbBuildingSkyscraper, TbRainbow } from "react-icons/tb";
import { TiExportOutline } from "react-icons/ti";
import { GrInherit } from "react-icons/gr";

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
}

const ToolbarGroup = ({ 
  mainIcon: MainIcon, 
  title, 
  subActions = [], 
  colorClass = "indigo" 
}: ToolbarGroupProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isDropdown = subActions.length > 0;

  // Colors mapping for dynamic themes
  const themes = {
    indigo: "text-indigo-600 bg-indigo-50 border-indigo-100 hover:from-indigo-50 hover:to-purple-50",
    purple: "text-purple-600 bg-purple-50 border-purple-100 hover:from-purple-50 hover:to-pink-50",
    blue: "text-blue-600 bg-blue-50 border-blue-100 hover:from-blue-50 hover:to-cyan-50",
  };

  const activeTheme = themes[colorClass] || themes.indigo;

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
      <button
        onClick={() => isDropdown && setIsOpen(!isOpen)}
        className={`p-2.5 rounded-lg transition-all duration-200 group relative flex items-center justify-center bg-transparent`}
        title={title}
        aria-label={title}
      >
        <span className="transition-colors text-gray-700 group-hover:text-indigo-600" >
          {MainIcon}
        </span>
        {/* Active Indicator Dot for dropdowns */}
        {isOpen && (
          <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 bg-indigo-600 rounded-full"></span>
        )}
      </button>

      {/* Animated Dropdown Menu */}
      {isDropdown && (
        <div
          className={`absolute top-full right-0 mt-3 p-1.5 bg-white rounded-xl shadow-2xl border border-indigo-50 flex gap-1 transition-all duration-300 origin-top transform z-[1010] ${isOpen
              ? 'opacity-100 scale-100 translate-y-0'
              : 'opacity-0 scale-95 -translate-y-4 pointer-events-none'
            }`}
        >
          {subActions.map((action, idx) => (
            <button
              key={idx}
              onClick={() => {
                action.onClick?.();
                setIsOpen(false);
              }}
              className={`flex items-center justify-center p-2.5 rounded-lg transition-all duration-200 group
                ${action.color === 'purple' ? 'hover:bg-purple-50' : 'hover:bg-indigo-50'}
              `}
              title={action.label}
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
          ))}
        </div>
      )}
    </div>
  );
};

interface IconDataItem {
  id: string;
  title: string;
  icon: React.ReactNode;
  subActions: any;
}

interface ToolbarProps {
  onToggleSidebar?: () => void;
}

export function Toolbar({ onToggleSidebar }: ToolbarProps) {
  const [showPopup, setShowPopup] = useState(false);
  const [survayshow, setsurvayshow] = useState(false);
  const [showNELibrary, setShowNELibrary] = useState(false);
  const [bufferRadius, setBufferRadius] = useState(50);

  const iconData: IconDataItem[] = [
    {
      id: "streetview",
      title: "View Modes",
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z" />
        </svg>
      ),
      subActions: [
        { icon: ClipboardMinus, label: "Geo targeted image report" },
        { icon: Eye, label: "Show All targeted Image On Map", color: "purple" },
      ]
    },
    {
      id: "table",
      title: "Mislanious Table",
      icon: <Wrench size={20} />, 
      subActions: [
                { icon:Merge, label: "Merge Tool" },
                { icon: PanelsLeftBottom , label: "Layout", color: "purple" },
                { icon: Redo , label: "Entry Along The Direction", color: "purple" },
      ]
    },
    {
      id: "trecing",
      title: "Fiber Cut Trecing",
      icon: <TextSearch size={20} onClick={() => setShowPopup(e => !e)} />, 
      subActions: []
    },
    {
      id: "reports",
      title: "Survay Reports",
      icon: <svg onClick={() => setsurvayshow(e => !e)} className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>,
      subActions: []
    },
    {
      id: "network",
      title: "Network Ticket",
      icon: <Network size={20} />, 
      subActions: [
        { icon: BarChart3, label: "Ticket Dashboard" },
        { icon: () => <RiStickyNoteAddLine size={18} />, label: "Add Network Ticket", color: "purple" },
        { icon: () => <PiPolygonDuotone size={18} />, label: "Draw Ticket Area", color: "purple" },
      ]
    },
{
      id: "link",
      title: "Fiber Link",
      icon: <LinkIcon size={20} />, 
      subActions: []
    },


    {
      id: "Tracker",
      title: "Location Tracker",
      icon: <FaRoute size={20} />, 
      subActions: []
    },
{
      id: "print",
      title: "Print",
      icon: <Printer size={20} />, 
      subActions: []
    },


    {
      id: "Planing",
      title: "Network Planing",
      icon: <TbRainbow size={20} />, 
      subActions: []
    },


    {
      id: "row",
      title: "Row Report",
      icon: <NotepadText size={20} />, 
      subActions: []
    },
    {
      id: "row",
      title: "BOM/BOQ report",
      icon: <PiNotebookDuotone  size={20} />, 
      subActions: []
    },
 {
      id: "external data view",
      title: "External Data View",
      icon: <SquareKanban size={20} />, 
      subActions: []
    },

 {
      id: "upload",
      title: "Upload",
      icon: <UploadCloud size={20} />, 
      subActions: []
    },
 {
      id: "Building",
      title: "Building Survay",
      icon: <TbBuildingSkyscraper size={20} />, 
      subActions: []
    },
 {
      id: "Export",
      title: "Export",
      icon: <TiExportOutline size={20} />, 
      subActions: []
    },
 {
      id: "Wireline Tools",
      title: "Wireline Tools",
      icon: <GrInherit size={20} />, 
      subActions: []
    },
 {
      id: "Smart Planer",
      title: "Smart Planer",
      icon: <Lightbulb size={20} />, 
      subActions: []
    },
 {
      id: "toggle layers",
      title: "Toggle Layers",
      icon: <Layers  size={20} />, 
      subActions: []
    },
 {
      id: "Information",
      title: "Information",
      icon: <Info size={20} />, 
      subActions: []
    },
    {
      id: "NE Library",
      title: "NE Library",
      icon: <CalendarRange size={20} onClick={() => setShowNELibrary(true)} />, 
      subActions: [
        {
          icon: CalendarRange,
          label: "Open NE Library",
          onClick: () => setShowNELibrary(true)
        }
      ]
    },
  ];

  return (
    <>
      <div className="w-full bg-white border-b-2 border-indigo-100 shadow flex items-center justify-between px-6 py-1.5" style={{minHeight: '40px', height: '40px'}}>
        {/* Left side - Layers section */}
        <button
          onClick={onToggleSidebar}
          className="flex items-center space-x-2 p-2 rounded-lg hover:bg-indigo-50 transition-colors duration-200"
          type="button"
        >
          <Layers size={20} className="text-indigo-600" />
          <span className="text-sm font-semibold text-gray-700">Layers</span>
        </button>

        {/* Right side - Existing toolbar items */}
        <div className="flex items-center space-x-1">
          {iconData.map((group, index) => (
            <ToolbarGroup
              key={index}
              mainIcon={group.icon}
              title={group.title}
              subActions={group.subActions}
            />
          ))}
        </div>
      </div>

      <FloatingPopup 
        title="Fiber Cut Tracing" 
        isOpen={showPopup}
        onClose={() => setShowPopup(false)}
      >
        <FiberCutTracing/>
      </FloatingPopup>

      <FloatingPopup 
        title="Survay Reports" 
        isOpen={survayshow}
        onClose={() => setsurvayshow(false)}
      >
        <SurveyReport/>
      </FloatingPopup>

      <SidebarDrawer isOpen={showNELibrary} onClose={() => setShowNELibrary(false)}>
        <NetworkLibrarySidebar
          bufferRadius={bufferRadius}
          onBufferRadiusChange={setBufferRadius}
          setShowNELibrary={setShowNELibrary}
        />
      </SidebarDrawer>
    </>
  );
}