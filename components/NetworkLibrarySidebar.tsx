
import React, { useState } from "react";
import { Settings, Users, User, Edit2, Check, HelpCircle } from "lucide-react";
import SingleTabContent from "./SingleTabContent";
import GroupTabContent from "./GroupTabContent";
import { BiSolidNetworkChart } from "react-icons/bi";
import { RxCross2 } from "react-icons/rx";

const NetworkLibrarySidebar = ({ 
  bufferRadius = 50, 
  onBufferRadiusChange = (val:any) => console.log("Radius changed to:", val) ,
  setShowNELibrary=(a:any)=>console.log("Close NE Library")
}) => {
  const [editMode, setEditMode] = useState(false);
  const [inputValue, setInputValue] = useState(bufferRadius);
  const [activeTab, setActiveTab] = useState('single');

  const handleEdit = () => {
    if (editMode) {
      onBufferRadiusChange(inputValue);
    }
    setEditMode(!editMode);
  };

  return (
    <>
     <div className="bg-[#6B5FCF] p-2">

        <div className="flex items-center justify-between mb-1 ">
          <h2 className="text-xl font-bold text-white tracking-tight">Network Library</h2>
          <button className="text-gray-400 hover:text-gray-600 transition-colors">
            <RxCross2  size={20} onClick={()=>setShowNELibrary(false)}/>
          </button>
        </div>
        <p className="text-sm text-white mb-6">Manage your spatial nodes and clusters.</p>
        </div>
    <div className="flex flex-col h-full w-full font-sans antialiased p-4">
      {/* Header Section */}
      <div className="">
       

        {/* Configuration Card */}
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-6">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                <Settings size={14} /> Spatial Config
              </span>
              <button
                onClick={handleEdit}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
                  editMode 
                    ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200 hover:bg-emerald-600' 
                    : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                }`}
              >
                {editMode ? (
                  <><Check size={14} /> Save Changes</>
                ) : (
                  <><Edit2 size={14} /> Edit Radius</>
                )}
              </button>
            </div>

            <div className="flex items-end justify-between">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Point Buffer Radius</label>
                {editMode ? (
                  <div className="relative flex items-center">
                    <input
                      type="number"
                      className="bg-gray-50 border border-indigo-200 rounded-xl px-3 py-2 w-28 text-lg font-bold text-indigo-700 focus:ring-4 focus:ring-indigo-100 focus:border-indigo-400 outline-none transition-all"
                      value={inputValue}
                      min={0}
                      onChange={e => setInputValue(Number(e.target.value))}
                      autoFocus
                    />
                    <span className="ml-2 text-sm font-medium text-gray-400">meters</span>
                  </div>
                ) : (
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black text-gray-800 tracking-tight">{bufferRadius}</span>
                    <span className="text-sm font-medium text-gray-500">meters</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="px-6">
        <div className="flex p-1 bg-gray-200/50 rounded-xl mb-6">
          <button
            className={`flex flex-1 items-center justify-center gap-2 py-2 px-4 rounded-lg text-sm font-bold transition-all duration-200 ${
              activeTab === 'single' 
                ? 'bg-white text-indigo-700 shadow-sm' 
                : 'text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setActiveTab('single')}
          >
            <User size={16} />
            Single
          </button>
          <button
            className={`flex flex-1 items-center justify-center gap-2 py-2 px-4 rounded-lg text-sm font-bold transition-all duration-200 ${
              activeTab === 'group' 
                ? 'bg-white text-indigo-700 shadow-sm' 
                : 'text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setActiveTab('group')}
          >
            <Users size={16} />
            Group
          </button>
        </div>
      </div>

      {/* Tab Content Area */}
      <div className="flex-1 overflow-y-auto">
        <div className="">
          {activeTab === 'single' ? <SingleTabContent /> : <GroupTabContent />}
        </div>
      </div>
    </div>
    </>
  );
};

export default NetworkLibrarySidebar;
