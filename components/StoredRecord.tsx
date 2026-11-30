import { formatWhen } from "@/utils/formatDate";
import { collectMedia } from "@/lib/media";
import { exactDecimal } from "@/lib/coord";

const HIDDEN = new Set(["_id", "id", "__v", "password", "token", "refreshToken", "latitudeExact", "longitudeExact"]);
const isObjectId = (value: unknown) => typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);
const MEDIA_KEYS = new Set(["images", "videos", "image"]);

const LABELS: Record<string, string> = {
  _id: "ID",
  roadoffset: "Road offset",
  centreLineDistance: "Centre line distance",
  centerLineDistance: "Center line distance",
  createdAt: "Created",
  updatedAt: "Updated",
  createdBy: "Created by",
  isManHole: "Manhole",
  isCoupler: "Coupler",
  isOFC: "OFC linked",
  isAcquire: "Acquired",
  ofcId: "OFC",
  gpName: "GP name",
  mcgmWard: "MCGM ward",
  typeOfOFC: "Type of OFC",
  typeOfManhole: "Type of manhole",
  sizeOfManhole: "Size of manhole",
  makeAndSize: "Make and size",
  nearestLandmark: "Nearest landmark",
  chainageNumber: "Chainage",
  trenchPicked: "Trench",
  prevCoordinate: "Previous coordinate",
  nextCoordinate: "Next coordinate",
  distanceFromPrev: "Distance from previous",
  startManholePit: "Start pit",
  endManholePit: "End pit",
  startPit: "Start pit",
  endPit: "End pit",
  blowingManhole: "Blowing manhole",
  servedByRing: "Served by ring",
  protectionLayer: "Protection layer",
  manualDepth: "Manual depth",
  depthScan: "Depth scan",
  gapReason: "Gap reason",
  numberOfDucts: "Number of ducts",
  trenchHeight: "Trench height",
  trenchWidth: "Trench width",
  trenchLength: "Trench length",
  trenchType: "Trench type",
  trenchServiceType: "Trench service type",
  strataType: "Strata type",
  ownershipType: "Ownership",
  acquireFrom: "Acquired from",
  networkId: "Network ID",
  itemCode: "Item code",
  selectVendor: "Vendor",
  ownVendor: "Own vendor",
  locationA: "Location A",
  locationB: "Location B",
  couplerType: "Coupler type",
  drumId: "Drum ID",
  startReading: "Start reading",
  endReading: "End reading",
  readingUsed: "Reading used",
  lengthOfOfcUsed: "Length of OFC used",
  blockcode: "Block code",
  latitude: "Lat",
  longitude: "Long",
};

function pretty(key: string) {
  if (LABELS[key]) return LABELS[key];
  const spaced = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/_/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function decimalOf(value: unknown): string | null {
  if (isRecord(value) && value.$numberDecimal != null) return String(value.$numberDecimal);
  return null;
}

function formatScalar(value: unknown): string {
  if (value == null || value === "") return "—";
  const decimal = decimalOf(value);
  if (decimal != null) return decimal;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") {
    return Number.isInteger(value) ? String(value) : String(Math.round(value * 1e6) / 1e6);
  }
    if (typeof value === "string") {
    if (value === "[object Object]") return "—";
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) {
      const date = new Date(value);
      if (!Number.isNaN(date.getTime())) {
        return formatWhen(date);
      }
    }
    return value;
  }
  if (typeof value === "object") return "—";
  return String(value);
}

function shortRef(value: Record<string, unknown>): string | null {
  const keys = Object.keys(value).filter((key) => !HIDDEN.has(key) && key !== "_id");
  const named = typeof value.name === "string" ? value.name : "";
  const email = typeof value.email === "string" ? value.email : "";
  const role = typeof value.role === "string" ? value.role : "";
  const code = typeof value.code === "string" && !isObjectId(value.code) ? value.code : "";
  const onlyIdentity = keys.every((key) => ["name", "email", "role", "code"].includes(key));
  if (named && (onlyIdentity || (!value.latitude && !value.depth && !value.images && keys.length <= 6))) {
    return [named, code && code !== named ? code : "", email, role].filter(Boolean).join(" · ");
  }
  return null;
}

