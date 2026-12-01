export type ReportPoint = {
  entityType: string;
  name: string;
  region: string;
  city: string;
  block: string;
  user: string;
  created: string;
  latitude: string;
  longitude: string;
  accuracy: string;
  details: string;
  images: string[];
  videos: string[];
};

type Located = ReportPoint & { lat: number; lng: number };

const FIELDS: { name: string; length: number; pick: (row: Located) => string }[] = [
  { name: "TYPE", length: 16, pick: (row) => row.entityType },
  { name: "NAME", length: 40, pick: (row) => row.name },
  { name: "REGION", length: 32, pick: (row) => row.region },
  { name: "CITY", length: 32, pick: (row) => row.city },
  { name: "BLOCK", length: 24, pick: (row) => row.block },
  { name: "USER", length: 32, pick: (row) => row.user },
  { name: "CREATED", length: 22, pick: (row) => row.created },
  { name: "LAT", length: 24, pick: (row) => row.latitude },
  { name: "LON", length: 24, pick: (row) => row.longitude },
  { name: "ACCURACY", length: 24, pick: (row) => row.accuracy },
];

const DBF_TEXT = 254;

function slices(value: string): string[] {
  if (!value) return [];
  const parts: string[] = [];
  for (let index = 0; index < value.length; index += DBF_TEXT) parts.push(value.slice(index, index + DBF_TEXT));
  return parts;
}

function attributeFields(rows: Located[]) {
  const detailSlots = Math.min(24, Math.max(1, ...rows.map((row) => Math.max(1, slices(row.details).length))));
  const imageSlots = Math.min(30, Math.max(0, ...rows.map((row) => (row.images || []).length)));
  const videoSlots = Math.min(15, Math.max(0, ...rows.map((row) => (row.videos || []).length)));
  const fields = [...FIELDS];
  for (let index = 0; index < detailSlots; index += 1) {
    fields.push({
      name: `DET${String(index + 1).padStart(2, "0")}`,
      length: DBF_TEXT,
      pick: (row) => slices(row.details)[index] || "",
    });
  }
  for (let index = 0; index < imageSlots; index += 1) {
    fields.push({
      name: `IMG${String(index + 1).padStart(2, "0")}`,
      length: DBF_TEXT,
      pick: (row) => (row.images || [])[index] || "",
    });
  }
  for (let index = 0; index < videoSlots; index += 1) {
    fields.push({
      name: `VID${String(index + 1).padStart(2, "0")}`,
      length: DBF_TEXT,
      pick: (row) => (row.videos || [])[index] || "",
    });
  }
  return fields;
}

function xml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function locatedRows(rows: ReportPoint[]): Located[] {
  return rows.flatMap((row) => {
    const latitude = row.latitude.trim();
    const longitude = row.longitude.trim();
    if (!latitude || !longitude) return [];
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [];
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return [];
    return [{ ...row, latitude, longitude, lat, lng }];
  });
}

