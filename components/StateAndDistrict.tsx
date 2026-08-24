import React, { useState, useMemo } from 'react';
import { 
  CheckCircle2, 
  Search, 
  MapPin, 
  Filter, 
  ChevronDown,
  Globe
} from 'lucide-react';

// --- Internal Component: TitleCheckBox ---
interface TitleCheckBoxProps {
  title?: string | React.ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
  labelClassName?: string;
}
const TitleCheckBox = ({ title, checked, onChange, className = "", labelClassName = "" }:TitleCheckBoxProps) => {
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

const initialState = {
    Uttarpradesh: [
        { title: "Agra (AGR)", checked: false },
        { title: "Aligarh (ALG)", checked: false },
        { title: "Ambedkar Nagar (MBE)", checked: false },
        { title: "Amethi (AMT)", checked: false },
        { title: "Amroha (MRO)", checked: false },
        { title: "Auraiya (URA)", checked: false },
        { title: "Ayodhya (AYD)", checked: false },
        { title: "Azamgarh (AZM)", checked: false },
        { title: "Baghpat (BGH)", checked: false },
        { title: "Bahraich (BHR)", checked: false },
        { title: "Ballia (LLI)", checked: false },
        { title: "Balrampur (ALR)", checked: false },
        { title: "Banda (AND)", checked: false },
        { title: "Barabanki (RAB)", checked: false },
        { title: "Bareilly (BRL)", checked: false },
        { title: "Basti (BST)", checked: false },
        { title: "Bhadohi (BHD)", checked: false },
        { title: "Bijnor (BJN)", checked: false },
        { title: "Budaun (BUD)", checked: false },
        { title: "Bulandshahr (BLN)", checked: false },
        { title: "Chandauli (CHN)", checked: false },
        { title: "Chitrakoot (TRA)", checked: false },
        { title: "Deoria (DRO)", checked: false },
        { title: "Etah (ETH)", checked: false },
        { title: "Etawah (ETW)", checked: false },
        { title: "Farrukhabad (FRR)", checked: false },
        { title: "Fatehpur (FTH)", checked: false },
        { title: "Firozabad (FIR)", checked: false },
        { title: "Gautam Buddha Nagar (GTM)", checked: false },
        { title: "Ghaziabad (GZB)", checked: false },
        { title: "Ghazipur (GHZ)", checked: false },
        { title: "Gonda (GON)", checked: false },
        { title: "Gorakhpur (GRK)", checked: false },
        { title: "Hamirpur (AMI)", checked: false },
        { title: "Hapur (HPR)", checked: false },
        { title: "Hardoi (RDO)", checked: false },
        { title: "Hathras (HTH)", checked: false },
        { title: "Jalaun (JLN)", checked: false },
        { title: "Jaunpur (JNP)", checked: false },
        { title: "Jhansi (ANS)", checked: false },
        { title: "Kannauj (KNN)", checked: false },
        { title: "Kanpur Dehat (NPU)", checked: false },
        { title: "Kanpur Nagar (URX)", checked: false },
        { title: "Kasganj (KSG)", checked: false },
        { title: "Kaushambi (KAU)", checked: false },
        { title: "Kheri (HER)", checked: false },
        { title: "Kushinagar (KUS)", checked: false },
        { title: "Lalitpur (LLT)", checked: false },
        { title: "Lucknow (LCK)", checked: false },
        { title: "Maharajganj (MHR)", checked: false },
        { title: "Mahoba (AHO)", checked: false },
        { title: "Mainpuri (MNP)", checked: false },
        { title: "Mathura (MTH)", checked: false },
        { title: "Mau (MAU)", checked: false },
        { title: "Meerut (MRT)", checked: false },
        { title: "Mirzapur (MRZ)", checked: false },
        { title: "Moradabad (MRD)", checked: false },
        { title: "Muzaffarnagar (UZA)", checked: false },
        { title: "Pilibhit (PLB)", checked: false },
        { title: "Pratapgarh (PRT)", checked: false },
        { title: "Prayagraj (PRY)", checked: false },
        { title: "Rae Bareli (RAE)", checked: false },
        { title: "Rampur (RMP)", checked: false },
        { title: "Saharanpur (ABA)", checked: false },
        { title: "Sambhal (MBH)", checked: false },
        { title: "Sant Kabir Nagar (SNT)", checked: false },
        { title: "Shahjahanpur (AHJ)", checked: false },
        { title: "Shamli (AML)", checked: false },
        { title: "Shrawasti (HRA)", checked: false },
        { title: "Siddharthnagar (SDD)", checked: false },
        { title: "Sitapur (STP)", checked: false },
        { title: "Sonbhadra (SNB)", checked: false },
        { title: "Sultanpur (SLT)", checked: false },
        { title: "Unnao (UNN)", checked: false },
        { title: "Varanasi (VRN)", checked: false }
    ]
};

const StateAndDistrict = () => {
    const [state, setState] = useState(initialState);
    const [searchQuery, setSearchQuery] = useState("");

    // Filter districts based on search
    const filteredDistricts = useMemo(() => {
        return state.Uttarpradesh.filter(d => 
            d.title.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [state.Uttarpradesh, searchQuery]);

    const checkedCount = state.Uttarpradesh.filter(item => item.checked).length;
    const allChecked = checkedCount === state.Uttarpradesh.length && state.Uttarpradesh.length > 0;
    const isIndeterminate = checkedCount > 0 && checkedCount < state.Uttarpradesh.length;

    const handleUttarPradeshCheck = (checked:any) => {
        setState(prev => ({
            ...prev,
            Uttarpradesh: prev.Uttarpradesh.map(item => ({ ...item, checked }))
        }));
    };

    const handleDistrictCheck = (title:any, checked:any) => {
        setState(prev => ({
            ...prev,
            Uttarpradesh: prev.Uttarpradesh.map(item => 
                item.title === title ? { ...item, checked } : item
            )
        }));
    };

    return (
        <div className="h-full flex flex-col bg-gray-50/50">
            {/* Header Section */}
            <div className="p-4 bg-white border-b border-gray-100 space-y-4">


                {/* Search Bar */}
                <div className="relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                    <input 
                        type="text"
                        placeholder="Search district..."
                        className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-transparent rounded-xl text-sm focus:bg-white focus:border-blue-200 focus:ring-4 focus:ring-blue-50 outline-none transition-all"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                {/* Master State Select */}
                <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2 flex-1">
                        <TitleCheckBox
                            title="Uttar Pradesh"
                            labelClassName="text-sm font-bold text-gray-800"
                            checked={allChecked}
                            onChange={handleUttarPradeshCheck}
                        />
                        {isIndeterminate && !allChecked && (
                             <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse ml-[-8px]" />
                        )}
                    </div>
                    <div className="text-[10px] font-medium text-gray-400 bg-gray-50 px-2 py-1 rounded-lg border border-gray-100">
                        {checkedCount} / {state.Uttarpradesh.length}
                    </div>
                </div>
            </div>

            {/* District List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar">
                {filteredDistricts.length > 0 ? (
                    filteredDistricts.map((item) => (
                        <div 
                            key={item.title}
                            className={`group flex items-center p-2.5 rounded-xl border transition-all duration-200 cursor-pointer ${
                                item.checked 
                                ? 'bg-white border-blue-100 shadow-sm shadow-blue-50/50' 
                                : 'bg-transparent border-transparent hover:bg-white/60 hover:border-gray-100'
                            }`}
                        >
                            <TitleCheckBox
                                title={item.title}
                                labelClassName="text-xs"
                                checked={item.checked}
                                onChange={checked => handleDistrictCheck(item.title, checked)}
                            />
                            <div className={`shrink-0 opacity-0 group-hover:opacity-100 transition-opacity ${item.checked ? 'opacity-100' : ''}`}>
                                <MapPin className="w-3 h-3 text-blue-400" />
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                        <div className="p-3 bg-gray-100 rounded-full mb-3">
                            <Filter className="w-5 h-5 text-gray-400" />
                        </div>
                        <p className="text-sm font-medium text-gray-500">District not found</p>
                        <p className="text-xs text-gray-400 mt-1">Check the spelling or try another name</p>
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="p-3 bg-white/80 backdrop-blur-sm border-t border-gray-100">
                <div className="flex items-center justify-between text-[10px] text-gray-400 font-semibold uppercase tracking-widest px-1">
                    <div className="flex items-center gap-1.5">
                        <MapPin className="w-3 h-3" />
                        <span>Regional Scope</span>
                    </div>
                    <span className="text-blue-500 italic">UP-India</span>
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

export default StateAndDistrict;