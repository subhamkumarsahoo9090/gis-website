// utils/downloadData.ts
import jsPDF from "jspdf";

export type DownloadFormat = "json" | "csv" | "excel" | "pdf" | "shp";

interface DownloadOptions {
  excludeKeys?: string[];
  customPdfGenerator?: (data: any, doc: jsPDF) => void;
  fileExtension?: string;
}

/**
 * Main download helper
 */
export async function downloadData(
  data: any,
  format: DownloadFormat,
  fileName: string,
  options: DownloadOptions = {}
) {
  const { excludeKeys = [], customPdfGenerator, fileExtension } = options;

  const cleanedData = removeKeys(data, excludeKeys);

  switch (format) {
    case "json":
      downloadJSON(cleanedData, fileName);
      break;

    case "csv":
      downloadCSV(cleanedData, fileName);
      break;

    case "excel":
      await downloadExcel(cleanedData, fileName);
      break;

    case "shp":
      downloadSHP(cleanedData, fileName);
      break;

    case "pdf":
      downloadPDF(cleanedData, fileName, customPdfGenerator);
      break;

    default:
      throw new Error("Unsupported download format");
  }
}

/* -------------------------------- Helpers -------------------------------- */

function removeKeys(obj: any, excludeKeys: string[]): any {
  if (Array.isArray(obj)) {
    return obj.map((item) => removeKeys(item, excludeKeys));
  }

  if (obj && typeof obj === "object") {
    return Object.keys(obj).reduce((acc: any, key) => {
      if (!excludeKeys.includes(key)) {
        acc[key] = removeKeys(obj[key], excludeKeys);
      }
      return acc;
    }, {});
  }

  return obj;
}

/* -------------------------------- JSON -------------------------------- */

function downloadJSON(data: any, fileName: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  triggerDownload(blob, `${fileName}.json`);
}

/* -------------------------------- CSV -------------------------------- */

function downloadCSV(data: any, fileName: string) {
  // Flatten only top-level + key trench info
  const flatData = flattenObject(data);

  const headers = Object.keys(flatData);
  const values = Object.values(flatData).map(String);

  const csv = `${headers.join(",")}\n${values.join(",")}`;

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  triggerDownload(blob, `${fileName}.csv`);
}

/* -------------------------------- Excel -------------------------------- */

async function downloadExcel(data: any, fileName: string) {
  const writeExcelFile = (await import("write-excel-file/browser")).default;
  const flatData = flattenObject(data);
  const headers = Object.keys(flatData);
  const sheetData = [headers, headers.map((key) => flatData[key] ?? "")];

  await writeExcelFile(sheetData, { sheet: "Trench Data" }).toFile(
    `${fileName}.xlsx`
  );
}

/* -------------------------------- PDF -------------------------------- */

function downloadPDF(
  data: any,
  fileName: string,
  customPdfGenerator?: (data: any, doc: jsPDF) => void
) {
  const doc = new jsPDF();

  if (customPdfGenerator) {
    customPdfGenerator(data, doc);
  } else {
    doc.setFontSize(14);
    doc.text("Trench Data", 10, 10);
    doc.setFontSize(10);
    doc.text(JSON.stringify(data, null, 2), 10, 20);
  }

  doc.save(`${fileName}.pdf`);
}

/* -------------------------------- SHP -------------------------------- */

function downloadSHP(data: any, fileName: string) {
  try {
    // Extract coordinates and properties for shapefile
    const features = [];
    
    // Handle trench data with startPit and endPit
    if (data.startPit && data.endPit) {
      const coordinates = [];
      
      // Add start point
      if (data.startPit.latitude && data.startPit.longitude) {
        coordinates.push([data.startPit.longitude, data.startPit.latitude]);
      }
      
      // Add intermediate coordinates if available
      if (data.coordinates && Array.isArray(data.coordinates)) {
        data.coordinates.forEach((coord: any) => {
          if (coord.latitude && coord.longitude) {
            coordinates.push([coord.longitude, coord.latitude]);
          }
        });
      }
      
      // Add end point
      if (data.endPit.latitude && data.endPit.longitude) {
        coordinates.push([data.endPit.longitude, data.endPit.latitude]);
      }
      
      if (coordinates.length >= 2) {
        features.push({
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: coordinates
          },
          properties: flattenObject(data)
        });
      }
    } else if (data.latitude && data.longitude) {
      // Point feature
      features.push({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [data.longitude, data.latitude]
        },
        properties: flattenObject(data)
      });
    }
    
    if (features.length === 0) {
      console.warn('No valid geometry found for SHP export');
      // Fallback to JSON
      downloadJSON(data, fileName);
      return;
    }
    
    // Create GeoJSON
    const geojson = {
      type: 'FeatureCollection',
      features: features
    };
    
    // Convert to GeoJSON string and create blob
    const geojsonContent = JSON.stringify(geojson, null, 2);
    const blob = new Blob([geojsonContent], { type: 'application/json' });
    
    // Download as GeoJSON (can be converted to SHP using GIS software)
    triggerDownload(blob, `${fileName}.geojson`);
    
  } catch (error) {
    console.error('SHP generation failed:', error);
    // Fallback to JSON
    downloadJSON(data, fileName);
  }
}

/* -------------------------------- Utils -------------------------------- */

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();

  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Flattens nested objects like:
 * startPit.name → "Ghg"
 * endPit.latitude → 28.61
 */
function flattenObject(obj: any, parentKey = "", result: any = {}) {
  for (const key in obj) {
    const newKey = parentKey ? `${parentKey}_${key}` : key;

    if (
      typeof obj[key] === "object" &&
      obj[key] !== null &&
      !Array.isArray(obj[key])
    ) {
      flattenObject(obj[key], newKey, result);
    } else if (Array.isArray(obj[key])) {
      result[newKey] = obj[key].length;
    } else {
      result[newKey] = obj[key];
    }
  }

  return result;
}