export function buildKml(rows: ReportPoint[], name: string): string | null {
  const points = locatedRows(rows);
  if (!points.length) return null;
  const marks = points
    .map((row) => {
      const lines = [
        row.entityType && `Type: ${row.entityType}`,
        row.region && `Region: ${row.region}`,
        row.city && `City: ${row.city}`,
        row.block && `Block: ${row.block}`,
        row.user && `User: ${row.user}`,
        row.created && `Created: ${row.created}`,
        `Lat: ${row.latitude}`,
        `Long: ${row.longitude}`,
        row.accuracy && `Accuracy: ${row.accuracy}`,
        row.details && row.details,
        ...(row.images || []).map((url, index) => `Image ${index + 1}: ${url}`),
        ...(row.videos || []).map((url, index) => `Video ${index + 1}: ${url}`),
      ].filter(Boolean);
      return `    <Placemark>
      <name>${xml(row.name || row.entityType || "Record")}</name>
      <description>${xml(lines.join("\n"))}</description>
      <Point><coordinates>${row.longitude},${row.latitude},0</coordinates></Point>
    </Placemark>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>${xml(name)}</name>
${marks}
  </Document>
</kml>
`;
}

function fit(value: string, length: number) {
  const out = new Uint8Array(length);
  out.fill(0x20);
  const bytes = new TextEncoder().encode(value || "");
  let end = Math.min(bytes.length, length);
  while (end > 0 && end < bytes.length && (bytes[end] & 0xc0) === 0x80) end -= 1;
  out.set(bytes.subarray(0, end), 0);
  return out;
}

function buildDbf(rows: Located[]) {
  const fields = attributeFields(rows);
  const headerLength = 32 + fields.length * 32 + 1;
  const recordLength = 1 + fields.reduce((sum, field) => sum + field.length, 0);
  const bytes = new Uint8Array(headerLength + rows.length * recordLength + 1);
  const view = new DataView(bytes.buffer);
  const now = new Date();
  bytes[0] = 0x03;
  bytes[1] = now.getFullYear() - 1900;
  bytes[2] = now.getMonth() + 1;
  bytes[3] = now.getDate();
  view.setUint32(4, rows.length, true);
  view.setUint16(8, headerLength, true);
  view.setUint16(10, recordLength, true);
  fields.forEach((field, index) => {
    const offset = 32 + index * 32;
    const name = new TextEncoder().encode(field.name);
    bytes.set(name.subarray(0, 11), offset);
    bytes[offset + 11] = 0x43;
    bytes[offset + 16] = field.length;
  });
  bytes[headerLength - 1] = 0x0d;
  rows.forEach((row, index) => {
    const offset = headerLength + index * recordLength;
    bytes[offset] = 0x20;
    let cursor = offset + 1;
    fields.forEach((field) => {
      bytes.set(fit(field.pick(row), field.length), cursor);
      cursor += field.length;
    });
  });
  bytes[bytes.length - 1] = 0x1a;
  return bytes;
}

function buildShp(rows: Located[]) {
  const fileWords = 50 + rows.length * 14;
  const bytes = new Uint8Array(fileWords * 2);
  const view = new DataView(bytes.buffer);
  view.setInt32(0, 9994, false);
  view.setInt32(24, fileWords, false);
  view.setInt32(28, 1000, true);
  view.setInt32(32, 1, true);
  let xmin = Infinity;
  let ymin = Infinity;
  let xmax = -Infinity;
  let ymax = -Infinity;
  rows.forEach((row, index) => {
    xmin = Math.min(xmin, row.lng);
    ymin = Math.min(ymin, row.lat);
    xmax = Math.max(xmax, row.lng);
    ymax = Math.max(ymax, row.lat);
    const offset = 100 + index * 28;
    view.setInt32(offset, index + 1, false);
    view.setInt32(offset + 4, 10, false);
    view.setInt32(offset + 8, 1, true);
    view.setFloat64(offset + 12, row.lng, true);
    view.setFloat64(offset + 20, row.lat, true);
  });
  view.setFloat64(36, xmin, true);
  view.setFloat64(44, ymin, true);
  view.setFloat64(52, xmax, true);
  view.setFloat64(60, ymax, true);
  return bytes;
}

function buildShx(rows: Located[]) {
  const fileWords = 50 + rows.length * 4;
  const bytes = new Uint8Array(fileWords * 2);
  const view = new DataView(bytes.buffer);
  view.setInt32(0, 9994, false);
  view.setInt32(24, fileWords, false);
  view.setInt32(28, 1000, true);
  view.setInt32(32, 1, true);
  let xmin = Infinity;
  let ymin = Infinity;
  let xmax = -Infinity;
  let ymax = -Infinity;
  rows.forEach((row, index) => {
    xmin = Math.min(xmin, row.lng);
    ymin = Math.min(ymin, row.lat);
    xmax = Math.max(xmax, row.lng);
    ymax = Math.max(ymax, row.lat);
    const offset = 100 + index * 8;
    view.setInt32(offset, 50 + index * 14, false);
    view.setInt32(offset + 4, 10, false);
  });
  view.setFloat64(36, xmin, true);
  view.setFloat64(44, ymin, true);
  view.setFloat64(52, xmax, true);
  view.setFloat64(60, ymax, true);
  return bytes;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let crc = index;
    for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    table[index] = crc;
  }
  return table;
})();

