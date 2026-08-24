import React, { useEffect, useState } from "react";
import { X, MapPin, Globe, Building, Map, Save, Plus } from "lucide-react";
import { regionService } from "@/services/region.service";

interface Props {
  open: boolean;
  onClose: () => void;
}

const AddRegionPopup: React.FC<Props> = ({ open, onClose }) => {
  const [activeSection, setActiveSection] = useState<string>("region");

  // Regions data
  const [regions, setRegions] = useState<any[]>([]);
  const [loadingRegions, setLoadingRegions] = useState(false);
  const [savingRegion, setSavingRegion] = useState(false);

  // Provinces data
  const [provinces, setProvinces] = useState<any[]>([]);
  const [loadingProvinces, setLoadingProvinces] = useState(false);
  const [savingProvince, setSavingProvince] = useState(false);

  // All provinces for block selection
  const [allProvinces, setAllProvinces] = useState<any[]>([]);
  const [loadingAllProvinces, setLoadingAllProvinces] = useState(false);
  const [savingBlock, setSavingBlock] = useState(false);

  const [blocks, setBlocks] = useState<any[]>([]);
  const [loadingBlocks, setLoadingBlocks] = useState(false);

  // All blocks for location selection
  const [allBlocks, setAllBlocks] = useState<any[]>([]);
  const [loadingAllBlocks, setLoadingAllBlocks] = useState(false);
  const [savingLocation, setSavingLocation] = useState(false);

  // Form states
  const [regionName, setRegionName] = useState("");
  const [provinceName, setProvinceName] = useState("");
  const [selectedRegion, setSelectedRegion] = useState("");
  const [blockCode, setBlockCode] = useState("");
  const [selectedProvince, setSelectedProvince] = useState("");
  const [locationName, setLocationName] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [selectedBlock, setSelectedBlock] = useState("");

  // Fetch regions and all provinces when popup opens
  useEffect(() => {
    if (open) {
      fetchRegions();
      fetchAllProvinces();
      fetchAllBlocks();
    }
  }, [open]);

  // Reset form when closing
  useEffect(() => {
    if (!open) {
      setTimeout(() => {
        setRegionName("");
        setProvinceName("");
        setSelectedRegion("");
        setBlockCode("");
        setSelectedProvince("");
        setLocationName("");
        setLat("");
        setLng("");
        setSelectedBlock("");
        setActiveSection("region");
      }, 300);
    }
  }, [open]);

  // Fetch provinces when region is selected
  useEffect(() => {
    if (selectedRegion) {
      fetchProvincesByRegion(selectedRegion);
    } else {
      setProvinces([]);
    }
  }, [selectedRegion]);

  // Fetch blocks when province is selected
  useEffect(() => {
    if (selectedProvince) {
      fetchBlocksByProvince(selectedProvince);
    } else {
      setBlocks([]);
    }
  }, [selectedProvince]);

  const fetchRegions = async () => {
    setLoadingRegions(true);
    try {
      const response = await regionService.getRegions();
      setRegions(response.data.data);
    } catch (error) {
      console.error("Failed to fetch regions:", error);
    } finally {
      setLoadingRegions(false);
    }
  };

  const handleSaveRegion = async () => {
    if (!regionName.trim()) return;
    setSavingRegion(true);
    try {
      await regionService.createRegion({ name: regionName.trim() });
      setRegionName("");
      await fetchRegions(); // Refresh the list
    } catch (error) {
      console.error("Failed to save region:", error);
    } finally {
      setSavingRegion(false);
    }
  };

  const fetchProvincesByRegion = async (regionId: string) => {
    setLoadingProvinces(true);
    try {
      const response = await regionService.getProvincesByRegion(regionId);
      setProvinces(response.data.data);
    } catch (error) {
      console.error("Failed to fetch provinces:", error);
    } finally {
      setLoadingProvinces(false);
    }
  };

  const handleSaveProvince = async () => {
    if (!provinceName.trim() || !selectedRegion) return;
    setSavingProvince(true);
    try {
      await regionService.createProvince({ name: provinceName.trim(), regionId: selectedRegion });
      setProvinceName("");
      await fetchProvincesByRegion(selectedRegion); // Refresh the list
      await fetchAllProvinces(); // Refresh all provinces
    } catch (error) {
      console.error("Failed to save province:", error);
    } finally {
      setSavingProvince(false);
    }
  };

  const fetchAllProvinces = async () => {
    setLoadingAllProvinces(true);
    try {
      const response = await regionService.getAllProvinces();
      setAllProvinces(response.data.data);
    } catch (error) {
      console.error("Failed to fetch all provinces:", error);
    } finally {
      setLoadingAllProvinces(false);
    }
  };

  const handleSaveBlock = async () => {
    if (!blockCode.trim() || !selectedProvince) return;
    setSavingBlock(true);
    try {
      await regionService.createBlock({ code: blockCode.trim(), provinceId: selectedProvince });
      setBlockCode("");
      setSelectedProvince("");
      // Optionally refresh blocks list if needed
      await fetchBlocksByProvince(selectedProvince);
    } catch (error) {
      console.error("Failed to save block:", error);
    } finally {
      setSavingBlock(false);
    }
  };

  const fetchBlocksByProvince = async (provinceId: string) => {
    setLoadingBlocks(true);
    try {
      const response = await regionService.getBlocksByProvince(provinceId);
      setBlocks(response.data.data);
    } catch (error) {
      console.error("Failed to fetch blocks:", error);
    } finally {
      setLoadingBlocks(false);
    }
  };

  const fetchAllBlocks = async () => {
    setLoadingAllBlocks(true);
    try {
      const response = await regionService.getAllBlocks();
      console.log("Fetched all blocks:", response.data.data);
      setAllBlocks(response.data.data);
    } catch (error) {
      console.error("Failed to fetch all blocks:", error);
    } finally {
      setLoadingAllBlocks(false);
    }
  };

  const handleSaveLocation = async () => {
    if (!locationName.trim() || !selectedBlock || !lat.trim() || !lng.trim()) return;
    setSavingLocation(true);
    try {
      await regionService.createLocation({
        name: locationName.trim(),
        latitude: lat.trim(),
        longitude: lng.trim(),
        blockId: selectedBlock
      });
      setLocationName("");
      setLat("");
      setLng("");
      setSelectedBlock("");
      // Optionally refresh all blocks if needed
      await fetchAllBlocks();
    } catch (error) {
      console.error("Failed to save location:", error);
    } finally {
      setSavingLocation(false);
    }
  };

  if (!open) return null;

  const navigationTabs = [
    { id: "region", label: "Region", icon: <Globe size={18} /> },
    { id: "province", label: "Province", icon: <Map size={18} /> },
    { id: "block", label: "Block", icon: <Building size={18} /> },
    { id: "location", label: "Location", icon: <MapPin size={18} /> },
  ];

  const filteredProvinces = provinces;

  const filteredBlocks = blocks;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
      <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl transform transition-all duration-300 scale-100 opacity-100">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-gradient-to-r from-indigo-50 to-white border-b rounded-t-2xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <MapPin className="text-indigo-600" size={24} />
                Location Management
              </h2>
              <p className="text-gray-600 text-sm mt-1">
                Add and manage geographical hierarchy
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors duration-200"
              aria-label="Close"
            >
              <X size={24} className="text-gray-500 hover:text-gray-800" />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex space-x-1 mt-6 bg-gray-100 p-1 rounded-xl">
            {navigationTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveSection(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg flex-1 text-sm font-medium transition-all duration-200 ${
                  activeSection === tab.id
                    ? "bg-white text-indigo-600 shadow-sm"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {/* ADD REGION */}
          <section className={`mb-8 transition-all duration-300 ${activeSection === "region" ? "block" : "hidden"}`}>
            <div className="bg-gradient-to-br from-white to-indigo-50 border border-indigo-100 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-indigo-100 rounded-lg">
                  <Globe className="text-indigo-600" size={20} />
                </div>
                <div>
                  <h3 className="font-semibold text-lg text-gray-900">Add New Region</h3>
                  <p className="text-sm text-gray-600">Create a new geographical region</p>
                </div>
              </div>
              
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Region Name
                  </label>
                  <input
                    value={regionName}
                    onChange={(e) => setRegionName(e.target.value)}
                    placeholder="Enter region name (e.g., North Region)"
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    onClick={handleSaveRegion}
                    disabled={savingRegion || !regionName.trim()}
                    className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white px-6 py-3 rounded-lg font-medium hover:from-indigo-700 hover:to-indigo-800 transition-all duration-200 shadow-sm hover:shadow flex items-center gap-2 min-w-[100px] justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Save size={18} />
                    {savingRegion ? "Saving..." : "Save"}
                  </button>
                </div>
              </div>
            </div>

            {/* Existing Regions */}
            <div className="mt-6">
              <h4 className="text-sm font-medium text-gray-700 mb-3">Existing Regions ({regions.length})</h4>
              {loadingRegions ? (
                <div className="text-center py-4 text-gray-500">Loading regions...</div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {regions.map((region) => (
                    <div key={region._id} className="bg-gray-50 border border-gray-200 rounded-lg p-3 flex items-center justify-between hover:bg-white hover:border-gray-300 transition-colors">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-indigo-500 rounded-full"></div>
                        <span className="font-medium">{region.name}</span>
                      </div>
                      <span className="text-xs text-gray-500 px-2 py-1 bg-gray-100 rounded">ID: {region._id}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* ADD PROVINCE */}
          <section className={`mb-8 transition-all duration-300 ${activeSection === "province" ? "block" : "hidden"}`}>
            <div className="bg-gradient-to-br from-white to-blue-50 border border-blue-100 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Map className="text-blue-600" size={20} />
                </div>
                <div>
                  <h3 className="font-semibold text-lg text-gray-900">Add New Province</h3>
                  <p className="text-sm text-gray-600">Create a province within a region</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Region
                  </label>
                  <select
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white"
                    value={selectedRegion}
                    onChange={(e) => setSelectedRegion(e.target.value)}
                  >
                    <option value="">Choose a region</option>
                    {regions.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Province Name
                  </label>
                  <input
                    value={provinceName}
                    onChange={(e) => setProvinceName(e.target.value)}
                    placeholder="Enter province name"
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                  />
                </div>
                
                <div className="flex items-end">
                  <button
                    onClick={handleSaveProvince}
                    disabled={savingProvince || !provinceName.trim() || !selectedRegion}
                    className="bg-gradient-to-r from-blue-600 to-blue-700 text-white w-full py-3 rounded-lg font-medium hover:from-blue-700 hover:to-blue-800 transition-all duration-200 shadow-sm hover:shadow flex items-center gap-2 justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Save size={18} />
                    {savingProvince ? "Saving..." : "Save Province"}
                  </button>
                </div>
              </div>
            </div>

            {/* Filtered Provinces */}
            <div className="mt-6">
              <h4 className="text-sm font-medium text-gray-700 mb-3">
                {selectedRegion ? `Provinces in ${regions.find(r => r._id === selectedRegion)?.name}` : 'All Provinces'} ({filteredProvinces.length})
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredProvinces.map((province) => (
                  <div key={province._id} className="bg-gray-50 border border-gray-200 rounded-lg p-4 hover:bg-white hover:border-gray-300 transition-colors">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                          <span className="font-medium">{province.name}</span>
                        </div>
                        <div className="flex items-center gap-1 mt-2 text-sm text-gray-600">
                          <Globe size={14} />
                          <span>Region: {province.region.name}</span>
                        </div>
                      </div>
                      <span className="text-xs px-2 py-1 bg-blue-50 text-blue-700 rounded">ID: {province._id}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ADD BLOCK */}
          <section className={`mb-8 transition-all duration-300 ${activeSection === "block" ? "block" : "hidden"}`}>
            <div className="bg-gradient-to-br from-white to-emerald-50 border border-emerald-100 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-emerald-100 rounded-lg">
                  <Building className="text-emerald-600" size={20} />
                </div>
                <div>
                  <h3 className="font-semibold text-lg text-gray-900">Add New Block</h3>
                  <p className="text-sm text-gray-600">Create block codes within provinces</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Province
                  </label>
                  <select
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200 bg-white"
                    value={selectedProvince}
                    onChange={(e) => setSelectedProvince(e.target.value)}
                  >
                    <option value="">Choose a province</option>
                    {allProvinces.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Block Code
                  </label>
                  <input
                    value={blockCode}
                    onChange={(e) => setBlockCode(e.target.value)}
                    placeholder="Enter block code (e.g., BLK-001)"
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all duration-200"
                  />
                </div>
                
                <div className="flex items-end">
                  <button
                    onClick={handleSaveBlock}
                    disabled={savingBlock || !blockCode.trim() || !selectedProvince}
                    className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white w-full py-3 rounded-lg font-medium hover:from-emerald-700 hover:to-emerald-800 transition-all duration-200 shadow-sm hover:shadow flex items-center gap-2 justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Save size={18} />
                    {savingBlock ? "Saving..." : "Save Block"}
                  </button>
                </div>
              </div>
            </div>

            {/* Filtered Blocks */}
            <div className="mt-6">
              <h4 className="text-sm font-medium text-gray-700 mb-3">
                {selectedProvince ? `Blocks in ${allProvinces.find(p => p._id === selectedProvince)?.name}` : 'All Blocks'} ({filteredBlocks.length})
              </h4>
              {loadingBlocks ? (
                <div className="text-center py-4 text-gray-500">Loading blocks...</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredBlocks.map((block) => {
                    const province = allProvinces.find(p => p._id === selectedProvince);
                    return (
                      <div key={block._id} className="bg-gray-50 border border-gray-200 rounded-lg p-4 hover:bg-white hover:border-gray-300 transition-colors">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                            <span className="font-medium">{block.code}</span>
                          </div>
                          <span className="text-xs px-2 py-1 bg-emerald-50 text-emerald-700 rounded">ID: {block._id}</span>
                        </div>
                        <div className="text-sm text-gray-600 flex items-center gap-1">
                          <Map size={14} />
                          <span>Province: {province?.name}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* ADD LOCATION */}
          <section className={`transition-all duration-300 ${activeSection === "location" ? "block" : "hidden"}`}>
            <div className="bg-gradient-to-br from-white to-purple-50 border border-purple-100 rounded-xl p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <MapPin className="text-purple-600" size={20} />
                </div>
                <div>
                  <h3 className="font-semibold text-lg text-gray-900">Add New Location</h3>
                  <p className="text-sm text-gray-600">Add precise locations with coordinates</p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Block
                    </label>
                    <select
                      className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 bg-white"
                      value={selectedBlock}
                      onChange={(e) => setSelectedBlock(e.target.value)}
                    >
                      <option value="">Choose a block</option>
                      {allBlocks.map((b) => (
                        <option key={b._id} value={b._id}>
                          {b.code}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Location Name
                    </label>
                    <input
                      value={locationName}
                      onChange={(e) => setLocationName(e.target.value)}
                      placeholder="Enter location name"
                      className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                    />
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Latitude
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={lat}
                        onChange={(e) => setLat(e.target.value)}
                        placeholder="e.g., 33.6844"
                        className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Longitude
                      </label>
                      <input
                        type="number"
                        step="any"
                        value={lng}
                        onChange={(e) => setLng(e.target.value)}
                        placeholder="e.g., 73.0479"
                        className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200"
                      />
                    </div>
                  </div>
                  
                  <div className="bg-purple-50 border border-purple-100 rounded-lg p-4 mt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-purple-900">Coordinates Preview</p>
                        <p className="text-sm text-purple-700">
                          {lat && lng ? `${lat}, ${lng}` : 'Enter latitude and longitude'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-purple-900">Block Selected</p>
                        <p className="text-sm text-purple-700">
                          {selectedBlock ? allBlocks.find(b => b._id === selectedBlock)?.code : 'None'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="mt-6">
                <button
                  onClick={handleSaveLocation}
                  disabled={savingLocation || !locationName.trim() || !selectedBlock || !lat.trim() || !lng.trim()}
                  className="bg-gradient-to-r from-purple-600 to-purple-700 text-white w-full py-3 rounded-lg font-medium hover:from-purple-700 hover:to-purple-800 transition-all duration-200 shadow-sm hover:shadow flex items-center gap-2 justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save size={18} />
                  {savingLocation ? "Saving..." : "Save Location"}
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        {/* <div className="border-t bg-gray-50 rounded-b-2xl p-4">
          <div className="flex justify-between items-center">
            <div className="text-sm text-gray-600">
              Total: {regions.length} Regions • {provinces.length} Provinces • {blocks.length} Blocks
            </div>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors duration-200 font-medium"
              >
                Cancel
              </button>
              <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors duration-200 font-medium flex items-center gap-2">
                <Plus size={18} />
                Add All
              </button>
            </div>
          </div>
        </div> */}
      </div>
    </div>
  );
};

export default AddRegionPopup;