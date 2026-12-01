// utils/downloadUtils.ts
import { jsPDF } from 'jspdf';
import { formatWhen } from './formatDate';
import { latText, lngText } from '@/lib/coord';
import { isDatabaseId } from '@/lib/refId';
import { collectMedia } from '@/lib/media';

export type DownloadFormat = 'json' | 'csv' | 'pdf' | 'excel' | 'shp';

// Enhanced flatten function that handles nested objects properly
const flattenObject = (obj: any, prefix = '', excludeKeys: string[] = []): Record<string, string> => {
  return Object.keys(obj).reduce((acc, key) => {
    if (excludeKeys.includes(key)) return acc;
    
    const pre = prefix.length ? `${prefix}.` : '';
    const value = obj[key];
    
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      // If the nested object is complex (like pit), flatten it recursively
      if (Object.keys(value).length > 0) {
        Object.assign(acc, flattenObject(value, pre + key, excludeKeys));
      } else {
        acc[pre + key] = '[Empty Object]';
      }
    } else if (Array.isArray(value)) {
      // Handle arrays
      acc[pre + key + '_count'] = value.length.toString();
      
      // For media arrays, include sample URLs
      if ((key === 'images' || key === 'videos') && value.length > 0) {
        const sampleCount = Math.min(value.length, 3);
        acc[pre + key + '_samples'] = value.slice(0, sampleCount).join('; ');
      }
    } else {
      // Handle primitive values
      const text = value === null || value === undefined ? '' : String(value);
      acc[pre + key] = /^\d{4}-\d{2}-\d{2}T/.test(text) ? formatWhen(text) : text;
    }
    return acc;
  }, {} as Record<string, string>);
};

// Generate CSV content from flattened data
const generateCsvContent = (data: any, excludeKeys: string[] = []): string => {
  const flatData = flattenObject(data, '', excludeKeys);
  
  const headers = Object.keys(flatData).join(',');
  const values = Object.values(flatData)
    .map(value => {
      // Escape quotes and wrap in quotes
      const escaped = String(value).replace(/"/g, '""');
      return `"${escaped}"`;
    })
    .join(',');
  
  return `${headers}\n${values}`;
};

// Helper function to download any blob
const downloadBlob = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

// Format key for display
const formatKey = (key: string): string => {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/_/g, ' ')
    .replace(/^./, str => str.toUpperCase());
};

