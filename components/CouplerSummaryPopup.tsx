import { useState } from 'react';
import { downloadData, type DownloadFormat } from '../utils/trenchDownloadUtils';
interface CouplerSummaryPopupProps {
  coupler: any;
  onMoreClick?: (coupler: any) => void;
}

const CouplerSummaryPopup = ({ coupler, onMoreClick }: CouplerSummaryPopupProps) => {
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
const [isDownloading, setIsDownloading] = useState(false);

const formatOptions: { format: DownloadFormat; label: string; icon: string }[] = [
  { format: "json", label: "JSON", icon: "{ }" },
  { format: "csv", label: "CSV", icon: "📊" },
  { format: "excel", label: "Excel", icon: "📈" },
  { format: "pdf", label: "PDF", icon: "📄" },
  { format: "shp", label: "SHP", icon: "🗺️" },
];
  const pit = coupler?.pit;
const generateCouplerPdfContent = (data: any, doc: any) => {
  const pit = data.pit;

  doc.setFontSize(16);
  doc.text("Coupler Inspection Report", 10, 10);

  doc.setFontSize(10);
  doc.text(`Coupler ID: ${data._id?.slice(-8) || "N/A"}`, 10, 20);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 10, 26);

  let y = 38;

  // Section 1: Coupler Info
  doc.setFontSize(12);
  doc.text("1. Coupler Details", 10, y);
  y += 10;

  doc.setFontSize(10);
  const couplerInfo = [
    { label: "Coupler Type", value: data.couplerType || "N/A" },
    { label: "Make & Size", value: data.makeAndSize || "N/A" },
    { label: "Depth", value: `${data.depth || 0} m` },
    { label: "Center Line Distance", value: `${data.centerLineDistance || 0} m` },
    { label: "Roadside", value: data.roadside || "N/A" },
    { label: "Nearest Landmark", value: data.nearestLandmark || "N/A" },
  ];

  couplerInfo.forEach((item) => {
    doc.text(`${item.label}: ${item.value}`, 10, y);
    y += 7;
  });

  y += 6;

  // Section 2: Pit Info
  doc.setFontSize(12);
  doc.text("2. Associated Pit", 10, y);
  y += 10;

  doc.setFontSize(10);
  const pitInfo = [
    { label: "Pit Name", value: pit?.name || "N/A" },
    { label: "Pit ID", value: pit?._id?.slice(-8) || "N/A" },
    { label: "Chainage", value: pit?.chainageNumber || "N/A" },
    { label: "Latitude", value: pit?.latitude?.toFixed(6) || "N/A" },
    { label: "Longitude", value: pit?.longitude?.toFixed(6) || "N/A" },
  ];

  pitInfo.forEach((item) => {
    doc.text(`${item.label}: ${item.value}`, 10, y);
    y += 7;
  });

  y += 6;

  // Section 3: Media
  doc.setFontSize(12);
  doc.text("3. Media Attachments", 10, y);
  y += 10;

  doc.setFontSize(10);
  doc.text(`Images: ${data.images?.length || 0}`, 10, y);
  y += 7;
  doc.text(`Videos: ${data.videos?.length || 0}`, 10, y);

  y += 10;

  // Section 4: Metadata
  doc.setFontSize(12);
  doc.text("4. Metadata", 10, y);
  y += 10;

  doc.setFontSize(10);
  doc.text(
    `Created By: ${
      typeof data.createdBy === "string"
        ? data.createdBy.slice(-8)
        : "N/A"
    }`,
    10,
    y
  );
  y += 7;

  doc.text(`Created At: ${new Date(data.createdAt).toLocaleString()}`, 10, y);
  y += 7;
  doc.text(`Updated At: ${new Date(data.updatedAt).toLocaleString()}`, 10, y);

  return y;
};
const handleDownload = async (format: DownloadFormat) => {
  try {
    setIsDownloading(true);

    const fileName = `coupler-${coupler._id?.slice(-6) || "export"}`;

    await downloadData(coupler, format, fileName, {
      excludeKeys: ["__v"],
      customPdfGenerator: generateCouplerPdfContent,
      fileExtension: format === "excel" ? "xlsx" : format,
    });
  } catch (err) {
    console.error("Download failed", err);
    alert("Download failed. Please try again.");
  } finally {
    setIsDownloading(false);
    setShowDownloadMenu(false);
  }
};

  return (
    <div className="min-w-[300px] max-w-sm bg-white rounded-xl overflow-hidden shadow-xl">
      {/* Header */}
      <div className="bg-gradient-to-r from-amber-600 to-orange-600 p-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-xl font-bold text-white">
              Coupler – {pit?.name || "N/A"}
            </h3>
            <p className="text-amber-100 text-sm opacity-90">
              ID: {coupler?._id?.slice(-6) || "N/A"}
            </p>
          </div>
          <div className="bg-white/20 rounded-full px-3 py-1">
            <span className="text-white font-semibold text-sm">COUPLER</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-4 space-y-4">
        {/* Coordinates */}
        <div className="space-y-1">
          <div className="flex items-center text-gray-600 text-sm">
            <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                clipRule="evenodd"
              />
            </svg>
            Coordinates
          </div>
          <p className="text-xs font-mono bg-gray-50 p-2 rounded">
            {pit?.latitude?.toFixed(6)}, {pit?.longitude?.toFixed(6)}
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-amber-50 p-2 rounded text-center">
            <p className="text-xs text-amber-700 font-semibold">Depth</p>
            <p className="text-sm font-bold text-gray-900">
              {coupler?.depth || 0}m
            </p>
          </div>

          <div className="bg-orange-50 p-2 rounded text-center">
            <p className="text-xs text-orange-700 font-semibold">Type</p>
            <p className="text-sm font-bold text-gray-900 truncate" title={coupler?.couplerType}>
              {coupler?.couplerType || "N/A"}
            </p>
          </div>

          <div className="bg-red-50 p-2 rounded text-center">
            <p className="text-xs text-red-700 font-semibold">Make/Size</p>
            <p className="text-sm font-bold text-gray-900">
              {coupler?.makeAndSize || "N/A"}
            </p>
          </div>
        </div>

        {/* Details */}
        <div className="space-y-2 text-sm text-gray-700">
          <div className="flex justify-between">
            <span className="font-medium">Center Line Distance</span>
            <span>{coupler?.centerLineDistance || 0}m</span>
          </div>
          <div className="flex justify-between">
            <span className="font-medium">Roadside</span>
            <span>{coupler?.roadside || "N/A"}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-medium">Nearest Landmark</span>
            <span className="text-right max-w-[160px] truncate" title={coupler?.nearestLandmark}>
              {coupler?.nearestLandmark || "N/A"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="font-medium">Pit Chainage</span>
            <span>{pit?.chainageNumber || "N/A"}</span>
          </div>
        </div>

        {/* Media Badges */}
        <div className="flex flex-wrap gap-2">
          {coupler?.couplerType && (
            <div className="px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
              Type: {coupler.couplerType}
            </div>
          )}

          {coupler?.makeAndSize && (
            <div className="px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
              Size: {coupler.makeAndSize}
            </div>
          )}

          {coupler?.images?.length > 0 && (
            <div className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
              Images: {coupler.images.length}
            </div>
          )}

          {coupler?.videos?.length > 0 && (
            <div className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              Videos: {coupler.videos.length}
            </div>
          )}
        </div>

        {/* More Button */}
        {/* {onMoreClick && (
          <button
            onClick={() => onMoreClick(coupler)}
            className="w-full mt-2 bg-gradient-to-r from-amber-600 to-orange-600 text-white py-2.5 rounded-lg font-semibold hover:from-amber-700 hover:to-orange-700 transition-all flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            View Details & Edit
          </button>
        )} */}
         <div className="flex gap-2">
          <button
            onClick={() => setShowDownloadMenu(true)}
            className="flex-1 bg-gradient-to-r from-gray-600 to-gray-700 text-white py-3 rounded-lg font-semibold hover:from-gray-700 hover:to-gray-800 transition-all flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Download
          </button>

          {onMoreClick && (
            <button
              onClick={() => onMoreClick(coupler)}
              className="flex-1 bg-gradient-to-r from-orange-600 to-amber-600 text-white py-3 rounded-lg font-semibold hover:from-orange-700 hover:to-amber-700 transition-all flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              Details
            </button>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="bg-gray-50 px-4 py-2 border-t border-gray-200">
        <div className="flex items-center justify-between text-xs text-gray-600">
          <span>Updated</span>
          <span>
            {new Date(coupler?.updatedAt || Date.now()).toLocaleDateString()}
          </span>
        </div>
      </div>
      {showDownloadMenu && (
  <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-50">
    <div className="bg-white rounded-xl shadow-xl w-64 p-4 space-y-3">
      <h4 className="text-sm font-semibold text-gray-700">
        Download as
      </h4>

      {formatOptions.map((opt) => (
        <button
          key={opt.format}
          disabled={isDownloading}
          onClick={() => handleDownload(opt.format)}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 text-sm font-medium disabled:opacity-50"
        >
          <span>{opt.icon}</span>
          <span>{opt.label}</span>
        </button>
      ))}

      <button
        onClick={() => setShowDownloadMenu(false)}
        className="w-full text-xs text-gray-500 hover:text-gray-700 mt-2"
      >
        Cancel
      </button>
    </div>
  </div>
)}

    </div>
  );
};

export default CouplerSummaryPopup;