function rowsFrom(record: Record<string, unknown>, prefix = ""): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  for (const [key, value] of Object.entries(record)) {
    if (HIDDEN.has(key) || isObjectId(value)) continue;
    const label = prefix ? `${prefix} · ${pretty(key)}` : pretty(key);

    if (key === "latitude" || key === "longitude") {
      const exact = exactDecimal(
        key === "latitude"
          ? (record.latitudeExact ?? value)
          : (record.longitudeExact ?? value)
      );
      rows.push({ label, value: exact || "—" });
      continue;
    }

    if (key === "accuracy" || key === "gpsAccuracy" || key === "locationAccuracy") {
      rows.push({ label, value: exactDecimal(value) || "—" });
      continue;
    }

    if (MEDIA_KEYS.has(key)) {
      if (Array.isArray(value)) {
        rows.push({ label, value: value.length ? `${value.length} file${value.length === 1 ? "" : "s"}` : "—" });
      } else {
        rows.push({ label, value: value ? "Attached" : "—" });
      }
      continue;
    }

    if (Array.isArray(value)) {
      if (!value.length) {
        rows.push({ label, value: "—" });
        continue;
      }
      if (isRecord(value[0])) {
        if (value.length > 8) {
          rows.push({ label, value: `${value.length} items` });
        } else {
          value.forEach((item, index) => {
            if (isRecord(item)) rows.push(...rowsFrom(item, `${label} ${index + 1}`));
          });
        }
      } else {
        const texts = value.map(formatScalar).filter((item) => item && item !== "—" && !isObjectId(item));
        if (texts.length) rows.push({ label, value: texts.join(", ") });
      }
      continue;
    }

    if (isRecord(value)) {
      const decimal = decimalOf(value);
      if (decimal != null) {
        rows.push({ label, value: decimal });
        continue;
      }
      const named = shortRef(value);
      if (named) {
        rows.push({ label, value: named });
        continue;
      }
      if (typeof value.name === "string" && value.name) {
        rows.push({ label, value: value.name });
        continue;
      }
      const note = ["reason", "message", "text", "description"].map((key) => value[key]).find((item) => typeof item === "string" && item);
      rows.push({ label, value: typeof note === "string" ? note : "—" });
      continue;
    }

    rows.push({ label, value: formatScalar(value) });
  }
  return rows;
}

const SHOWN_ELSEWHERE = ["name", ...MEDIA_KEYS];

export function StoredRecord({
  title,
  data,
  exclude = [],
}: {
  title?: string;
  data: Record<string, unknown> | null | undefined;
  /** Top-level fields the drawer already shows in its own sections. */
  exclude?: string[];
}) {
  const mediaKeys = collectMedia(data).keys;
  const skip = new Set([...SHOWN_ELSEWHERE, ...exclude, ...mediaKeys]);
  const remaining = Object.fromEntries(Object.entries(data || {}).filter(([key]) => !skip.has(key)));
  const rows = rowsFrom(remaining);
  if (!rows.length) return null;

  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold text-gray-800">{title || "Other details"}</h3>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border border-gray-200 bg-white p-3">
        {rows.map((row) => {
          const highlight = row.label === "Accuracy";
          return (
            <div key={row.label} className={highlight ? "min-w-0 rounded-[6px] bg-[#f5f3ff] px-2 py-1.5 -mx-1 ring-1 ring-[#6B5FCF]/30" : "min-w-0"}>
              <dt className={highlight ? "text-[11px] font-bold uppercase tracking-wide text-[#6B5FCF]" : "text-[11px] text-gray-500"}>{row.label}</dt>
              <dd className={highlight ? "text-base font-bold text-[#3d3480] break-words" : "text-sm font-medium text-gray-900 break-words"}>{row.value}</dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
