"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { authService } from "@/services/auth.service";
import { regionService } from "@/services/region.service";
import { pitService } from "@/services/pit.service";
import { exactDecimal } from "@/lib/coord";
import { manholeService } from "@/services/manhole.service";
import { ofcService } from "@/services/ofc.service";
import { trenchService } from "@/services/trench.service";
import { couplerService } from "@/services/coupler.service";
import { blowingManholesService } from "@/services/blowingManholes.service";
import { rackService } from "@/services/rack.service";
import { geoLayerService } from "@/services/geoLayer.service";
import { blockCodeText, refId, refLabel } from "@/lib/refId";
import { formatWhen } from "@/utils/formatDate";
import { showErrorToast } from "@/utils/toast";
import { buildKml, buildShapefileZip, type ReportPoint } from "@/lib/geoExport";

type RegionRow = { _id: string; name: string };
type CityRow = { _id: string; name: string; regionId: string };
type UserRow = { _id: string; name: string; email: string; blockCodes?: string[] };

type ReportRow = {
  entityType: string;
  name: string;
  regionId: string;
  region: string;
  cityId: string;
  city: string;
  block: string;
  userId: string;
  user: string;
  createdAt: unknown;
  updatedAt: unknown;
  latitude: string;
  longitude: string;
  accuracy: number | null;
  details: string;
};

type Place = { regionId: string; region: string; cityId: string; city: string; block: string };

type Catalog = {
  regions: RegionRow[];
  cities: CityRow[];
  users: UserRow[];
  rows: ReportRow[];
  parentName: string;
  defaultRegionId: string;
};

const ENTITY_TYPES = [
  "Pit",
  "Manhole",
  "Trench",
  "OFC",
  "Coupler",
  "Blowing",
  "Rack",
  "Pole",
  "Span",
  "FDP",
  "Asset",
] as const;

const DURATION_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "last7", label: "Last 7 Day" },
  { value: "last15", label: "Last 15 Day" },
  { value: "last30", label: "Last 30 Day" },
  { value: "last6m", label: "Last 6 Month" },
  { value: "last1y", label: "Last 1 Year" },
  { value: "thisMonth", label: "This Month" },
  { value: "custom", label: "Custom" },
] as const;

type DurationKey = (typeof DURATION_OPTIONS)[number]["value"];

const PAGE_SIZE = 8;

type ReportFormat = "xlsx" | "csv" | "pdf" | "shp" | "kml";

const REPORT_FORMATS: { id: ReportFormat; label: string; ext: string }[] = [
  { id: "xlsx", label: "Excel", ext: ".xlsx" },
  { id: "csv", label: "CSV", ext: ".csv" },
  { id: "pdf", label: "PDF", ext: ".pdf" },
  { id: "shp", label: "SHP", ext: ".zip" },
  { id: "kml", label: "KML", ext: ".kml" },
];

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function saveTextFile(text: string, name: string, type: string) {
  saveBlob(new Blob([text], { type }), name);
}

function reportPoints(rows: ReportRow[]): ReportPoint[] {
  return rows.map((row) => ({
    entityType: row.entityType,
    name: row.name,
    region: row.region,
    city: row.city,
    block: row.block,
    user: row.user,
    created: formatWhen(row.createdAt),
    latitude: row.latitude,
    longitude: row.longitude,
    accuracy: row.accuracy == null ? "" : String(row.accuracy),
    details: row.details,
  }));
}
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const inputClass =
  "w-full h-10 px-3 text-sm text-gray-900 bg-white border border-[#e6e8ee] rounded-[6px] outline-none hover:border-[#c9c4f0] focus:border-[#6B5FCF] focus:ring-4 focus:ring-[#6B5FCF]/10 transition-all";
const lockedClass =
  "w-full h-10 px-3 text-sm text-gray-700 bg-[#f6f7f9] border border-[#e6e8ee] rounded-[6px]";

function asArray(value: unknown): any[] {
  if (Array.isArray(value)) return value;
  if (value && typeof value === "object") {
    const record = value as { data?: unknown; users?: unknown };
    if (Array.isArray(record.data)) return record.data;
    if (Array.isArray(record.users)) return record.users;
  }
  return [];
}

function settledList(result: PromiseSettledResult<unknown>): any[] {
  if (result.status !== "fulfilled") return [];
  const value = result.value as { data?: unknown } | unknown;
  if (Array.isArray(value)) return value;
  if (value && typeof value === "object" && "data" in value) return asArray((value as { data: unknown }).data);
  return asArray(value);
}

function readToken(): Record<string, any> | null {
  try {
    const token = localStorage.getItem("token");
    const part = token?.split(".")[1];
    if (!part) return null;
    return JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    return null;
  }
}

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function endOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(23, 59, 59, 999);
  return next;
}