function crc32(data: Uint8Array) {
  let crc = 0xffffffff;
  for (let index = 0; index < data.length; index += 1) crc = CRC_TABLE[(crc ^ data[index]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function dosStamp(date: Date) {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time, day };
}

function buildZip(files: { name: string; data: Uint8Array }[]) {
  const encoder = new TextEncoder();
  const names = files.map((file) => encoder.encode(file.name));
  const stamp = dosStamp(new Date());
  let size = 22;
  files.forEach((file, index) => {
    size += 30 + names[index].length + file.data.length;
    size += 46 + names[index].length;
  });
  const bytes = new Uint8Array(size);
  const view = new DataView(bytes.buffer);
  const localOffsets: number[] = [];
  let cursor = 0;
  files.forEach((file, index) => {
    const crc = crc32(file.data);
    localOffsets.push(cursor);
    view.setUint32(cursor, 0x04034b50, true);
    view.setUint16(cursor + 4, 20, true);
    view.setUint16(cursor + 8, 0, true);
    view.setUint16(cursor + 10, stamp.time, true);
    view.setUint16(cursor + 12, stamp.day, true);
    view.setUint32(cursor + 14, crc, true);
    view.setUint32(cursor + 18, file.data.length, true);
    view.setUint32(cursor + 22, file.data.length, true);
    view.setUint16(cursor + 26, names[index].length, true);
    bytes.set(names[index], cursor + 30);
    bytes.set(file.data, cursor + 30 + names[index].length);
    cursor += 30 + names[index].length + file.data.length;
  });
  const central = cursor;
  files.forEach((file, index) => {
    const crc = crc32(file.data);
    view.setUint32(cursor, 0x02014b50, true);
    view.setUint16(cursor + 4, 20, true);
    view.setUint16(cursor + 6, 20, true);
    view.setUint16(cursor + 10, 0, true);
    view.setUint16(cursor + 12, stamp.time, true);
    view.setUint16(cursor + 14, stamp.day, true);
    view.setUint32(cursor + 16, crc, true);
    view.setUint32(cursor + 20, file.data.length, true);
    view.setUint32(cursor + 24, file.data.length, true);
    view.setUint16(cursor + 28, names[index].length, true);
    view.setUint32(cursor + 42, localOffsets[index], true);
    bytes.set(names[index], cursor + 46);
    cursor += 46 + names[index].length;
  });
  view.setUint32(cursor, 0x06054b50, true);
  view.setUint16(cursor + 8, files.length, true);
  view.setUint16(cursor + 10, files.length, true);
  view.setUint32(cursor + 12, cursor - central, true);
  view.setUint32(cursor + 16, central, true);
  return bytes;
}

const WGS84 =
  'GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]';

/** Shapefile package (shp, shx, dbf, prj, cpg) zipped so GIS apps can open it. */
export function buildShapefileZip(rows: ReportPoint[], stem: string): Uint8Array | null {
  const points = locatedRows(rows);
  if (!points.length) return null;
  const safe = stem.replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "") || "report";
  const text = new TextEncoder();
  return buildZip([
    { name: `${safe}.shp`, data: buildShp(points) },
    { name: `${safe}.shx`, data: buildShx(points) },
    { name: `${safe}.dbf`, data: buildDbf(points) },
    { name: `${safe}.prj`, data: text.encode(WGS84) },
    { name: `${safe}.cpg`, data: text.encode("UTF-8") },
  ]);
}