// Generate PDF content specifically for manhole data
const generateManholePdfContent = (data: any, doc: any) => {
  const pit = data.pit || {};
  
  doc.setFontSize(16);
  doc.text('Manhole Inspection Report', 10, 10);
  
  doc.setFontSize(10);
  doc.text(`Report ID: ${data._id?.slice(-8) || 'N/A'}`, 10, 20);
  doc.text(`Generated: ${formatWhen(new Date())}`, 10, 27);
  
  let y = 40;
  
  // Basic Information Section
  doc.setFontSize(12);
  doc.text('1. Basic Information', 10, y);
  y += 10;
  
  doc.setFontSize(10);
  const basicInfo = [
    { label: 'Manhole ID', value: data._id?.slice(-8) || 'N/A' },
    { label: 'Pit Name', value: pit.name || 'N/A' },
    { label: 'Type of Manhole', value: data.typeOfPit || data.typeOfManhole || 'N/A' },
    { label: 'Size of Manhole', value: data.sizeOfPit || data.sizeOfManhole || 'N/A' },
    { label: 'Depth', value: `${data.depth || 0} meters` },
    { label: 'Roadside', value: data.roadside || 'N/A' },
    { label: 'Center Line Distance', value: `${data.centreLineDistance || 0} meters` },
    { label: 'Nearest Landmark', value: data.nearestLandmark || 'N/A' },
  ];
  
  basicInfo.forEach(info => {
    doc.text(`${info.label}: ${info.value}`, 10, y);
    y += 7;
  });
  
  y += 10;
  
  // Location Information
  if (pit.latitude || pit.longitude) {
    doc.setFontSize(12);
    doc.text('2. Location Details', 10, y);
    y += 10;
    
    doc.setFontSize(10);
    const locationInfo = [
      { label: 'Lat', value: latText(pit) },
      { label: 'Long', value: lngText(pit) },
      { label: 'Chainage', value: pit.chainageNumber || 'N/A' },
      { label: 'Road Offset', value: pit.roadoffset ? `${pit.roadoffset} meters` : 'N/A' },
    ];
    
    locationInfo.forEach(info => {
      doc.text(`${info.label}: ${info.value}`, 10, y);
      y += 7;
    });
    
    y += 10;
  }
  
  // Media Information
  if (data.images?.length > 0 || data.videos?.length > 0) {
    doc.setFontSize(12);
    doc.text('3. Media Attachments', 10, y);
    y += 10;
    
    doc.setFontSize(10);
    if (data.images?.length > 0) {
      doc.text(`Images: ${data.images.length}`, 10, y);
      y += 7;
      
      // Show first few image URLs
      data.images.slice(0, 3).forEach((url: string, index: number) => {
        if (y > 280) {
          doc.addPage();
          y = 20;
        }
        const shortUrl = url.length > 80 ? url.substring(0, 77) + '...' : url;
        doc.text(`  ${index + 1}. ${shortUrl}`, 15, y);
        y += 7;
      });
      
      if (data.images.length > 3) {
        doc.text(`  ... and ${data.images.length - 3} more images`, 15, y);
        y += 7;
      }
    }
    
    if (data.videos?.length > 0) {
      doc.text(`Videos: ${data.videos.length}`, 10, y);
      y += 7;
    }
    
    y += 10;
  }
  
  // Metadata
  doc.setFontSize(12);
  doc.text('4. Metadata', 10, y);
  y += 10;
  
  doc.setFontSize(10);
  const metadata = [
    { label: 'Created By', value: data.createdBy?.slice(-8) || 'N/A' },
    { label: 'Created At', value: formatWhen(data.createdAt) },
    { label: 'Last Updated', value: formatWhen(data.updatedAt) },
  ];
  
  metadata.forEach(info => {
    doc.text(`${info.label}: ${info.value}`, 10, y);
    y += 7;
  });
  
  return y;
};

const FIELD_LABELS: Record<string, string> = {
  networkId: "Network",
  drumId: "Drum",
  gpName: "GP Name",
  roadoffset: "Road Offset",
  chainageNumber: "Chainage",
  trenchHeight: "Height",
  trenchWidth: "Width",
  trenchLength: "Length",
  trenchType: "Trench Type",
  trenchServiceType: "Service Type",
  numberOfDucts: "Ducts",
  strataType: "Strata",
  ownershipType: "Ownership",
  ownVendor: "Own Vendor",
  selectVendor: "Vendor",
  itemCode: "Item Code",
  servedByRing: "Ring",
  startPit: "Start Pit",
  endPit: "End Pit",
  pitCoordinates: "Depth",
  isManHole: "Manhole",
  isCoupler: "Coupler",
  isOFC: "OFC",
  isAcquire: "Acquired",
  createdAt: "Created",
  updatedAt: "Updated",
};

const SKIP_KEYS = new Set([
  "_id", "id", "__v", "password", "token", "refreshtoken",
  "latitudeexact", "longitudeexact", "userid",
]);

const prettyField = (key: string) => {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  const spaced = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();
  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : key;
};

