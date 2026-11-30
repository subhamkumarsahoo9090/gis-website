import React, { useState } from "react";
import { Check, Pencil } from "lucide-react";
import SingleTabContent from "./SingleTabContent";
import GroupTabContent from "./GroupTabContent";

const NetworkLibrarySidebar = ({
  bufferRadius = 50,
  onBufferRadiusChange = (val: number) => console.log("Radius changed to:", val),
  setShowNELibrary = (_open: boolean) => console.log("Close NE Library"),
}) => {
  const [editMode, setEditMode] = useState(false);
  const [inputValue, setInputValue] = useState(bufferRadius);
  const [activeTab, setActiveTab] = useState<"single" | "group">("single");

  const handleEdit = () => {
    if (editMode) onBufferRadiusChange(Number(inputValue) || 0);
    setEditMode(!editMode);
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="h-1 bg-gradient-to-r from-[#6B5FCF] via-indigo-500 to-sky-400" />
      <div className="border-b border-[#eef0f3] bg-gradient-to-b from-[#f5f3ff] to-white px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-base font-semibold text-gray-900">Network Library</h2>
              <span className="shrink-0 rounded-[6px] bg-[#6B5FCF]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#6B5FCF]">
                Library
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-gray-500">Manage spatial nodes and clusters</p>
          </div>
          <button
            type="button"
            onClick={() => setShowNELibrary(false)}
            className="shrink-0 rounded-[6px] p-1.5 text-gray-500 transition-all duration-200 hover:rotate-90 hover:bg-white hover:text-gray-800 hover:shadow-sm"
            aria-label="Close"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
        <div className="rounded-[6px] border border-[#e6e8ee] bg-white px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-medium uppercase tracking-wide text-gray-500">Point buffer radius</p>
            <button
              type="button"
              onClick={handleEdit}
              className={`inline-flex h-7 items-center gap-1 rounded-[6px] px-2 text-[11px] font-semibold ${
                editMode ? "bg-[#6B5FCF] text-white" : "bg-[#f5f3ff] text-[#6B5FCF] hover:bg-[#ece9ff]"
              }`}
            >
              {editMode ? <Check size={12} /> : <Pencil size={12} />}
              {editMode ? "Save" : "Edit"}
            </button>
          </div>
          {editMode ? (
            <div className="mt-2 flex items-center gap-2">
              <input
                type="number"
                min={0}
                value={inputValue}
                onChange={(event) => setInputValue(Number(event.target.value))}
                className="h-9 w-28 rounded-[6px] border border-[#e6e8ee] px-3 text-sm font-semibold text-gray-900 outline-none focus:border-[#6B5FCF] focus:ring-2 focus:ring-[#6B5FCF]/20"
                autoFocus
              />
              <span className="text-xs text-gray-500">meters</span>
            </div>
          ) : (
            <p className="mt-1 text-lg font-semibold text-gray-900">
              {bufferRadius}
              <span className="ml-1 text-xs font-medium text-gray-500">meters</span>
            </p>
          )}
        </div>

        <div className="flex gap-1 rounded-[6px] bg-[#f6f7f9] p-1">
          {(["single", "group"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`h-8 flex-1 rounded-[6px] text-sm font-semibold capitalize ${
                activeTab === tab ? "bg-white text-[#6B5FCF] shadow-sm" : "text-gray-500 hover:text-gray-800"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === "single" ? <SingleTabContent /> : <GroupTabContent />}
      </div>
    </div>
  );
};

export default NetworkLibrarySidebar;
