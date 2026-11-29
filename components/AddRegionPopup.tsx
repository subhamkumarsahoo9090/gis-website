"use client";
import React, { useEffect, useRef, useState } from "react";
import { MapPin, Globe, Building, Map, Save, Search, CircleDot, Home, Plus } from "lucide-react";
import { regionService, Ring } from "@/services/region.service";
import { showErrorToast, showSuccessToast } from "@/utils/toast";
import { CreatableSelect } from "@/components/CreatableSelect";
import { allDistrictChoices, catalogMatches, districtChoices, singleCatalogMatch, stateChoices } from "@/lib/indiaLocations";

const apiErrorMessage = (error: any, fallback: string) => {
  const status = error?.response?.status;
  if (status === 401) return "Your session has expired. Please log in again.";
  if (status === 403) return "Only admins can do this.";
  return error?.response?.data?.message || fallback;
};

const blockLabel = (block: any) => (block.name ? `${block.code} (${block.name})` : block.code);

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

/** Returns the record created by a POST, whether the API wraps it in `data` or not. */
const createdRecord = (response: any) => {
  const record = response?.data?.data ?? response?.data;
  return record && record._id ? record : null;
};

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

const provinceRegionId = (province: any) => {
  if (!province?.region) return "";
  return typeof province.region === "string" ? province.region : province.region._id || "";
};

const provinceRegionName = (province: any, regionList: any[]) => {
  if (province?.region && typeof province.region === "object" && province.region.name) {
    return String(province.region.name);
  }
  const id = provinceRegionId(province);
  return regionList.find((region) => region._id === id)?.name || "";
};