const isIdKey = (key: string) => {
  if (SKIP_KEYS.has(key.toLowerCase())) return true;
  if (/^_?id$/i.test(key)) return true;
  return /Id$/.test(key) && key !== "networkId" && key !== "drumId";
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

const cellText = (value: unknown): string => {
  if (value == null || value === "") return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return Number.isInteger(value) ? String(value) : String(Math.round(value * 1e6) / 1e6);
  const text = String(value);
  if (isDatabaseId(text)) return "";
  return /^\d{4}-\d{2}-\d{2}T/.test(text) ? formatWhen(text) : text;
};

const MEDIA_URL = /^https?:\/\//i;

const mediaUrl = (value: unknown): string => {
  if (typeof value === "string" && MEDIA_URL.test(value.trim())) return value.trim();
  if (!isRecord(value)) return "";
  for (const key of ["secure_url", "secureUrl", "url", "image", "video", "src", "path"]) {
    const nested = value[key];
    if (typeof nested === "string" && MEDIA_URL.test(nested.trim())) return nested.trim();
  }
  return "";
};

const isMediaKey = (key: string) => /image|video|photo|scan|thumbnail|picture/i.test(key);

/** Same files the detail screen shows: this record, plus its start and end pits. */
const shownMedia = (data: any) => {
  const images: string[] = [];
  const videos: string[] = [];
  const seen = new Set<string>();
  const add = (record: unknown) => {
    const media = collectMedia(record);
    media.images.forEach((url) => {
      if (!url || seen.has(url)) return;
      seen.add(url);
      images.push(url);
    });
    media.videos.forEach((url) => {
      if (!url || seen.has(url)) return;
      seen.add(url);
      videos.push(url);
    });
  };
  add(data);
  add(data?.startPit);
  add(data?.endPit);
  add(data?.startManholePit);
  add(data?.endManholePit);
  add(data?.trench);
  add(data?.trench?.startPit);
  add(data?.trench?.endPit);
  return { images, videos };
};

const namedRef = (value: Record<string, unknown>): string | null => {
  const keys = Object.keys(value).filter((key) => !isIdKey(key));
  const name = typeof value.name === "string" ? value.name : "";
  const code = typeof value.code === "string" && !isDatabaseId(value.code) ? value.code : "";
  const email = typeof value.email === "string" ? value.email : "";
  const role = typeof value.role === "string" ? value.role : "";
  const rich = keys.some((key) =>
    [
      "latitude", "longitude", "depth", "images", "videos", "image", "video", "depthScan",
      "trenchHeight", "roadside", "accuracy", "pitCoordinates", "coordinates",
      "prevCoordinate", "nextCoordinate", "landmarks", "startPit", "endPit",
    ].includes(key)
  ) || Object.values(value).some((item) => mediaUrl(item) !== "");
  if (rich || (!name && !code && !email)) return null;
  if (keys.length > 8) return null;
  return [name, code && code !== name ? code : "", email, role].filter(Boolean).join(" · ") || null;
};

/** Detail columns, plus the images and videos shown on the detail screen. */
const recordSheet = (data: any): { columns: Array<[string, string]>; images: string[]; videos: string[] } => {
  const columns: Array<[string, string]> = [];

  const skipMedia = (value: unknown, key: string) => {
    if (!isMediaKey(key)) return false;
    const items = Array.isArray(value) ? value : [value];
    return items.some((item) => mediaUrl(item));
  };

  const walk = (value: unknown, label: string, key = "") => {
    if (value == null || value === "") return;
    if (typeof value === "string" && isDatabaseId(value)) return;
    if (key && skipMedia(value, key)) return;
    if (isRecord(value) && "$numberDecimal" in value) {
      const text = cellText(value.$numberDecimal);
      if (label && text) columns.push([label, text]);
      return;
    }
    if (Array.isArray(value)) {
      if (!value.length || !label) return;
      if (value.every((item) => item == null || typeof item !== "object")) {
        const text = value.map(cellText).filter((item) => item && !mediaUrl(item)).join(", ");
        if (text) columns.push([label, text]);
        return;
      }
      value.forEach((item, index) => walk(item, `${label} ${index + 1}`));
      return;
    }
    if (isRecord(value)) {
      const title = namedRef(value);
      if (title && label) {
        columns.push([label, title]);
        return;
      }
      Object.keys(value).forEach((childKey) => {
        if (isIdKey(childKey)) return;
        walk(value[childKey], label ? `${label} ${prettyField(childKey)}` : prettyField(childKey), childKey);
      });
      return;
    }
    const text = cellText(value);
    if (label && text && !mediaUrl(value)) columns.push([label, text]);
  };

  walk(data, "");
  return { columns: columns.length ? columns : [["Details", ""]], ...shownMedia(data) };
};

/** One Excel sheet: column headers on row 1, this record on row 2. */
const excelLink = (url: string, label: string) => {
  const safeUrl = url.replace(/"/g, '""');
  const safeLabel = label.replace(/"/g, '""');
  return {
    value: `=HYPERLINK("${safeUrl}","${safeLabel}")`,
    type: "Formula" as const,
    fontSize: 10,
    textColor: "#6B5FCF",
    textDecoration: { underline: true as const },
    align: "center" as const,
    alignVertical: "center" as const,
    height: 22,
  };
};

export const downloadRecordExcel = async (data: any, fileName: string) => {
  const writeExcelFile = (await import("write-excel-file/browser")).default;
  const { columns, images, videos } = recordSheet(data);
  const mediaHeaders = [
    ...images.map((_, index) => `Image ${index + 1}`),
    ...videos.map((_, index) => `Video ${index + 1}`),
  ];
  const headerStyle = {
    fontWeight: "bold" as const,
    backgroundColor: "#6B5FCF",
    textColor: "#FFFFFF",
    align: "center" as const,
    alignVertical: "center" as const,
    wrap: true,
    height: 32,
  };
  const sheet = [
    [...columns.map(([label]) => ({ value: label, ...headerStyle })), ...mediaHeaders.map((label) => ({ value: label, ...headerStyle }))],
    [
      ...columns.map(([, value]) => ({
        value,
        alignVertical: "center" as const,
        wrap: true,
        height: 22,
      })),
      ...images.map((url, index) => excelLink(url, `Image ${index + 1}`)),
      ...videos.map((url, index) => excelLink(url, `Video ${index + 1}`)),
    ],
  ];

  await writeExcelFile(sheet, {
    sheet: "Details",
    stickyRowsCount: 1,
    columns: [
      ...columns.map(([label]) => ({ width: Math.min(26, Math.max(14, label.length + 2)) })),
      ...mediaHeaders.map(() => ({ width: 16 })),
    ],
  }).toFile(`${fileName}.xlsx`);
};

// Generate Excel content (using CSV for now)
const generateExcelContent = (data: any, excludeKeys: string[] = []): string => {
  // Flatten the data first
  const flatData = flattenObject(data, '', excludeKeys);
  
  // Create header with formatted names
  const headers = Object.keys(flatData).map(key => formatKey(key)).join(',');
  
  // Create values row
  const values = Object.values(flatData)
    .map(value => {
      const escaped = String(value).replace(/"/g, '""');
      return `"${escaped}"`;
    })
    .join(',');
  
  return `${headers}\n${values}`;
};

// Generate JSON content with cleaned data
const generateJsonContent = (data: any, excludeKeys: string[] = []): string => {
  // Create a clean copy
  const cleanData = { ...data };
  excludeKeys.forEach(key => {
    delete cleanData[key];
  });
  
  return JSON.stringify(cleanData, null, 2);
};

// Main download functions
export const downloadData = async (
  data: any, 
  format: DownloadFormat, 
  fileName?: string,
  options?: {
    excludeKeys?: string[];
    customPdfGenerator?: (data: any, doc: any) => number;
    fileExtension?: string;
  }
) => {
  const defaultName = `${data.name || data._id || 'export'}-${new Date().toISOString().split('T')[0]}`;
  const name = fileName || defaultName;
  const excludeKeys = options?.excludeKeys || ['__v'];
  const fileExt = options?.fileExtension || format;

  switch (format) {
    case 'json':
      const jsonContent = generateJsonContent(data, excludeKeys);
      const jsonBlob = new Blob([jsonContent], { type: 'application/json' });
      downloadBlob(jsonBlob, `${name}.${fileExt}`);
      break;
      
    case 'csv':
      const csvContent = generateCsvContent(data, excludeKeys);
      const csvBlob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      downloadBlob(csvBlob, `${name}.${fileExt}`);
      break;
      
    case 'excel':
      // For Excel, we'll generate CSV with .xlsx extension for better UX
      // Note: This creates a CSV file with .xlsx extension
      // For true Excel files, you'd need a library like xlsx
      const excelContent = generateExcelContent(data, excludeKeys);
      const excelBlob = new Blob([excelContent], { 
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
      });
      downloadBlob(excelBlob, `${name}.${fileExt}`);
      break;
      
    case 'shp':
      await downloadAsShp(data, name, excludeKeys);
      break;
      
    case 'pdf':
      await downloadAsPdf(data, name, excludeKeys, options?.customPdfGenerator);
      break;
  }
};

export const downloadAsShp = async (
  data: any,
  fileName: string,
  excludeKeys: string[] = []
) => {
  try {
    // Extract coordinates and properties for shapefile
    const features = [];
    
    // Handle different data types
    if (data.latitude && data.longitude) {
      // Point feature (for pits, manholes, etc.)
      features.push({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [data.longitude, data.latitude]
        },
        properties: flattenObject(data, '', excludeKeys)
      });
    } else if (data.startPit && data.endPit) {
      // Line feature (for trenches, OFCs, etc.)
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
          properties: flattenObject(data, '', excludeKeys)
        });
      }
    } else if (data.startManholePit && data.endManholePit) {
      // Line feature for OFC data
      const coordinates = [];
      
      if (data.startManholePit.latitude && data.startManholePit.longitude) {
        coordinates.push([data.startManholePit.longitude, data.startManholePit.latitude]);
      }
      
      if (data.endManholePit.latitude && data.endManholePit.longitude) {
        coordinates.push([data.endManholePit.longitude, data.endManholePit.latitude]);
      }
      
      if (coordinates.length >= 2) {
        features.push({
          type: 'Feature',
          geometry: {
            type: 'LineString',
            coordinates: coordinates
          },
          properties: flattenObject(data, '', excludeKeys)
        });
      }
    }
    
    if (features.length === 0) {
      console.warn('No valid geometry found for SHP export');
      // Fallback to JSON
      const jsonContent = generateJsonContent(data, excludeKeys);
      const jsonBlob = new Blob([jsonContent], { type: 'application/json' });
      downloadBlob(jsonBlob, `${fileName}.json`);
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
    downloadBlob(blob, `${fileName}.geojson`);
    
    // Note: For true SHP files, you would need a server-side library or a more complex client-side solution
    // This GeoJSON export is widely supported by GIS software like QGIS, ArcGIS, etc.
    
  } catch (error) {
    console.error('SHP generation failed:', error);
    // Fallback to JSON
    const jsonContent = generateJsonContent(data, excludeKeys);
    const jsonBlob = new Blob([jsonContent], { type: 'application/json' });
    downloadBlob(jsonBlob, `${fileName}.json`);
  }
};

export const downloadAsPdf = async (
  data: any,
  fileName: string,
  excludeKeys: string[] = [],
  customGenerator?: (data: any, doc: any) => number
) => {
  try {
    const doc = new jsPDF();
    
    // Use custom generator if provided, otherwise use default
    if (customGenerator) {
      customGenerator(data, doc);
    } else {
      // Default PDF generation
      let y = 20;
      doc.setFontSize(12);
      doc.text('Data Export Report', 10, 10);
      
      doc.setFontSize(10);
      doc.text(`Generated: ${formatWhen(new Date())}`, 10, 20);
      y = 30;
      
      Object.entries(data).forEach(([key, value]) => {
        if (excludeKeys.includes(key)) return;
        
        const label = formatKey(key);
        
        if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
          // Handle nested objects
          doc.text(`${label}:`, 10, y);
          y += 7;
          
          if (Object.keys(value).length > 0) {
            Object.entries(value).forEach(([nestedKey, nestedValue]) => {
              if (y > 280) {
                doc.addPage();
                y = 20;
              }
              const nestedLabel = formatKey(nestedKey);
              const formattedValue = Array.isArray(nestedValue) 
                ? `${nestedValue.length} items`
                : typeof nestedValue === 'object' && nestedValue !== null
                ? '[Object]'
                : String(nestedValue);
              
              doc.text(`  ${nestedLabel}: ${formattedValue}`, 15, y);
              y += 7;
            });
          } else {
            doc.text(`  [Empty Object]`, 15, y);
            y += 7;
          }
        } else {
          const formattedValue = Array.isArray(value) 
            ? `${value.length} items`
            : String(value);
          
          doc.text(`${label}: ${formattedValue}`, 10, y);
          y += 7;
        }
        
        if (y > 280) {
          doc.addPage();
          y = 20;
        }
      });
    }
    
    doc.save(`${fileName}.pdf`);
  } catch (error) {
    console.error('PDF generation failed:', error);
    // Fallback to JSON
    const jsonContent = generateJsonContent(data, excludeKeys);
    const jsonBlob = new Blob([jsonContent], { type: 'application/json' });
    downloadBlob(jsonBlob, `${fileName}.json`);
  }
};