function toIso(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function parseIso(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

function formatDay(date: Date) {
  const day = String(date.getDate()).padStart(2, "0");
  return `${day}-${MONTHS[date.getMonth()]}-${date.getFullYear()}`;
}

function presetRange(key: DurationKey, today = new Date()): { from: Date; to: Date } {
  const end = startOfDay(today);
  const from = new Date(end);
  if (key === "today") return { from: end, to: end };
  if (key === "yesterday") {
    from.setDate(from.getDate() - 1);
    return { from, to: from };
  }
  if (key === "last7") from.setDate(from.getDate() - 7);
  else if (key === "last15") from.setDate(from.getDate() - 15);
  else if (key === "last30") from.setDate(from.getDate() - 30);
  else if (key === "last6m") from.setMonth(from.getMonth() - 6);
  else if (key === "last1y") from.setFullYear(from.getFullYear() - 1);
  else if (key === "thisMonth") from.setDate(1);
  return { from, to: end };
}

function parseDate(value: unknown): number | null {
  if (value == null || value === "") return null;
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : null;
  if (typeof value === "number") {
    const time = value < 1e12 ? value * 1000 : value;
    return Number.isFinite(time) ? time : null;
  }
  if (typeof value === "string") {
    const time = new Date(value).getTime();
    return Number.isFinite(time) ? time : null;
  }
  if (typeof value === "object") {
    const record = value as { $date?: unknown; $numberLong?: unknown };
    if (record.$date != null) return parseDate(record.$date);
    if (record.$numberLong != null) return parseDate(Number(record.$numberLong));
  }
  return null;
}

function firstValue(record: any, keys: string[]): unknown {
  const sources = [record, record?.pit, record?.startPit, record?.startManholePit];
  for (const source of sources) {
    if (!source) continue;
    for (const key of keys) {
      if (source[key] != null && source[key] !== "") return source[key];
    }
  }
  return "";
}

function coord(value: unknown): string {
  return exactDecimal(value);
}

function storedCoord(record: any, key: "latitude" | "longitude"): unknown {
  if (!record) return "";
  const exactKey = key === "latitude" ? "latitudeExact" : "longitudeExact";
  return record[exactKey] ?? record[key];
}

function text(value: unknown): string {
  if (value == null || value === "") return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  return refLabel(value);
}

function provinceRegionId(province: any): string {
  if (!province?.region) return "";
  return typeof province.region === "string" ? province.region : province.region._id || "";
}

function looseId(value: unknown): string {
  if (value == null || value === "") return "";
  if (typeof value === "string" || typeof value === "number") return String(value).trim();
  if (typeof value === "object") {
    const record = value as { $oid?: unknown; _id?: unknown; id?: unknown };
    if (record.$oid != null) return looseId(record.$oid);
    if (record._id != null) return looseId(record._id);
    if (record.id != null) return looseId(record.id);
  }
  return refId(value);
}

function ownerOf(value: unknown, users: Map<string, UserRow>): { id: string; name: string } {
  const id = looseId(value);
  const known = users.get(id);
  const label = known?.name || refLabel(value) || known?.email || "";
  return { id: id || label, name: label || "—" };
}

function stampOf(record: any): { createdAt: unknown; updatedAt: unknown; createdBy: unknown } {
  return {
    createdAt: firstValue(record, ["createdAt", "created_at", "createdOn", "created_on", "Created_On", "createdDate"]),
    updatedAt: firstValue(record, ["updatedAt", "updated_at", "updatedOn", "updated_on", "Updated_On"]),
    createdBy: firstValue(record, ["createdBy", "created_by", "user", "userId"]),
  };
}

function buildPlaces(regions: any[], provinces: any[], blocks: any[]) {
  const regionName = new Map<string, string>();
  regions.forEach((region) => {
    if (region?._id) regionName.set(String(region._id), String(region.name || ""));
  });

  const provinceById = new Map<string, any>();
  const cities: CityRow[] = provinces
    .filter((province) => province?._id && province?.name)
    .map((province) => {
      provinceById.set(String(province._id), province);
      return {
        _id: String(province._id),
        name: String(province.name),
        regionId: provinceRegionId(province),
      };
    });

  const blockIndex = new Map<string, Place>();
  blocks.forEach((block) => {
    const provinceId = looseId(block?.province);
    const province =
      provinceById.get(provinceId) || (block?.province && typeof block.province === "object" ? block.province : null);
    const regionId = province ? provinceRegionId(province) || looseId(province.region) : looseId(block?.region);
    const regionFromProvince =
      province?.region && typeof province.region === "object" ? String(province.region.name || "") : "";
    const place: Place = {
      regionId,
      region: regionName.get(regionId) || regionFromProvince || refLabel(block?.region) || "",
      cityId: provinceId,
      city: province?.name || refLabel(block?.province) || "",
      block: String(block?.code || block?.name || ""),
    };
    [block?._id, block?.id, block?.code, block?.name].forEach((key) => {
      const textKey = looseId(key);
      if (!textKey) return;
      blockIndex.set(textKey, place);
      blockIndex.set(textKey.toLowerCase(), place);
    });
  });

  return { regionName, cities, blockIndex };
}

function locate(record: any, regionName: Map<string, string>, blockIndex: Map<string, Place>): Place {
  const blockRaw =
    record?.blockcode ||
    record?.block ||
    record?.pit?.blockcode ||
    record?.startPit?.blockcode ||
    record?.startManholePit?.blockcode ||
    record?.pole?.blockcode;
  const blockKey = looseId(blockRaw) || blockCodeText(blockRaw);
  const fromBlock = blockIndex.get(blockKey) || blockIndex.get(blockKey.toLowerCase());
  if (fromBlock?.region || fromBlock?.city) {
    return { ...fromBlock, block: fromBlock.block || blockCodeText(blockRaw) };
  }

  const regionId = looseId(record?.region) || looseId(record?.state);
  const cityId = looseId(record?.province) || looseId(record?.district);
  return {
    regionId,
    region: regionName.get(regionId) || refLabel(record?.region) || text(record?.region) || text(record?.state),
    cityId,
    city: refLabel(record?.province) || text(record?.province) || text(record?.district),
    block: blockCodeText(blockRaw),
  };
}

function accuracyOf(record: any): number | null {
  const raw = firstValue(record, ["accuracy", "gpsAccuracy", "locationAccuracy"]);
  if (raw == null || raw === "") return null;
  const value =
    typeof raw === "object" && raw && "$numberDecimal" in raw
      ? (raw as { $numberDecimal: string }).$numberDecimal
      : raw;
  const number = typeof value === "number" ? value : parseFloat(String(value));
  return Number.isFinite(number) ? number : null;
}

function pushRow(
  rows: ReportRow[],
  entityType: string,
  record: any,
  place: Place,
  users: Map<string, UserRow>,
  fields: { name: string; latitude?: unknown; longitude?: unknown; details: string }
) {
  const stamp = stampOf(record);
  const owner = ownerOf(stamp.createdBy, users);
  rows.push({
    entityType,
    name: fields.name || "—",
    regionId: place.regionId,
    region: place.region,
    cityId: place.cityId,
    city: place.city,
    block: place.block,
    userId: owner.id,
    user: owner.name,
    createdAt: stamp.createdAt,
    updatedAt: stamp.updatedAt,
    latitude: coord(fields.latitude),
    longitude: coord(fields.longitude),
    accuracy: accuracyOf(record),
    details: fields.details,
  });
}

function buildRows(
  sources: Record<string, any[]>,
  regionName: Map<string, string>,
  blockIndex: Map<string, Place>,
  users: Map<string, UserRow>
): ReportRow[] {
  const rows: ReportRow[] = [];
  const place = (record: any) => locate(record, regionName, blockIndex);

  sources.pits.forEach((item) =>
    pushRow(rows, "Pit", item, place(item), users, {
      name: text(item.name),
      latitude: storedCoord(item, "latitude"),
      longitude: storedCoord(item, "longitude"),
      details: [item.roadside, item.depth != null ? `Depth ${item.depth}` : "", item.chainageNumber != null ? `Chainage ${item.chainageNumber}` : ""]
        .filter(Boolean)
        .join(" · "),
    })
  );
  sources.manholes.forEach((item) =>
    pushRow(rows, "Manhole", item, place(item), users, {
      name: text(item.pit?.name) || text(item.typeOfPit) || "Manhole",
      latitude: storedCoord(item.pit, "latitude"),
      longitude: storedCoord(item.pit, "longitude"),
      details: [item.typeOfPit, item.sizeOfPit].filter(Boolean).join(" · "),
    })
  );
  sources.trenches.forEach((item) =>
    pushRow(rows, "Trench", item, place(item), users, {
      name: text(item.name) || "Trench",
      latitude: storedCoord(item.startPit, "latitude"),
      longitude: storedCoord(item.startPit, "longitude"),
      details: [item.trenchType, item.trenchLength != null ? `Length ${item.trenchLength}` : ""].filter(Boolean).join(" · "),
    })
  );
  sources.ofc.forEach((item) =>
    pushRow(rows, "OFC", item, place(item), users, {
      name: text(item.makeAndSize) || text(item.drumId) || "OFC",
      latitude: storedCoord(item.startManholePit, "latitude"),
      longitude: storedCoord(item.startManholePit, "longitude"),
      details: [item.typeOfOFC, item.lengthOfOfcUsed != null ? `Used ${item.lengthOfOfcUsed}` : ""].filter(Boolean).join(" · "),
    })
  );
  sources.couplers.forEach((item) =>
    pushRow(rows, "Coupler", item, place(item), users, {
      name: text(item.pit?.name) || text(item.couplerType) || "Coupler",
      latitude: storedCoord(item.pit, "latitude"),
      longitude: storedCoord(item.pit, "longitude"),
      details: [item.couplerType, item.makeAndSize].filter(Boolean).join(" · "),
    })
  );
  sources.blowing.forEach((item) =>
    pushRow(rows, "Blowing", item, place(item), users, {
      name: text(item.name) || text(item.typeOfManhole) || "Blowing",
      latitude: storedCoord(item, "latitude"),
      longitude: storedCoord(item, "longitude"),
      details: [item.typeOfManhole, item.sizeOfManhole].filter(Boolean).join(" · "),
    })
  );
  sources.racks.forEach((item) =>
    pushRow(rows, "Rack", item, place(item), users, {
      name: text(item.rackType) || "Rack",
      latitude: storedCoord(item, "latitude"),
      longitude: storedCoord(item, "longitude"),
      details: text(item.rackType),
    })
  );
  sources.poles.forEach((item) =>
    pushRow(rows, "Pole", item, place(item), users, {
      name: text(item.name) || text(item.poleType) || "Pole",
      latitude: storedCoord(item, "latitude"),
      longitude: storedCoord(item, "longitude"),
      details: text(item.poleType || item.type),
    })
  );
  sources.spans.forEach((item) =>
    pushRow(rows, "Span", item, place(item), users, {
      name: text(item.name) || "Span",
      latitude: storedCoord(item.startPole, "latitude"),
      longitude: storedCoord(item.startPole, "longitude"),
      details: [text(item.spanType || item.type), item.length != null ? `Length ${item.length}` : ""].filter(Boolean).join(" · "),
    })
  );
  sources.fdps.forEach((item) =>
    pushRow(rows, "FDP", item, place(item), users, {
      name: text(item.name) || "FDP",
      latitude: storedCoord(item, "latitude") || storedCoord(item.pole, "latitude"),
      longitude: storedCoord(item, "longitude") || storedCoord(item.pole, "longitude"),
      details: text(item.type),
    })
  );
  [...(sources.assets || []), ...(sources.surveyPoints || [])].forEach((item) =>
    pushRow(rows, text(item.assetType) === "—" ? "Asset" : text(item.assetType), item, place(item), users, {
      name: text(item.name) || text(item.assetType) || text(item.pointType) || "Asset",
      latitude: storedCoord(item, "latitude"),
      longitude: storedCoord(item, "longitude"),
      details: [text(item.pointType), text(item.indicatorType), text(item.splitterType)].filter((part) => part !== "—").join(" · "),
    })
  );

  return rows;
}

function currentUser(users: UserRow[], token: Record<string, any> | null): UserRow | undefined {
  if (!token) return undefined;
  const ids = [token._id, token.id, token.userId, token.sub].filter(Boolean).map(String);
  const email = String(token.email || "").toLowerCase();
  return users.find(
    (user) =>
      ids.includes(user._id) ||
      (email && user.email?.toLowerCase() === email) ||
      (token.name && user.name === token.name)
  );
}

async function loadCatalog(): Promise<Catalog> {
  const results = await Promise.allSettled([
    regionService.getRegions(),
    regionService.getAllProvinces(),
    regionService.getAllBlocks(),
    authService.getAllUsers(),
    pitService.getPits(),
    manholeService.getAllManHoles(),
    trenchService.getAllTrenches(),
    ofcService.getAllOFCs(),
    couplerService.getAllCouplers(),
    blowingManholesService.getAllBlowingManholes(),
    rackService.getRacks(),
    geoLayerService.getPoles(),
    geoLayerService.getSpans(),
    geoLayerService.getFdpa(),
    geoLayerService.getNetworkAssets(),
    geoLayerService.getSurveyPoints(),
  ]);

  const [regions, provinces, blocks, userPayload, pits, manholes, trenches, ofc, couplers, blowing, racks, poles, spans, fdps, assets, surveyPoints] =
    results.map(settledList);

  const users: UserRow[] = (results[3].status === "fulfilled" ? asArray((results[3].value as { data?: unknown }).data) : userPayload).map((user: any) => ({
    _id: String(user._id || user.id || ""),
    name: String(user.name || user.email || "User"),
    email: String(user.email || ""),
    blockCodes: Array.isArray(user.blockCodes) ? user.blockCodes.map(String) : [],
  }));

  const token = readToken();
  const me = currentUser(users, token);
  const parentName =
    me?.name || token?.name || token?.username || token?.userName || token?.email || "—";

  const { regionName, cities, blockIndex } = buildPlaces(regions, provinces, blocks);
  const userMap = new Map(users.filter((user) => user._id).map((user) => [user._id, user]));
  const rows = buildRows(
    { pits, manholes, trenches, ofc, couplers, blowing, racks, poles, spans, fdps, assets, surveyPoints },
    regionName,
    blockIndex,
    userMap
  );

  const regionRows: RegionRow[] = regions
    .filter((region) => region?._id && region?.name)
    .map((region) => ({ _id: String(region._id), name: String(region.name) }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const blockCodes = me?.blockCodes?.length ? me.blockCodes : Array.isArray(token?.blockCodes) ? token.blockCodes.map(String) : [];
  const fromBlock = blockCodes
    .map((code) => blockIndex.get(code) || blockIndex.get(String(code).toLowerCase()))
    .find((place) => place?.regionId);
  const inRegion = (region: RegionRow) =>
    rows.some(
      (row) => row.regionId === region._id || row.region.toLowerCase() === region.name.toLowerCase()
    );
  const uttar = regionRows.find((region) => region.name.toLowerCase() === "uttar pradesh");
  const knownRegion = (id?: string) => (id && regionRows.some((region) => region._id === id) ? id : "");
  const defaultRegionId =
    knownRegion(fromBlock?.regionId) || (uttar && inRegion(uttar) ? uttar._id : "") || regionRows.find(inRegion)?._id || "";

  return {
    regions: regionRows,
    cities: cities.sort((a, b) => a.name.localeCompare(b.name)),
    users: users.sort((a, b) => a.name.localeCompare(b.name)),
    rows,
    parentName,
    defaultRegionId,
  };
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-gray-500">
        <span className="h-3 w-0.5 rounded-full bg-gradient-to-b from-[#6B5FCF] to-sky-400" />
        {label}
        {required && <span className="text-red-500">*</span>}
      </span>
      {children}
    </label>
  );
}

export default function RowReportPopup({ onClose }: { onClose: () => void }) {
  const panelRef = useRef<HTMLElement>(null);
  const initial = presetRange("last30");
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [regionId, setRegionId] = useState("");
  const [cityId, setCityId] = useState("all");
  const [userId, setUserId] = useState("all");
  const [entityType, setEntityType] = useState("all");
  const [basedOn, setBasedOn] = useState<"created" | "updated">("created");
  const [duration, setDuration] = useState<DurationKey>("last30");
  const [customFrom, setCustomFrom] = useState(toIso(initial.from));
  const [customTo, setCustomTo] = useState(toIso(initial.to));
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [formatFor, setFormatFor] = useState<ReportRow[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadCatalog()
      .then((next) => {
        if (cancelled) return;
        setCatalog(next);
        setRegionId(next.defaultRegionId);
        if (!next.rows.length && !next.regions.length) {
          setLoadError("Survey data could not be loaded.");
        }
      })
      .catch(() => {
        if (!cancelled) setLoadError("Survey data could not be loaded.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (formatFor) {
        setFormatFor(null);
        return;
      }
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, formatFor]);

  const cities = useMemo(
    () => (catalog?.cities || []).filter((city) => !regionId || city.regionId === regionId),
    [catalog, regionId]
  );

  const range = useMemo(() => {
    if (duration === "custom") {
      const from = parseIso(customFrom);
      const to = parseIso(customTo);
      return { from, to };
    }
    return presetRange(duration);
  }, [duration, customFrom, customTo]);

  const rangeInvalid = duration === "custom" && (!customFrom || !customTo || range.from > range.to);

  const selectedRegion = catalog?.regions.find((region) => region._id === regionId);
  const selectedCity = cityId === "all" ? null : cities.find((city) => city._id === cityId) || null;
  const selectedUser = userId === "all" ? null : catalog?.users.find((user) => user._id === userId) || null;

  const { filtered, scoped } = useMemo(() => {
    const empty = { filtered: [] as ReportRow[], scoped: [] as ReportRow[] };
    if (!catalog || rangeInvalid) return empty;
    const from = startOfDay(range.from).getTime();
    const to = endOfDay(range.to).getTime();
    const located = catalog.rows.some((row) => row.regionId || row.region);
    const owned = catalog.rows.some((row) => row.userId || (row.user && row.user !== "—"));
    const nextScoped: ReportRow[] = [];
    const nextFiltered: ReportRow[] = [];

    catalog.rows.forEach((row) => {
      if (selectedRegion && located) {
        const sameId = row.regionId && row.regionId === selectedRegion._id;
        const sameName = row.region && row.region.toLowerCase() === selectedRegion.name.toLowerCase();
        if (!sameId && !sameName) return;
      }
      if (selectedCity) {
        const sameId = row.cityId && row.cityId === selectedCity._id;
        const sameName = row.city && row.city.toLowerCase() === selectedCity.name.toLowerCase();
        if (!sameId && !sameName) return;
      }
      if (selectedUser && owned) {
        const name = selectedUser.name.toLowerCase();
        const email = selectedUser.email.toLowerCase();
        const rowUser = row.user.toLowerCase();
        const rowId = row.userId.toLowerCase();
        if (row.userId !== selectedUser._id && rowUser !== name && rowUser !== email && rowId !== name && rowId !== email) {
          return;
        }
      }
      if (entityType !== "all" && row.entityType !== entityType) return;
      nextScoped.push(row);
      const time = parseDate(basedOn === "created" ? row.createdAt : row.updatedAt);
      if (time != null && (time < from || time > to)) return;
      nextFiltered.push(row);
    });

    return { filtered: nextFiltered, scoped: nextScoped };
  }, [catalog, range.from, range.to, rangeInvalid, selectedRegion, selectedCity, selectedUser, entityType, basedOn]);

  const visible = filtered.length > 0 || scoped.length === 0 ? filtered : scoped;

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    visible.forEach((row) => map.set(row.entityType, (map.get(row.entityType) || 0) + 1));
    return Array.from(map.entries());
  }, [visible]);

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const pageRows = visible.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const reset = () => {
    const next = presetRange("last30");
    setRegionId(catalog?.defaultRegionId || "");
    setCityId("all");
    setUserId("all");
    setEntityType("all");
    setBasedOn("created");
    setDuration("last30");
    setCustomFrom(toIso(next.from));
    setCustomTo(toIso(next.to));
    setPage(1);
    setStep(1);
  };

  const coverWithDataDates = (rows: ReportRow[]) => {
    const times = rows
      .map((row) => parseDate(basedOn === "created" ? row.createdAt : row.updatedAt))
      .filter((time): time is number => time != null);
    if (!times.length) {
      setDuration("last1y");
      return;
    }
    const oldest = Math.min(...times);
    const newest = Math.max(...times);
    const sixStart = startOfDay(presetRange("last6m").from).getTime();
    const yearStart = startOfDay(presetRange("last1y").from).getTime();
    if (oldest >= sixStart) setDuration("last6m");
    else if (oldest >= yearStart) setDuration("last1y");
    else {
      setDuration("custom");
      setCustomFrom(toIso(new Date(oldest)));
      setCustomTo(toIso(new Date(newest)));
    }
    setPage(1);
  };

  const generate = async (rows: ReportRow[], format: ReportFormat) => {
    if (!rows.length || exporting) return;
    const headers = [
      "Entity Type",
      "Name",
      "Region",
      "City",
      "Block",
      "User",
      "Created On",
      "Updated On",
      "Lat",
      "Long",
      "Accuracy",
      "Details",
    ];
    const body = rows.map((row) => [
      row.entityType,
      row.name,
      row.region,
      row.city,
      row.block,
      row.user,
      formatWhen(row.createdAt),
      formatWhen(row.updatedAt),
      row.latitude,
      row.longitude,
      row.accuracy == null ? "" : String(row.accuracy),
      row.details,
    ]);
    const region = (selectedRegion?.name || "All").replace(/\s+/g, "_");
    const base = `Row_Report_${region}_${formatDay(range.from)}_${formatDay(range.to)}`;
    try {
      setExporting(true);
      setFormatFor(null);
      if (format === "xlsx") {
        const writeExcelFile = (await import("write-excel-file/browser")).default;
        await writeExcelFile([headers, ...body], { sheet: "Row Report" }).toFile(`${base}.xlsx`);
        return;
      }
      if (format === "csv") {
        const csv = [headers, ...body]
          .map((line) => line.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(","))
          .join("\n");
        saveTextFile(csv, `${base}.csv`, "text/csv;charset=utf-8");
        return;
      }
      if (format === "kml") {
        const kml = buildKml(reportPoints(rows), base);
        if (!kml) {
          showErrorToast("No coordinates to export as KML.");
          return;
        }
        saveTextFile(kml, `${base}.kml`, "application/vnd.google-earth.kml+xml");
        return;
      }
      if (format === "shp") {
        const zip = buildShapefileZip(reportPoints(rows), base);
        if (!zip) {
          showErrorToast("No coordinates to export as SHP.");
          return;
        }
        const bytes = new Uint8Array(zip.byteLength);
        bytes.set(zip);
        saveBlob(new Blob([bytes], { type: "application/zip" }), `${base}.zip`);
        return;
      }
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
      const columns = [90, 90, 80, 80, 70, 70, 90, 90, 55, 55, 50, 120];
      let y = 36;
      doc.setFontSize(12);
      doc.text("Export Report", 28, 24);
      doc.setFontSize(7);
      const drawRow = (cells: string[], bold: boolean) => {
        if (y > 540) {
          doc.addPage();
          y = 28;
        }
        let x = 28;
        doc.setFont("helvetica", bold ? "bold" : "normal");
        cells.forEach((cell, index) => {
          doc.text(String(cell || "—").slice(0, 22), x, y, { maxWidth: columns[index] - 6 });
          x += columns[index];
        });
        y += 14;
      };
      drawRow(headers, true);
      body.forEach((line) => drawRow(line, false));
      doc.save(`${base}.pdf`);
    } catch (error) {
      console.error("Row report export failed:", error);
      showErrorToast("Couldn't generate the report.");
    } finally {
      setExporting(false);
    }
  };

  const durationLabel = DURATION_OPTIONS.find((option) => option.value === duration)?.label || "";

  return createPortal(
    <div className="fixed inset-0 z-[6000]">
      <button
        type="button"
        aria-label="Close export report"
        className="absolute inset-0 bg-slate-900/35 backdrop-blur-sm report-backdrop"
        onClick={onClose}
      />
      <aside
        ref={panelRef}
        tabIndex={-1}
        className="report-drawer absolute bottom-0 right-0 z-10 flex flex-col border-l border-[#e6e8ee] bg-white shadow-2xl outline-none transition-[width] duration-200"
        style={{ top: 0, width: step === 1 ? "min(420px, 100vw)" : "min(800px, 100vw)" }}
        role="dialog"
        aria-label="Export Report"
      >
        <style>{`
          @keyframes report-drawer-in {
            from { transform: translateX(100%); }
            to { transform: translateX(0); }
          }
          .report-drawer { animation: report-drawer-in 0.28s ease-out; }
          @keyframes report-backdrop-in {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          .report-backdrop { animation: report-backdrop-in 0.28s ease-out; }
        `}</style>
        <div className="h-1 bg-gradient-to-r from-[#6B5FCF] via-indigo-500 to-sky-400" />
        <div className="border-b border-[#eef0f3] bg-gradient-to-b from-[#f5f3ff] to-white px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-base font-semibold text-gray-900">Export Report</h2>
                <span className="shrink-0 rounded-[6px] bg-[#6B5FCF]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#6B5FCF]">
                  {step === 1 ? "Filter" : "Summary"}
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-gray-500">
                {step === 1 ? "Choose region, user, and the date range to include" : "Review the matching records, then generate the file"}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-[6px] p-1.5 text-gray-500 transition-all duration-200 hover:rotate-90 hover:bg-white hover:text-gray-800 hover:shadow-sm"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button type="button" onClick={() => setStep(1)} className="flex items-center gap-2 text-[12px] font-medium text-[#6B5FCF]">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-[#6B5FCF] text-[10px] font-semibold text-white">1</span>
              Filter Data
            </button>
            <span className="h-px w-6 bg-[#e6e8ee]" />
            <button
              type="button"
              onClick={() => !loading && !rangeInvalid && setStep(2)}
              className={`flex items-center gap-2 text-[12px] font-medium ${step === 2 ? "text-[#6B5FCF]" : "text-gray-400"}`}
            >
              <span
                className={`grid h-5 w-5 place-items-center rounded-full text-[10px] font-semibold ${
                  step === 2 ? "bg-[#6B5FCF] text-white" : "border border-[#e6e8ee] bg-white text-gray-500"
                }`}
              >
                2
              </span>
              Summary
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto px-4 py-4">
          {loading ? (
            <p className="py-16 text-center text-sm text-gray-500">Loading survey data…</p>
          ) : step === 1 ? (
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                if (!rangeInvalid) {
                  setPage(1);
                  setStep(2);
                }
              }}
            >
              {loadError && <p className="text-xs text-red-600 text-center">{loadError}</p>}
              <Field label="Region">
                <select className={inputClass} value={regionId} onChange={(event) => { setRegionId(event.target.value); setCityId("all"); }}>
                  <option value="">--All--</option>
                  {catalog?.regions.map((region) => (
                    <option key={region._id} value={region._id}>
                      {region.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="City">
                <select className={inputClass} value={cityId} onChange={(event) => setCityId(event.target.value)}>
                  <option value="all">--All--</option>
                  {cities.map((city) => (
                    <option key={city._id} value={city._id}>
                      {city.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Parent User">
                <input className={lockedClass} value={catalog?.parentName || "—"} readOnly />
              </Field>
              <Field label="User">
                <select className={inputClass} value={userId} onChange={(event) => setUserId(event.target.value)}>
                  <option value="all">--All--</option>
                  {catalog?.users.map((user) => (
                    <option key={user._id} value={user._id}>
                      {user.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Entity Type">
                <select className={inputClass} value={entityType} onChange={(event) => setEntityType(event.target.value)}>
                  <option value="all">--All--</option>
                  {ENTITY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Duration Based on" required>
                <select
                  className={inputClass}
                  value={basedOn}
                  onChange={(event) => setBasedOn(event.target.value as "created" | "updated")}
                >
                  <option value="created">Created_On</option>
                  <option value="updated">Updated_On</option>
                </select>
              </Field>
              <Field label="Duration" required>
                <select
                  className={inputClass}
                  value={duration}
                  onChange={(event) => setDuration(event.target.value as DurationKey)}
                >
                  {DURATION_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <div className="contents">
                  {duration === "custom" ? (
                    <>
                      <input type="date" className={inputClass} value={customFrom} onChange={(event) => setCustomFrom(event.target.value)} required />
                      <input type="date" className={inputClass} value={customTo} onChange={(event) => setCustomTo(event.target.value)} required />
                    </>
                  ) : (
                    <>
                      <input className={lockedClass} value={formatDay(range.from)} readOnly />
                      <input className={lockedClass} value={formatDay(range.to)} readOnly />
                    </>
                  )}
                </div>
              </div>
              {rangeInvalid && <p className="text-xs text-red-600 text-right">Choose a start date on or before the end date.</p>}
              <button type="submit" className="hidden" />
            </form>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <SummaryItem label="Region" value={selectedRegion?.name || "All"} />
                <SummaryItem label="City" value={selectedCity?.name || "All"} />
                <SummaryItem label="Parent User" value={catalog?.parentName || "—"} />
                <SummaryItem label="User" value={selectedUser?.name || "All"} />
                <SummaryItem label="Entity Type" value={entityType === "all" ? "All" : entityType} />
                <SummaryItem label="Duration" value={`${durationLabel} · ${basedOn === "created" ? "Created_On" : "Updated_On"}`} />
                <SummaryItem label="From" value={formatDay(range.from)} />
                <SummaryItem label="To" value={formatDay(range.to)} />
                <SummaryItem label="Records" value={String(visible.length)} />
              </div>

              {counts.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {counts.map(([type, count]) => (
                    <span key={type} className="rounded-[6px] bg-[#6B5FCF]/10 px-2 py-1 text-[12px] font-medium text-[#6B5FCF]">
                      {type}: {count}
                    </span>
                  ))}
                </div>
              )}

              {filtered.length === 0 && scoped.length > 0 && (
                <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-950 space-y-2">
                  <p>
                    {scoped.length} records match the region, city, and user, but none fall between {formatDay(range.from)} and {formatDay(range.to)}.
                    Those records are listed below, so Generate Report stays available. Last 6 Month and Last 1 Year are in the duration list.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="px-2 py-1 rounded bg-white border border-amber-200" onClick={() => { setDuration("last6m"); setPage(1); }}>
                      Last 6 Month
                    </button>
                    <button type="button" className="px-2 py-1 rounded bg-white border border-amber-200" onClick={() => { setDuration("last1y"); setPage(1); }}>
                      Last 1 Year
                    </button>
                    <button type="button" className="px-2 py-1 rounded bg-white border border-amber-200" onClick={() => coverWithDataDates(scoped)}>
                      Use data dates
                    </button>
                  </div>
                </div>
              )}

              {visible.length === 0 ? (
                <p className="py-10 text-center text-sm text-gray-500">
                  {catalog?.rows.length
                    ? `${catalog.rows.length} records are loaded, but this region, city, or user does not match them. Generate Report will include all loaded records.`
                    : "No survey records were loaded."}
                </p>
              ) : (
                <div className="overflow-hidden rounded-[6px] border border-[#e6e8ee]">
                  <table className="w-full text-[12px]">
                    <thead className="bg-[#f6f7f9] text-gray-500">
                      <tr>
                        {["Type", "Name", "Region", "City", "User", "Created On", "Details"].map((heading) => (
                          <th key={heading} className="px-2 py-2 text-left font-medium">
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((row, index) => (
                        <tr key={`${row.entityType}-${row.name}-${index}`} className="border-t border-gray-100">
                          <td className="whitespace-nowrap px-2 py-2">{row.entityType}</td>
                          <td className="max-w-[140px] truncate px-2 py-2 font-medium text-gray-800" title={row.name}>{row.name}</td>
                          <td className="whitespace-nowrap px-2 py-2">{row.region || "—"}</td>
                          <td className="whitespace-nowrap px-2 py-2">{row.city || "—"}</td>
                          <td className="whitespace-nowrap px-2 py-2">{row.user}</td>
                          <td className="whitespace-nowrap px-2 py-2">{formatWhen(basedOn === "created" ? row.createdAt : row.updatedAt)}</td>
                          <td className="max-w-[180px] truncate px-2 py-2 text-gray-600" title={row.details || ""}>{row.details || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {visible.length > PAGE_SIZE && (
                <div className="flex items-center justify-between text-[12px] text-gray-500">
                  <span>
                    Page {page} of {pageCount}
                  </span>
                  <div className="flex gap-2">
                    <button type="button" className="rounded-[6px] border border-[#e6e8ee] bg-white px-2 py-1 disabled:opacity-40" disabled={page === 1} onClick={() => setPage((value) => value - 1)}>
                      Prev
                    </button>
                    <button type="button" className="rounded-[6px] border border-[#e6e8ee] bg-white px-2 py-1 disabled:opacity-40" disabled={page === pageCount} onClick={() => setPage((value) => value + 1)}>
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[#eef0f3] bg-[#f6f7f9] px-4 py-2.5">
          {step === 2 && (
            <button type="button" onClick={() => setStep(1)} className="h-9 rounded-[6px] border border-[#e6e8ee] bg-white px-4 text-sm font-semibold text-gray-700 hover:bg-[#f6f7f9]">
              Back
            </button>
          )}
          <button type="button" onClick={reset} className="h-9 rounded-[6px] border border-[#e6e8ee] bg-white px-4 text-sm font-semibold text-gray-700 hover:bg-white">
            Reset
          </button>
          {step === 1 ? (
            <button
              type="button"
              disabled={loading || rangeInvalid}
              onClick={() => {
                setPage(1);
                setStep(2);
              }}
              className="h-9 rounded-[6px] bg-gradient-to-r from-[#6B5FCF] to-indigo-500 px-4 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition-all hover:from-[#5a4fbf] hover:to-indigo-600 disabled:opacity-50"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              disabled={(!visible.length && !catalog?.rows.length) || exporting}
              onClick={() => {
                if (visible.length) {
                  setFormatFor(visible);
                  return;
                }
                if (!catalog?.rows.length) return;
                setRegionId("");
                setCityId("all");
                setUserId("all");
                setEntityType("all");
                coverWithDataDates(catalog.rows);
                setFormatFor(catalog.rows);
              }}
              className="h-9 rounded-[6px] bg-gradient-to-r from-[#6B5FCF] to-indigo-500 px-4 text-sm font-semibold text-white shadow-md shadow-indigo-200 transition-all hover:from-[#5a4fbf] hover:to-indigo-600 disabled:opacity-50"
            >
              {exporting ? "Generating…" : "Generate Report"}
            </button>
          )}
        </div>
      </aside>
      {formatFor && (
        <div className="fixed inset-0 z-[6100] flex items-center justify-center p-4">
          <button type="button" aria-label="Cancel format" className="absolute inset-0 bg-slate-900/40" onClick={() => setFormatFor(null)} />
          <div role="dialog" aria-label="Choose report format" className="relative w-full max-w-[420px] overflow-hidden rounded-[8px] border border-[#e6e8ee] bg-white shadow-2xl">
            <div className="h-1 bg-gradient-to-r from-[#6B5FCF] via-indigo-500 to-sky-400" />
            <div className="px-4 py-4">
              <h3 className="text-sm font-semibold text-gray-900">Choose a file format</h3>
              <p className="mt-1 text-[13px] text-gray-500">Pick the extension for this report. This is asked every time.</p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {REPORT_FORMATS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    disabled={exporting}
                    onClick={() => generate(formatFor, option.id)}
                    className="rounded-[6px] border border-[#e6e8ee] bg-white px-2 py-2 text-center hover:border-[#6B5FCF] hover:bg-[#f5f3ff] disabled:opacity-50"
                  >
                    <span className="block text-sm font-semibold text-gray-900">{option.label}</span>
                    <span className="block text-[11px] text-gray-500">{option.ext}</span>
                  </button>
                ))}
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setFormatFor(null)}
                  className="h-8 rounded-[6px] border border-[#e6e8ee] bg-white px-3 text-sm font-semibold text-gray-700 hover:bg-[#f6f7f9]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="relative min-w-0 overflow-hidden rounded-[6px] border border-[#e6e8ee] bg-white px-2.5 py-2">
      <span className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-[#6B5FCF] to-sky-400" />
      <p className="truncate text-[11px] text-gray-500">{label}</p>
      <p className="mt-0.5 truncate text-sm font-semibold text-gray-900" title={value}>{value}</p>
    </div>
  );
}