const AddRegionPopup = () => {
  const [activeSection, setActiveSection] = useState<string>("region");

  // Regions data
  const [regions, setRegions] = useState<any[]>([]);
  const [loadingRegions, setLoadingRegions] = useState(false);
  const [savingRegion, setSavingRegion] = useState(false);
  const regionSaveLock = useRef(false);

  // Provinces data
  const [provinces, setProvinces] = useState<any[]>([]);
  const [loadingProvinces, setLoadingProvinces] = useState(false);
  const [savingProvince, setSavingProvince] = useState(false);
  const provinceSaveLock = useRef(false);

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
  const [selectedDistrictNames, setSelectedDistrictNames] = useState<string[]>([]);
  const [districtListExpanded, setDistrictListExpanded] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState("");
  const [blockCode, setBlockCode] = useState("");
  const [selectedProvince, setSelectedProvince] = useState("");
  const [locationName, setLocationName] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [selectedBlock, setSelectedBlock] = useState("");
  const [query, setQuery] = useState("");

  // Rings and GPs (shared block selection across both tabs)
  const [ringBlockId, setRingBlockId] = useState("");
  const [rings, setRings] = useState<Ring[]>([]);
  const [loadingRings, setLoadingRings] = useState(false);
  const [ringName, setRingName] = useState("");
  const [ringGps, setRingGps] = useState("");
  const [savingRing, setSavingRing] = useState(false);
  const [selectedRingId, setSelectedRingId] = useState("");
  const [gpName, setGpName] = useState("");
  const [savingGp, setSavingGp] = useState(false);

  useEffect(() => {
    setSelectedRingId("");
    if (!ringBlockId) {
      setRings([]);
      return;
    }
    let cancelled = false;
    setLoadingRings(true);
    regionService
      .getRingsByBlock(ringBlockId)
      .then((res) => {
        if (!cancelled) setRings(res.data.data || []);
      })
      .catch((error) => {
        console.error("Failed to fetch rings:", error);
        if (!cancelled) setRings([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingRings(false);
      });
    return () => {
      cancelled = true;
    };
  }, [ringBlockId]);

  const handleSaveRing = async () => {
    if (!ringName.trim() || !ringBlockId || savingRing) return;
    setSavingRing(true);
    try {
      const gpNames = ringGps.split(",").map((gp) => gp.trim()).filter(Boolean);
      const response = await regionService.createRing({ name: ringName.trim(), blockId: ringBlockId, gpNames });
      setRingName("");
      setRingGps("");
      const ring = createdRecord(response);
      if (ring) setRings((prev) => [...prev, ring].sort((a, b) => a.name.localeCompare(b.name)));
    } catch (error) {
      console.error("Failed to save ring:", error);
      showErrorToast(apiErrorMessage(error, "Couldn't save the ring."));
    } finally {
      setSavingRing(false);
    }
  };

  const handleSaveGp = async () => {
    if (!gpName.trim() || !selectedRingId || savingGp) return;
    setSavingGp(true);
    try {
      const response = await regionService.addGpToRing(selectedRingId, gpName.trim());
      setGpName("");
      const ring = createdRecord(response);
      if (ring) setRings((prev) => prev.map((r) => (r._id === ring._id ? ring : r)));
    } catch (error) {
      console.error("Failed to save GP:", error);
      showErrorToast(apiErrorMessage(error, "Couldn't save the GP."));
    } finally {
      setSavingGp(false);
    }
  };

  useEffect(() => {
    fetchRegions();
    fetchAllProvinces();
    fetchAllBlocks();
  }, []);

  // Fetch provinces when region is selected
  useEffect(() => {
    setDistrictListExpanded(false);
  }, [selectedRegion, query]);

  useEffect(() => {
    setSelectedDistrictNames([]);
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

  const regionIdByName = (name: string) =>
    regions.find((region) => sameName(String(region.name || ""), name))?._id || "";

  const provinceIdByName = (name: string, regionId: string) => {
    if (!name.trim() || !regionId) return "";
    const fromAll = allProvinces.find(
      (province) => provinceRegionId(province) === regionId && sameName(String(province.name || ""), name)
    );
    if (fromAll?._id) return fromAll._id;
    if (regionId !== selectedRegion) return "";
    return provinces.find((province) => sameName(String(province.name || ""), name))?._id || "";
  };

  const createRegionByName = async (raw: string): Promise<string | null> => {
    const name = raw.trim();
    if (!name || regionSaveLock.current) return null;
    const existingId = regionIdByName(name);
    if (existingId) {
      showErrorToast(`"${name}" is already a state.`);
      return null;
    }
    regionSaveLock.current = true;
    setSavingRegion(true);
    try {
      const response = await regionService.createRegion({ name });
      let region = createdRecord(response);
      if (region) {
        setRegions((prev) => [...prev, region]);
      } else {
        const list = await regionService.getRegions();
        const data = list.data?.data || [];
        setRegions(data);
        region = data.find((item: any) => sameName(String(item.name || ""), name)) || null;
      }
      setRegionName((current) => (sameName(current, name) ? "" : current));
      showSuccessToast(`State "${region?.name || name}" added`);
      return region?._id || null;
    } catch (error) {
      console.error("Failed to save region:", error);
      showErrorToast(apiErrorMessage(error, "Couldn't save the state."));
      return null;
    } finally {
      regionSaveLock.current = false;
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

  const createProvinceByName = async (raw: string, regionId: string): Promise<string | null> => {
    const name = raw.trim();
    if (!name || provinceSaveLock.current) return null;
    if (!regionId) {
      showErrorToast("Choose a state first.");
      return null;
    }
    const existingId = provinceIdByName(name, regionId);
    if (existingId) {
      showErrorToast(`"${name}" is already a district in this state.`);
      return null;
    }
    provinceSaveLock.current = true;
    setSavingProvince(true);
    try {
      const response = await regionService.createProvince({ name, regionId });
      let province = createdRecord(response);
      if (province && !provinceRegionId(province)) province = { ...province, region: regionId };
      if (province) {
        setAllProvinces((prev) => [...prev, province]);
        if (regionId === selectedRegion) setProvinces((prev) => [...prev, province]);
      } else {
        const [byRegion, all] = await Promise.all([
          regionService.getProvincesByRegion(regionId),
          regionService.getAllProvinces(),
        ]);
        const allData = all.data?.data || [];
        setAllProvinces(allData);
        if (regionId === selectedRegion) setProvinces(byRegion.data?.data || []);
        province =
          allData.find(
            (item: any) => provinceRegionId(item) === regionId && sameName(String(item.name || ""), name)
          ) || null;
      }
      showSuccessToast(`District "${province?.name || name}" added`);
      return province?._id || null;
    } catch (error) {
      console.error("Failed to save province:", error);
      showErrorToast(apiErrorMessage(error, "Couldn't save the district."));
      return null;
    } finally {
      provinceSaveLock.current = false;
      setSavingProvince(false);
    }
  };

  const saveSelectedDistricts = async () => {
    if (!selectedRegion || selectedDistrictNames.length === 0 || provinceSaveLock.current) return;
    provinceSaveLock.current = true;
    setSavingProvince(true);
    try {
      const response = await regionService.createProvinces({
        regionId: selectedRegion,
        names: selectedDistrictNames,
      });
      const created = response.data?.data || [];
      const skipped = response.data?.skipped || [];
      if (created.length) {
        setAllProvinces((prev) => [...prev, ...created]);
        setProvinces((prev) => [...prev, ...created]);
      }
      setSelectedDistrictNames([]);
      if (created.length === 1 && skipped.length === 0) {
        showSuccessToast(`District "${created[0].name}" added`);
      } else if (created.length > 0 && skipped.length > 0) {
        showSuccessToast(`Added ${created.length} districts. ${skipped.length} were already in this state.`);
      } else if (created.length > 0) {
        showSuccessToast(`${created.length} districts added`);
      } else {
        showErrorToast("Those districts are already in this state.");
      }
    } catch (error) {
      console.error("Failed to save districts:", error);
      showErrorToast(apiErrorMessage(error, "Couldn't save the districts."));
    } finally {
      provinceSaveLock.current = false;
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
    if (!blockCode.trim() || !selectedProvince || savingBlock) return;
    setSavingBlock(true);
    try {
      const response = await regionService.createBlock({ code: blockCode.trim(), provinceId: selectedProvince });
      setBlockCode("");
      const block = createdRecord(response);
      if (block) {
        setBlocks((prev) => [...prev, block]);
        setAllBlocks((prev) => [...prev, block]);
      } else {
        await Promise.all([fetchBlocksByProvince(selectedProvince), fetchAllBlocks()]);
      }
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
      setAllBlocks(response.data.data);
    } catch (error) {
      console.error("Failed to fetch all blocks:", error);
    } finally {
      setLoadingAllBlocks(false);
    }
  };

  const handleSaveLocation = async () => {
    if (!locationName.trim() || !selectedBlock || !lat.trim() || !lng.trim() || savingLocation) return;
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
  const shownProvinces = districtListExpanded || q ? visibleProvinces : visibleProvinces.slice(0, 5);
  const moreDistricts = visibleProvinces.length - shownProvinces.length;
  const visibleBlocks = blocks.filter(
    (block) =>
      !q ||
      String(block.code || "").toLowerCase().includes(q) ||
      String(block.name || "").toLowerCase().includes(q)
  );

  const visibleRings = rings.filter(
    (ring) =>
      !q ||
      ring.name.toLowerCase().includes(q) ||
      ring.gpNames.some((gp) => gp.toLowerCase().includes(q))
  );
  const selectedRing = rings.find((ring) => ring._id === selectedRingId);
  const visibleGps = (selectedRing?.gpNames || []).filter((gp) => !q || gp.toLowerCase().includes(q));
  const ringBlockName = (() => {
    const block = allBlocks.find((b) => b._id === ringBlockId);
    return block ? blockLabel(block) : "";
  })();

  const navigationTabs = [
    { id: "region", label: "State", icon: Globe },
    { id: "province", label: "District", icon: Map },
    { id: "block", label: "Block", icon: Building },
    { id: "ring", label: "Ring", icon: CircleDot },
    { id: "gp", label: "GP", icon: Home },
    { id: "location", label: "Location", icon: MapPin },
  ];

  const sectionCopy = {
    region: { title: "Add state", hint: "Type a name and pick the matching state. If it isn't in the list, you can create your own." },
    province: { title: "Add district", hint: "Choose a state, then pick one or more districts. Save adds every district you selected." },
    block: { title: "Add block", hint: "Search for a district, or create the district and its state without leaving this form." },
    ring: { title: "Add ring", hint: "Create a ring inside a block. You can list its GPs now or add them later." },
    gp: { title: "Add GP", hint: "Add a gram panchayat to a ring." },
    location: { title: "Add location", hint: "Add a location with coordinates." },
  } as const;

  const copy = sectionCopy[activeSection as keyof typeof sectionCopy];

  const openSection = (id: string) => {
    setActiveSection(id);
    setQuery("");
  };

  const selectedRegionName = regions.find((region) => region._id === selectedRegion)?.name;
  const selectedProvinceName = allProvinces.find((province) => province._id === selectedProvince)?.name;
  const stateOptions = stateChoices(regions.map((region) => ({ _id: region._id, name: String(region.name || "") })));
  const currentStateDistrictOptions = districtChoices(
    selectedRegionName || "",
    provinces.map((province) => ({ _id: province._id, name: String(province.name || "") }))
  );
  const districtOptions = allDistrictChoices(
    allProvinces.map((province) => ({
      _id: province._id,
      name: String(province.name || ""),
      stateName: provinceRegionName(province, regions),
    }))
  );
  const resolvedStateName = singleCatalogMatch(regionName, stateOptions) || regionName.trim();
  const stateMustPick =
    Boolean(regionName.trim()) && !singleCatalogMatch(regionName, stateOptions) && catalogMatches(regionName, stateOptions).length > 0;
  const stateNameTaken = Boolean(resolvedStateName) && Boolean(regionIdByName(resolvedStateName));

  return (
    <div className="px-4 py-4">
      <div className="mb-3">
        <h1 className="text-lg font-semibold text-gray-900 leading-tight">Add State</h1>
        <p className="text-xs text-gray-500 mt-0.5">
          Manage states, districts, blocks, rings, GPs, and locations.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-3">
        <StatCard label="States" count={regions.length} tone="text-[#6B5FCF]" />
        <StatCard label="Districts" count={allProvinces.length} tone="text-blue-600" />
        <StatCard label="Blocks" count={allBlocks.length} tone="text-emerald-600" />
      </div>

      <div className="bg-white border border-[#e6e8ee] rounded-[6px]">
        <div className="grid grid-cols-6 gap-1 p-2 border-b border-[#eef0f3]">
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
                <span className="block text-xs font-medium text-gray-600 mb-1">State name</span>
                <CreatableSelect
                  noun="state"
                  options={stateOptions}
                  placeholder="Enter state name"
                  text={regionName}
                  onTextChange={setRegionName}
                  onCreate={createRegionByName}
                  busy={savingRegion}
                />
              </label>
              <button
                type="button"
                onClick={() => createRegionByName(resolvedStateName)}
                disabled={savingRegion || !regionName.trim() || stateNameTaken || stateMustPick}
                title={stateMustPick ? "Choose a state from the list" : stateNameTaken ? "This state already exists" : undefined}
                className={saveButtonClass}
              >
                <Save className="w-4 h-4" />
                {savingRegion ? "Saving..." : "Save"}
              </button>
            </div>
            <ListToolbar
              label={`Existing states (${regions.length})`}
              query={query}
              onQuery={setQuery}
              placeholder="Search states"
              create={{
                noun: "state",
                taken: Boolean(query.trim()) && Boolean(regionIdByName(query)),
                busy: savingRegion,
                suggestions: catalogMatches(query, stateOptions).map((option) => ({
                  label: option.label,
                  added: option.source !== "package",
                })),
                onUseSuggestion: async (label: string) => {
                  const id = await createRegionByName(label);
                  if (id) setQuery("");
                },
                onCreate: async () => {
                  const id = await createRegionByName(query);
                  if (id) setQuery("");
                },
              }}
            />
            <table className="w-full">
              <thead>
                <tr className="bg-[#f7f8fa] border-b border-[#eef0f3]">
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500 w-16">SR No</th>
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500">State</th>
                </tr>
              </thead>
              <tbody>
                {loadingRegions ? (
                  <EmptyRow colSpan={2}>Loading states...</EmptyRow>
                ) : regions.length === 0 ? (
                  <EmptyRow colSpan={2}>No states yet</EmptyRow>
                ) : visibleRegions.length === 0 ? (
                  <EmptyRow colSpan={2}>
                    {catalogMatches(query, stateOptions).length > 0 ? (
                      <>No saved states match "{query.trim()}". Pick one from the suggestions.</>
                    ) : (
                      <>
                        No states match "{query.trim()}".{" "}
                        <button
                          type="button"
                          className="font-semibold text-[#6B5FCF] hover:underline disabled:opacity-60"
                          disabled={savingRegion}
                          onClick={async () => {
                            const id = await createRegionByName(query);
                            if (id) setQuery("");
                          }}
                        >
                          Create "{query.trim()}"
                        </button>
                      </>
                    )}
                  </EmptyRow>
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
                <span className="block text-xs font-medium text-gray-600 mb-1">State</span>
                <CreatableSelect
                  noun="state"
                  options={stateOptions}
                  placeholder="Search or create a state"
                  value={selectedRegion}
                  onChange={setSelectedRegion}
                  onCreate={createRegionByName}
                  busy={savingRegion}
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-gray-600 mb-1">Districts</span>
                <CreatableSelect
                  noun="district"
                  multiple
                  options={currentStateDistrictOptions}
                  placeholder={selectedRegion ? "Select districts" : "Choose a state first"}
                  selectedNames={selectedDistrictNames}
                  onSelectedNamesChange={setSelectedDistrictNames}
                  showPackageWhenEmpty={Boolean(selectedRegion)}
                  disabled={!selectedRegion || savingProvince}
                  busy={savingProvince}
                />
              </label>
              <button
                type="button"
                onClick={saveSelectedDistricts}
                disabled={savingProvince || !selectedRegion || selectedDistrictNames.length === 0}
                title={
                  selectedDistrictNames.length > 0
                    ? `Save ${selectedDistrictNames.length} district${selectedDistrictNames.length === 1 ? "" : "s"}`
                    : "Select at least one district"
                }
                className={saveButtonClass}
              >
                <Save className="w-4 h-4" />
                {savingProvince ? "Saving..." : "Save"}
              </button>
            </div>
            <ListToolbar
              label={
                selectedRegion
                  ? `Districts in ${selectedRegionName} (${provinces.length})`
                  : "Districts"
              }
              query={query}
              onQuery={setQuery}
              placeholder="Search districts"
              create={{
                noun: "district",
                taken: Boolean(query.trim()) && Boolean(provinceIdByName(query, selectedRegion)),
                busy: savingProvince,
                blocked: selectedRegion ? undefined : "Choose a state first",
                suggestions: selectedRegion
                  ? catalogMatches(query, currentStateDistrictOptions).map((option) => ({
                      label: option.label,
                      added: option.source !== "package",
                    }))
                  : [],
                onUseSuggestion: async (label: string) => {
                  const id = await createProvinceByName(label, selectedRegion);
                  if (id) setQuery("");
                },
                onCreate: async () => {
                  const id = await createProvinceByName(query, selectedRegion);
                  if (id) setQuery("");
                },
              }}
            />
            <table className="w-full">
              <thead>
                <tr className="bg-[#f7f8fa] border-b border-[#eef0f3]">
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500 w-16">SR No</th>
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500">District</th>
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500">State</th>
                </tr>
              </thead>
              <tbody>
                {!selectedRegion ? (
                  <EmptyRow colSpan={3}>Choose a state to see its districts</EmptyRow>
                ) : loadingProvinces ? (
                  <EmptyRow colSpan={3}>Loading districts...</EmptyRow>
                ) : provinces.length === 0 ? (
                  <EmptyRow colSpan={3}>No districts in this state</EmptyRow>
                ) : visibleProvinces.length === 0 ? (
                  <EmptyRow colSpan={3}>
                    {catalogMatches(query, currentStateDistrictOptions).length > 0 ? (
                      <>No saved districts match "{query.trim()}". Pick one from the suggestions.</>
                    ) : (
                      <>
                        No districts match "{query.trim()}".{" "}
                        <button
                          type="button"
                          className="font-semibold text-[#6B5FCF] hover:underline disabled:opacity-60"
                          disabled={savingProvince || !selectedRegion}
                          onClick={async () => {
                            const id = await createProvinceByName(query, selectedRegion);
                            if (id) setQuery("");
                          }}
                        >
                          Create "{query.trim()}"
                        </button>
                      </>
                    )}
                  </EmptyRow>
                ) : (
                  <>
                    {shownProvinces.map((province, index) => (
                      <tr key={province._id} className="border-b border-[#f1f2f4] last:border-0 hover:bg-[#fafafa]">
                        <td className="py-2.5 px-3 text-sm text-gray-500">{index + 1}</td>
                        <td className="py-2.5 px-3 text-sm font-medium text-gray-900">{province.name}</td>
                        <td className="py-2.5 px-3 text-sm text-gray-600">
                          {province.region?.name || selectedRegionName}
                        </td>
                      </tr>
                    ))}
                    {moreDistricts > 0 && (
                      <tr className="border-b border-[#f1f2f4]">
                        <td colSpan={3} className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={() => setDistrictListExpanded(true)}
                            className="text-sm font-semibold text-[#6B5FCF] hover:underline"
                          >
                            +{moreDistricts} more
                          </button>
                        </td>
                      </tr>
                    )}
                    {districtListExpanded && !q && visibleProvinces.length > 5 && (
                      <tr>
                        <td colSpan={3} className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={() => setDistrictListExpanded(false)}
                            className="text-sm font-semibold text-[#6B5FCF] hover:underline"
                          >
                            Show less
                          </button>
                        </td>
                      </tr>
                    )}
                  </>
                )}
              </tbody>
            </table>
          </section>

          <section className={activeSection === "block" ? "block" : "hidden"}>
            <div className="p-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-3 items-end border-b border-[#eef0f3]">
              <label className="block">
                <span className="block text-xs font-medium text-gray-600 mb-1">District</span>
                <CreatableSelect
                  noun="district"
                  options={districtOptions}
                  placeholder={loadingAllProvinces ? "Loading districts..." : "Search or create a district"}
                  value={selectedProvince}
                  onChange={setSelectedProvince}
                  onCreate={(name, parentId) => createProvinceByName(name, parentId || "")}
                  parent={{
                    noun: "state",
                    options: stateOptions,
                    onCreate: createRegionByName,
                  }}
                  busy={savingProvince || savingRegion}
                  disabled={loadingAllProvinces}
                />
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
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500">District</th>
                </tr>
              </thead>
              <tbody>
                {!selectedProvince ? (
                  <EmptyRow colSpan={4}>Choose a district to see its blocks</EmptyRow>
                ) : loadingBlocks ? (
                  <EmptyRow colSpan={4}>Loading blocks...</EmptyRow>
                ) : blocks.length === 0 ? (
                  <EmptyRow colSpan={4}>No blocks in this district</EmptyRow>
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

          <section className={activeSection === "ring" ? "block" : "hidden"}>
            <div className="p-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.3fr)_auto] gap-3 items-end border-b border-[#eef0f3]">
              <label className="block">
                <span className="block text-xs font-medium text-gray-600 mb-1">Block</span>
                <select
                  className={fieldClass}
                  value={ringBlockId}
                  onChange={(e) => setRingBlockId(e.target.value)}
                  disabled={loadingAllBlocks}
                >
                  <option value="">Choose a block</option>
                  {allBlocks.map((block) => (
                    <option key={block._id} value={block._id}>
                      {blockLabel(block)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-gray-600 mb-1">Ring name</span>
                <input
                  value={ringName}
                  onChange={(e) => setRingName(e.target.value)}
                  placeholder="Enter ring name"
                  className={fieldClass}
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-gray-600 mb-1">
                  GPs <span className="text-gray-400 font-normal">(optional, comma separated)</span>
                </span>
                <input
                  value={ringGps}
                  onChange={(e) => setRingGps(e.target.value)}
                  placeholder="e.g. Bisrakh, Haibatpur"
                  className={fieldClass}
                />
              </label>
              <button
                type="button"
                onClick={handleSaveRing}
                disabled={savingRing || !ringName.trim() || !ringBlockId}
                className={saveButtonClass}
              >
                <Save className="w-4 h-4" />
                {savingRing ? "Saving..." : "Save"}
              </button>
            </div>
            <ListToolbar
              label={ringBlockId ? `Rings in ${ringBlockName} (${rings.length})` : "Rings"}
              query={query}
              onQuery={setQuery}
              placeholder="Search rings or GPs"
            />
            <table className="w-full">
              <thead>
                <tr className="bg-[#f7f8fa] border-b border-[#eef0f3]">
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500 w-16">SR No</th>
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500">Ring</th>
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500">GPs</th>
                </tr>
              </thead>
              <tbody>
                {!ringBlockId ? (
                  <EmptyRow colSpan={3}>Choose a block to see its rings</EmptyRow>
                ) : loadingRings ? (
                  <EmptyRow colSpan={3}>Loading rings...</EmptyRow>
                ) : rings.length === 0 ? (
                  <EmptyRow colSpan={3}>No rings in this block</EmptyRow>
                ) : visibleRings.length === 0 ? (
                  <EmptyRow colSpan={3}>No rings match this search</EmptyRow>
                ) : (
                  visibleRings.map((ring, index) => (
                    <tr key={ring._id} className="border-b border-[#f1f2f4] last:border-0 hover:bg-[#fafafa]">
                      <td className="py-2.5 px-3 text-sm text-gray-500">{index + 1}</td>
                      <td className="py-2.5 px-3 text-sm font-medium text-gray-900">{ring.name}</td>
                      <td className="py-2.5 px-3 text-sm text-gray-600">
                        {ring.gpNames.length ? ring.gpNames.join(", ") : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>

          <section className={activeSection === "gp" ? "block" : "hidden"}>
            <div className="p-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-3 items-end border-b border-[#eef0f3]">
              <label className="block">
                <span className="block text-xs font-medium text-gray-600 mb-1">Block</span>
                <select
                  className={fieldClass}
                  value={ringBlockId}
                  onChange={(e) => setRingBlockId(e.target.value)}
                  disabled={loadingAllBlocks}
                >
                  <option value="">Choose a block</option>
                  {allBlocks.map((block) => (
                    <option key={block._id} value={block._id}>
                      {blockLabel(block)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-gray-600 mb-1">Ring</span>
                <select
                  className={fieldClass}
                  value={selectedRingId}
                  onChange={(e) => setSelectedRingId(e.target.value)}
                  disabled={!ringBlockId || loadingRings}
                >
                  <option value="">
                    {!ringBlockId ? "Choose a block first" : loadingRings ? "Loading rings..." : rings.length ? "Choose a ring" : "No rings in this block"}
                  </option>
                  {rings.map((ring) => (
                    <option key={ring._id} value={ring._id}>
                      {ring.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-gray-600 mb-1">GP name</span>
                <input
                  value={gpName}
                  onChange={(e) => setGpName(e.target.value)}
                  placeholder="Enter gram panchayat name"
                  className={fieldClass}
                />
              </label>
              <button
                type="button"
                onClick={handleSaveGp}
                disabled={savingGp || !gpName.trim() || !selectedRingId}
                className={saveButtonClass}
              >
                <Save className="w-4 h-4" />
                {savingGp ? "Saving..." : "Save"}
              </button>
            </div>
            <ListToolbar
              label={selectedRing ? `GPs in ${selectedRing.name} (${selectedRing.gpNames.length})` : "GPs"}
              query={query}
              onQuery={setQuery}
              placeholder="Search GPs"
            />
            <table className="w-full">
              <thead>
                <tr className="bg-[#f7f8fa] border-b border-[#eef0f3]">
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500 w-16">SR No</th>
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500">GP</th>
                  <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500">Ring</th>
                </tr>
              </thead>
              <tbody>
                {!selectedRing ? (
                  <EmptyRow colSpan={3}>Choose a block and ring to see its GPs</EmptyRow>
                ) : selectedRing.gpNames.length === 0 ? (
                  <EmptyRow colSpan={3}>No GPs in this ring yet</EmptyRow>
                ) : visibleGps.length === 0 ? (
                  <EmptyRow colSpan={3}>No GPs match this search</EmptyRow>
                ) : (
                  visibleGps.map((gp, index) => (
                    <tr key={gp} className="border-b border-[#f1f2f4] last:border-0 hover:bg-[#fafafa]">
                      <td className="py-2.5 px-3 text-sm text-gray-500">{index + 1}</td>
                      <td className="py-2.5 px-3 text-sm font-medium text-gray-900">{gp}</td>
                      <td className="py-2.5 px-3 text-sm text-gray-600">{selectedRing.name}</td>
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
                      {blockLabel(block)}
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
  create,
}: {
  label: string;
  query: string;
  onQuery: (value: string) => void;
  placeholder: string;
  create?: {
    noun: string;
    taken: boolean;
    busy: boolean;
    blocked?: string;
    suggestions?: { label: string; added: boolean }[];
    onUseSuggestion?: (label: string) => void;
    onCreate: () => void;
  };
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const typed = query.trim();

  useEffect(() => {
    if (!open) return;
    const onDoc = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  return (
    <div className="flex items-center gap-3 px-3 py-2.5 border-b border-[#eef0f3]">
      <p className="text-xs font-medium text-gray-600 shrink-0">{label}</p>
      <div className="relative ml-auto w-full max-w-xs" ref={rootRef}>
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
        <input
          value={query}
          onChange={(e) => {
            onQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
            if (e.key !== "Enter" || !create || !typed || create.blocked || create.busy) return;
            e.preventDefault();
            const suggestion = create.suggestions?.[0];
            if (suggestion) {
              if (suggestion.added) onQuery(suggestion.label);
              else create.onUseSuggestion?.(suggestion.label);
              return;
            }
            if (!create.taken) create.onCreate();
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full h-9 pl-8 pr-3 text-sm border border-[#e6e8ee] rounded-[6px] outline-none focus:ring-2 focus:ring-[#6B5FCF]/25 focus:border-[#6B5FCF]"
        />
        {open && create && typed && (
          <div className="absolute z-40 left-0 right-0 top-full mt-1 bg-white border border-[#e6e8ee] rounded-[6px] shadow-lg overflow-hidden">
            {create.blocked ? (
              <p className="px-3 py-2 text-xs text-amber-700">{create.blocked}</p>
            ) : (
              <ul className="max-h-56 overflow-auto py-1">
                {(create.suggestions || []).map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => (item.added ? onQuery(item.label) : create.onUseSuggestion?.(item.label))}
                      disabled={create.busy}
                      className="w-full px-3 py-2 text-left text-sm flex items-center gap-2 hover:bg-[#f4f2ff] disabled:opacity-60"
                    >
                      <span className="truncate text-gray-900">{item.label}</span>
                      {item.added && <span className="ml-auto shrink-0 text-xs text-gray-400">Added</span>}
                    </button>
                  </li>
                ))}
                {(create.suggestions || []).length === 0 && create.taken && (
                  <li className="px-3 py-2 text-xs text-amber-700">"{typed}" is already a {create.noun}</li>
                )}
                {(create.suggestions || []).length === 0 && !create.taken && (
                  <li>
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => create.onCreate()}
                      disabled={create.busy}
                      className="w-full px-3 py-2 text-left text-sm font-medium text-[#6B5FCF] hover:bg-[#f4f2ff] flex items-center gap-2 disabled:opacity-60"
                    >
                      <Plus className="w-4 h-4 shrink-0" />
                      <span className="truncate">{create.busy ? "Creating..." : `Create ${create.noun} "${typed}"`}</span>
                    </button>
                  </li>
                )}
              </ul>
            )}
          </div>
        )}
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