// Convenience function for manhole data
export const downloadManholeData = async (
  manholeData: any,
  format: DownloadFormat,
  fileName?: string
) => {
  const defaultName = `manhole-${manholeData.pit?.name || manholeData._id || 'export'}`;
  
  // Common exclude keys for manhole data
  const excludeKeys = ['__v', '__v'];
  
  return downloadData(
    manholeData,
    format,
    fileName || defaultName,
    {
      excludeKeys,
      customPdfGenerator: generateManholePdfContent,
      fileExtension: format === 'excel' ? 'xlsx' : format
    }
  );
};

// Convenience function for pit data
export const downloadPitData = async (
  pitData: any,
  format: DownloadFormat,
  fileName?: string
) => {
  const defaultName = `pit-${pitData.name || pitData._id || 'export'}`;
  
  return downloadData(
    pitData,
    format,
    fileName || defaultName,
    {
      excludeKeys: ['__v'],
      fileExtension: format === 'excel' ? 'xlsx' : format
    }
  );
};

// Utility to preview flattened data (useful for debugging)
export const previewFlattenedData = (data: any, excludeKeys: string[] = []): Record<string, string> => {
  return flattenObject(data, '', excludeKeys);
};

// Utility to generate a data summary for display
export const generateDataSummary = (data: any): Record<string, any> => {
  const summary: Record<string, any> = {};
  
  Object.keys(data).forEach(key => {
    const value = data[key];
    
    if (Array.isArray(value)) {
      summary[key] = `${value.length} items`;
    } else if (typeof value === 'object' && value !== null) {
      if (Object.keys(value).length > 0) {
        summary[key] = 'Nested Object';
      } else {
        summary[key] = 'Empty Object';
      }
    } else {
      summary[key] = value;
    }
  });
  
  return summary;
};

// Convenience function for OFC data
export const downloadOFCData = async (
  ofcData: any,
  format: DownloadFormat,
  fileName?: string
) => {
  const defaultName = `ofc-${ofcData.makeAndSize || ofcData._id || 'export'}`;
  
  return downloadData(
    ofcData,
    format,
    fileName || defaultName,
    {
      excludeKeys: ['__v'],
      fileExtension: format === 'excel' ? 'xlsx' : format
    }
  );
};


// Add this to your utils/downloadUtils.ts

// Convenience function for Trench data
export const downloadTrenchData = async (
  trenchData: any,
  format: DownloadFormat,
  fileName?: string
) => {
  const defaultName = `trench-${trenchData.name || trenchData._id || 'export'}`;
  
  return downloadData(
    trenchData,
    format,
    fileName || defaultName,
    {
      excludeKeys: ['__v'],
      fileExtension: format === 'excel' ? 'xlsx' : format
    }
  );
};