import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  Search,
  Map,
  Filter,
  Layers,
  ChevronDown,
  Navigation,
  Box,
  Car,
  Signpost,
  Square,
  Pipette,
  Wind,
  Droplets,
  Building2,
  Construction,
  AlertTriangle,
  Zap,
  Maximize,
  MapPin,
  Trees,
  Waves,
  Database,
  RailSymbol
} from 'lucide-react';
interface TitleCheckBoxProps {
  title?: string | React.ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  icon?: any;
  className?: string;
  labelClassName?: string;
}
// --- Internal Component: TitleCheckBox ---
const TitleCheckBox: React.FC<TitleCheckBoxProps> = ({
  title = "",
  checked,
  onChange,
  icon: Icon,
  className = "",
  labelClassName = "",
}) => {


  return (
    <div
      className={`flex items-center gap-3 cursor-pointer group select-none w-full ${className}`}
      onClick={(e) => {
        onChange(!checked);
      }}
    >
      {/* Custom Checkbox */}
      <div
        className={`relative flex items-center justify-center w-5 h-5 rounded-md border-2 transition-all duration-200 shrink-0 ${
          checked
            ? 'bg-blue-600 border-blue-600 shadow-sm shadow-blue-200'
            : 'border-gray-300 bg-white group-hover:border-blue-400'
        }`}
      >
        {checked && <CheckCircle2 className="w-4 h-4 text-white" />}
      </div>

      {/* Dynamic Icon */}
      {Icon && (
        <div className={`p-1.5 rounded-lg transition-colors ${checked ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-400 group-hover:text-blue-500'}`}>
          <Icon size={14} />
        </div>
      )}

      {/* Label */}
      {title && (
        <span className={`transition-colors truncate flex-1 ${labelClassName} ${
          checked ? 'text-gray-900 font-semibold' : 'text-gray-500 group-hover:text-blue-600'
        }`}>
          {title}
        </span>
      )}
    </div>
  );
};

const initialState = [
    { title: "Route Indicator", checked: false, icon: Navigation },
    { title: "3D Reference", checked: false, icon: Box },
    { title: "Road", checked: false, icon: Car },
    { title: "Crossing", checked: false, icon: Signpost },
    { title: "Plot Boundary", checked: false, icon: Square },
    { title: "Pit", checked: false, icon: Pipette },
    { title: "Gas Pipeline", checked: false, icon: Wind },
    { title: "Road Edge", checked: false, icon: Maximize },
    { title: "Hydrology", checked: false, icon: Droplets },
    { title: "Buildings", checked: false, icon: Building2 },
    { title: "Culvert", checked: false, icon: Construction },
    { title: "Critical Patch", checked: false, icon: AlertTriangle },
    { title: "Electric Utility", checked: false, icon: Zap },
    { title: "ROW", checked: false, icon: MapPin },
    { title: "Landmark", checked: false, icon: MapPin },
    { title: "Forest", checked: false, icon: Trees },
    { title: "Water Body", checked: false, icon: Waves },
    { title: "UG Utility", checked: false, icon: Database },
    { title: "Double Track Railway Line", checked: false, icon: RailSymbol }
];

const LandbaseLayers = () => {
    const [layers, setLayers] = useState(initialState);
    const [searchQuery, setSearchQuery] = useState("");

    const filteredLayers = useMemo(() => {
        return layers.filter(layer =>
            layer.title.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [layers, searchQuery]);

    const checkedCount = layers.filter(item => item.checked).length;
    const allChecked = checkedCount === layers.length && layers.length > 0;
    const isIndeterminate = checkedCount > 0 && checkedCount < layers.length;

    const handleSelectAll = (checked:any) => {
        setLayers(layers.map(item => ({ ...item, checked })));
    };

    const handleLayerCheck = (title:any, checked:any) => {
        setLayers(layers.map(item =>
            item.title === title ? { ...item, checked } : item
        ));
    };

    return (
        <div className=" h-full flex flex-col bg-gray-50/50">
            {/* Header Section */}
            <div className="p-4 bg-white border-b border-gray-100 space-y-4">

                {/* Search Bar */}
                <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                    <input
                        type="text"
                        placeholder="Search layers..."
                        className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-transparent rounded-xl text-sm focus:bg-white focus:border-blue-200 focus:ring-4 focus:ring-blue-50 outline-none transition-all"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                {/* Master Select Stats */}
                <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                        <TitleCheckBox
                            title={<span className="font-bold text-sm text-gray-700">Select All</span>}
                            checked={allChecked}
                            onChange={handleSelectAll}
                        />
                        {isIndeterminate && !allChecked && (
                             <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse ml-[-8px]" />
                        )}
                    </div>
                    <div className="text-[10px] font-medium text-gray-400 bg-gray-50 px-2 py-1 rounded-lg border border-gray-100">
                        {checkedCount} / {layers.length}
                    </div>
                </div>
            </div>

            {/* Layers List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar">
                {filteredLayers.length > 0 ? (
                    filteredLayers.map((item) => (
                        <div
                            key={item.title}
                            className={`group flex items-center p-2 rounded-xl border transition-all duration-200 cursor-pointer ${
                                item.checked
                                ? 'bg-white border-blue-100 shadow-sm shadow-blue-50/50'
                                : 'bg-transparent border-transparent hover:bg-white/60 hover:border-gray-100'
                            }`}
                        >
                            <TitleCheckBox
                                title={item.title}
                                labelClassName="text-xs"
                                checked={item.checked}
                                icon={item.icon}
                                onChange={checked => handleLayerCheck(item.title, checked)}
                            />
                            <div className={`shrink-0 opacity-0 group-hover:opacity-100 transition-opacity ${item.checked ? 'opacity-100' : ''}`}>
                                <ChevronDown className="w-3.5 h-3.5 text-gray-300" />
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                        <div className="p-3 bg-gray-100 rounded-full mb-3">
                            <Filter className="w-5 h-5 text-gray-400" />
                        </div>
                        <p className="text-sm font-medium text-gray-500">No layers found</p>
                        <p className="text-xs text-gray-400 mt-1">Try a different search term</p>
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="p-3 bg-white/80 backdrop-blur-sm border-t border-gray-100">
                <div className="flex items-center justify-between text-[10px] text-gray-400 font-semibold uppercase tracking-widest px-1">
                    <div className="flex items-center gap-1.5">
                        <Layers className="w-3 h-3" />
                        <span>Landbase Context</span>
                    </div>
                    <span className="text-blue-500">Active</span>
                </div>
            </div>

            <style>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #e2e8f0;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #cbd5e1;
                }
            `}</style>
        </div>
    );
};

export default LandbaseLayers;
