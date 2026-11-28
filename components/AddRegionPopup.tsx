"use client";
import React, { useEffect, useState } from "react";
import { MapPin, Globe, Building, Map, Save, Search } from "lucide-react";
import { regionService } from "@/services/region.service";

const fieldClass =
  "h-10 w-full px-3 text-sm border border-[#e6e8ee] rounded-[6px] bg-white outline-none focus:ring-2 focus:ring-[#6B5FCF]/25 focus:border-[#6B5FCF]";

const saveButtonClass =
  "h-10 px-3 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-white bg-[#6B5FCF] rounded-[6px] hover:bg-[#5D4FBF] disabled:opacity-60 shrink-0";

function StatCard({ label, count, tone }: { label: string; count: number; tone: string }) {
  return (
    <div className="bg-white border border-[#e6e8ee] rounded-[6px] px-3 py-2">
      <p className="text-[11px] font-medium text-gray-500">{label}</p>
      <p className={`text-lg font-semibold leading-tight ${tone}`}>{count}</p>
    </div>
  );
}

const AddRegionPopup = () => {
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
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetchRegions();
    fetchAllProvinces();
    fetchAllBlocks();
  }, []);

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

  const q = query.trim().toLowerCase();
  const visibleRegions = regions.filter(
    (region) => !q || String(region.name || "").toLowerCase().includes(q)
  );
  const visibleProvinces = provinces.filter(
    (province) => !q || String(province.name || "").toLowerCase().includes(q)
  );
  const visibleBlocks = blocks.filter(
    (block) =>
      !q ||
      String(block.code || "").toLowerCase().includes(q) ||
      String(block.name || "").toLowerCase().includes(q)
  );

  const navigationTabs = [
    { id: "region", label: "Region", icon: Globe },
    { id: "province", label: "Province", icon: Map },
    { id: "block", label: "Block", icon: Building },
    { id: "location", label: "Location", icon: MapPin },
  ];

  const sectionCopy = {
    region: { title: "Add region", hint: "Create a geographical region." },
    province: { title: "Add province", hint: "Create a province inside a region." },
    block: { title: "Add block", hint: "Create a block code inside a province." },
    location: { title: "Add location", hint: "Add a location with coordinates." },
  } as const;

  const copy = sectionCopy[activeSection as keyof typeof sectionCopy];

  const openSection = (id: string) => {
    setActiveSection(id);
    setQuery("");
  };

  const selectedRegionName = regions.find((region) => region._id === selectedRegion)?.name;
  const selectedProvinceName = allProvinces.find((province) => province._id === selectedProvince)?.name;

  return (
    <div className="px-4 py-4">
      <div className="mb-3">
        <h1 className="text-lg font-semibold text-gray-900 leading-tight">Add Region</h1>
        <p className="text-xs text-gray-500 mt-0.5">
          Manage regions, provinces, blocks, and locations.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-3">
        <StatCard label="Regions" count={regions.length} tone="text-[#6B5FCF]" />
        <StatCard label="Provinces" count={allProvinces.length} tone="text-blue-600" />
        <StatCard label="Blocks" count={allBlocks.length} tone="text-emerald-600" />
      </div>

      <div className="bg-white border border-[#e6e8ee] rounded-[6px]">
        <div className="grid grid-cols-4 gap-1 p-2 border-b border-[#eef0f3]">
          {navigationTabs.map((tab) => {
            const Icon = tab.icon;
            const selected = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => openSection(tab.id)}
                className={`h-9 inline-flex items-center justify-center gap-1.5 rounded-[6px] text-sm font-medium transition-colors ${
                  selected ? "bg-[#6B5FCF] text-white" : "text-gray-600 hover:bg-[#f6f7f9]"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="px-4 py-3 border-b border-[#eef0f3]">
          <h2 className="text-sm font-semibold text-gray-900">{copy.title}</h2>
          <p className="text-xs text-gray-500">{copy.hint}</p>
        </div>

        <div>
          <section className={activeSection === "region" ? "block" : "hidden"}>
            <div className="p-4 grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-end border-b border-[#eef0f3]">
              <label className="block">
                <span className="block text-xs font-medium text-gray-600 mb-1">Region name</span>
                <input
                  value={regionName}
                  onChange={(e) => setRegionName(e.target.value)}
                  placeholder="Enter region name"
                  className={fieldClass}
                />
              </label>
              <button
                type="button"
                onClick={handleSaveRegion}
                disabled={savingRegion || !regionName.trim()}
                className={saveButtonClass}
              >
                <Save className="w-4 h-4" />
                {savingRegion ? "Saving..." : "Save"}
              </button>
            </div>
            <ListToolbar
              label={`Existing regions (${regions.length})`}
              query={query}
              onQuery={setQuery}
              placeholder="Search regions"
            />
            <table className="w-full">
              <thead>
                <tr className="bg-[#f7f8fa] border-b border-[#eef0f3]">
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500 w-16">SR No</th>
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500">Region</th>
                </tr>
              </thead>
              <tbody>
                {loadingRegions ? (
                  <EmptyRow colSpan={2}>Loading regions...</EmptyRow>
                ) : regions.length === 0 ? (
                  <EmptyRow colSpan={2}>No regions yet</EmptyRow>
                ) : visibleRegions.length === 0 ? (
                  <EmptyRow colSpan={2}>No regions match this search</EmptyRow>
                ) : (
                  visibleRegions.map((region, index) => (
                    <tr key={region._id} className="border-b border-[#f1f2f4] last:border-0 hover:bg-[#fafafa]">
                      <td className="py-2.5 px-3 text-sm text-gray-500">{index + 1}</td>
                      <td className="py-2.5 px-3 text-sm font-medium text-gray-900">{region.name}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>

          <section className={activeSection === "province" ? "block" : "hidden"}>
            <div className="p-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-3 items-end border-b border-[#eef0f3]">
              <label className="block">
                <span className="block text-xs font-medium text-gray-600 mb-1">Region</span>
                <select
                  className={fieldClass}
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                >
                  <option value="">Choose a region</option>
                  {regions.map((region) => (
                    <option key={region._id} value={region._id}>
                      {region.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-gray-600 mb-1">Province name</span>
                <input
                  value={provinceName}
                  onChange={(e) => setProvinceName(e.target.value)}
                  placeholder="Enter province name"
                  className={fieldClass}
                />
              </label>
              <button
                type="button"
                onClick={handleSaveProvince}
                disabled={savingProvince || !provinceName.trim() || !selectedRegion}
                className={saveButtonClass}
              >
                <Save className="w-4 h-4" />
                {savingProvince ? "Saving..." : "Save"}
              </button>
            </div>
            <ListToolbar
              label={
                selectedRegion
                  ? `Provinces in ${selectedRegionName} (${provinces.length})`
                  : "Provinces"
              }
              query={query}
              onQuery={setQuery}
              placeholder="Search provinces"
            />
            <table className="w-full">
              <thead>
                <tr className="bg-[#f7f8fa] border-b border-[#eef0f3]">
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500 w-16">SR No</th>
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500">Province</th>
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500">Region</th>
                </tr>
              </thead>
              <tbody>
                {!selectedRegion ? (
                  <EmptyRow colSpan={3}>Choose a region to see its provinces</EmptyRow>
                ) : loadingProvinces ? (
                  <EmptyRow colSpan={3}>Loading provinces...</EmptyRow>
                ) : provinces.length === 0 ? (
                  <EmptyRow colSpan={3}>No provinces in this region</EmptyRow>
                ) : visibleProvinces.length === 0 ? (
                  <EmptyRow colSpan={3}>No provinces match this search</EmptyRow>
                ) : (
                  visibleProvinces.map((province, index) => (
                    <tr key={province._id} className="border-b border-[#f1f2f4] last:border-0 hover:bg-[#fafafa]">
                      <td className="py-2.5 px-3 text-sm text-gray-500">{index + 1}</td>
                      <td className="py-2.5 px-3 text-sm font-medium text-gray-900">{province.name}</td>
                      <td className="py-2.5 px-3 text-sm text-gray-600">
                        {province.region?.name || selectedRegionName}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>

          <section className={activeSection === "block" ? "block" : "hidden"}>
            <div className="p-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-3 items-end border-b border-[#eef0f3]">
              <label className="block">
                <span className="block text-xs font-medium text-gray-600 mb-1">Province</span>
                <select
                  className={fieldClass}
                  value={selectedProvince}
                  onChange={(e) => setSelectedProvince(e.target.value)}
                  disabled={loadingAllProvinces}
                >
                  <option value="">Choose a province</option>
                  {allProvinces.map((province) => (
                    <option key={province._id} value={province._id}>
                      {province.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-gray-600 mb-1">Block code</span>
                <input
                  value={blockCode}
                  onChange={(e) => setBlockCode(e.target.value)}
                  placeholder="Enter block code"
                  className={fieldClass}
                />
              </label>
              <button
                type="button"
                onClick={handleSaveBlock}
                disabled={savingBlock || !blockCode.trim() || !selectedProvince}
                className={saveButtonClass}
              >
                <Save className="w-4 h-4" />
                {savingBlock ? "Saving..." : "Save"}
              </button>
            </div>
            <ListToolbar
              label={
                selectedProvince
                  ? `Blocks in ${selectedProvinceName} (${blocks.length})`
                  : "Blocks"
              }
              query={query}
              onQuery={setQuery}
              placeholder="Search block codes"
            />
            <table className="w-full">
              <thead>
                <tr className="bg-[#f7f8fa] border-b border-[#eef0f3]">
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500 w-16">SR No</th>
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500">Code</th>
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500">Name</th>
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500">Province</th>
                </tr>
              </thead>
              <tbody>
                {!selectedProvince ? (
                  <EmptyRow colSpan={4}>Choose a province to see its blocks</EmptyRow>
                ) : loadingBlocks ? (
                  <EmptyRow colSpan={4}>Loading blocks...</EmptyRow>
                ) : blocks.length === 0 ? (
                  <EmptyRow colSpan={4}>No blocks in this province</EmptyRow>
                ) : visibleBlocks.length === 0 ? (
                  <EmptyRow colSpan={4}>No blocks match this search</EmptyRow>
                ) : (
                  visibleBlocks.map((block, index) => (
                    <tr key={block._id} className="border-b border-[#f1f2f4] last:border-0 hover:bg-[#fafafa]">
                      <td className="py-2.5 px-3 text-sm text-gray-500">{index + 1}</td>
                      <td className="py-2.5 px-3 text-sm font-medium text-gray-900">{block.code}</td>
                      <td className="py-2.5 px-3 text-sm text-gray-600">{block.name || "—"}</td>
                      <td className="py-2.5 px-3 text-sm text-gray-600">{selectedProvinceName}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>

          <section className={activeSection === "location" ? "block" : "hidden"}>
            <div className="p-4 grid grid-cols-4 gap-3">
              <label className="block">
                <span className="block text-xs font-medium text-gray-600 mb-1">Block</span>
                <select
                  className={fieldClass}
                  value={selectedBlock}
                  onChange={(e) => setSelectedBlock(e.target.value)}
                  disabled={loadingAllBlocks}
                >
                  <option value="">Choose a block</option>
                  {allBlocks.map((block) => (
                    <option key={block._id} value={block._id}>
                      {block.name ? `${block.code} (${block.name})` : block.code}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-gray-600 mb-1">Location name</span>
                <input
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="Enter location name"
                  className={fieldClass}
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-gray-600 mb-1">Latitude</span>
                <input
                  type="number"
                  step="any"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  placeholder="e.g. 33.6844"
                  className={fieldClass}
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-gray-600 mb-1">Longitude</span>
                <input
                  type="number"
                  step="any"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  placeholder="e.g. 73.0479"
                  className={fieldClass}
                />
              </label>
            </div>
            <div className="px-4 py-3 border-t border-[#eef0f3] flex justify-end">
              <button
                type="button"
                onClick={handleSaveLocation}
                disabled={savingLocation || !locationName.trim() || !selectedBlock || !lat.trim() || !lng.trim()}
                className={saveButtonClass}
              >
                <Save className="w-4 h-4" />
                {savingLocation ? "Saving..." : "Save location"}
              </button>
            </div>
          </section>
        </div>
      </div>
      </div>
  );
};

function ListToolbar({
  label,
  query,
  onQuery,
  placeholder,
}: {
  label: string;
  query: string;
  onQuery: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="flex items-center gap-3 px-3 py-2.5 border-b border-[#eef0f3]">
      <p className="text-xs font-medium text-gray-600 shrink-0">{label}</p>
      <div className="relative ml-auto w-full max-w-xs">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
        <input
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full h-9 pl-8 pr-3 text-sm border border-[#e6e8ee] rounded-[6px] outline-none focus:ring-2 focus:ring-[#6B5FCF]/25 focus:border-[#6B5FCF]"
        />
      </div>
    </div>
  );
}

function EmptyRow({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="py-10 text-center text-sm text-gray-500">
        {children}
      </td>
    </tr>
  );
}

export default AddRegionPopup;