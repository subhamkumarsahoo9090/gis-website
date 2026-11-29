import { useState } from 'react';
import { downloadData, type DownloadFormat } from '../utils/trenchDownloadUtils';
import { blockCodeText } from "@/lib/refId";
import { formatWhen } from "@/utils/formatDate";

interface TrenchLineSummaryPopupProps {
  trench: any;
  onMoreClick?: (trench: any) => void;
}

const TrenchLineSummaryPopup = ({ trench, onMoreClick }: TrenchLineSummaryPopupProps) => {
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // Format options
  const formatOptions: Array<{ format: DownloadFormat; label: string; icon: string }> = [
    { format: 'json', label: 'JSON', icon: '{ }' },
    { format: 'csv', label: 'CSV', icon: '📊' },
    { format: 'excel', label: 'Excel', icon: '📈' },
    { format: 'pdf', label: 'PDF', icon: '📄' },
    { format: 'shp', label: 'SHP', icon: '🗺️' },
  ];

  // Custom PDF generator for Trench data
  const generateTrenchPdfContent = (data: any, doc: any) => {
    doc.setFontSize(16);
    doc.text('Trench Line Inspection Report', 10, 10);

    doc.setFontSize(10);
    doc.text(`Report ID: ${data._id?.slice(-8) || 'N/A'}`, 10, 20);
    doc.text(`Generated: ${formatWhen(new Date())}`, 10, 27);

    let y = 40;

    // Basic Information Section
    doc.setFontSize(12);
    doc.text('1. Trench Information', 10, y);
    y += 10;

    doc.setFontSize(10);
    const trenchInfo = [
      { label: 'Trench Name', value: data.name || 'N/A' },
      { label: 'Trench Type', value: data.trenchType || 'N/A' },
      { label: 'Status', value: data.status || 'N/A' },
    ];

    trenchInfo.forEach(info => {
      doc.text(`${info.label}: ${info.value}`, 10, y);
      y += 7;
    });

    y += 5;

    // Dimensions Section
    doc.setFontSize(12);
    doc.text('2. Dimensions', 10, y);
    y += 10;

    doc.setFontSize(10);
    const dimensions = [
      { label: 'Length', value: `${data.trenchLength || 0} meters` },
      { label: 'Width', value: `${data.trenchWidth || 0} cm` },
      { label: 'Height', value: `${data.trenchHeight || 0} cm` },
      { label: 'Depth', value: `${data.depth || 0} meters` },
    ];

    dimensions.forEach(info => {
      doc.text(`${info.label}: ${info.value}`, 10, y);
      y += 7;
    });

    y += 10;

    // Technical Details Section
    doc.setFontSize(12);
    doc.text('3. Technical Details', 10, y);
    y += 10;

    doc.setFontSize(10);
    const techDetails = [
      { label: 'Number of Ducts', value: data.numberOfDucts || 0 },
      { label: 'Strata Type', value: data.strataType || 'N/A' },
      { label: 'Road Type', value: data.roadType || 'N/A' },
      { label: 'Alignment Type', value: data.alignmentType || 'N/A' },
      { label: 'Chainage Start', value: data.startChainage || 'N/A' },
      { label: 'Chainage End', value: data.endChainage || 'N/A' },
    ];

    techDetails.forEach(info => {
      if (info.value !== 'N/A' && info.value !== 0) {
        doc.text(`${info.label}: ${info.value}`, 10, y);
        y += 7;
      }
    });

    y += 10;

    // Connection Points Section
    doc.setFontSize(12);
    doc.text('4. Connection Points', 10, y);
    y += 10;

    doc.setFontSize(10);

    // Start Point
    if (data.startPit) {
      doc.text('Start Point:', 10, y);
      y += 7;
      const startInfo = [
        { label: 'Pit Name', value: data.startPit.name || 'N/A' },
        { label: 'Pit ID', value: data.startPit._id?.slice(-8) || 'N/A' },
        { label: 'Latitude', value: data.startPit.latitude?.toFixed(6) || 'N/A' },
        { label: 'Longitude', value: data.startPit.longitude?.toFixed(6) || 'N/A' },
        { label: 'Chainage', value: data.startPit.chainageNumber || 'N/A' },
      ];

      startInfo.forEach(info => {
        doc.text(`  ${info.label}: ${info.value}`, 15, y);
        y += 7;
      });
      y += 3;
    }

    // End Point
    if (data.endPit) {
      doc.text('End Point:', 10, y);
      y += 7;
      const endInfo = [
        { label: 'Pit Name', value: data.endPit.name || 'N/A' },
        { label: 'Pit ID', value: data.endPit._id?.slice(-8) || 'N/A' },
        { label: 'Latitude', value: data.endPit.latitude?.toFixed(6) || 'N/A' },
        { label: 'Longitude', value: data.endPit.longitude?.toFixed(6) || 'N/A' },
        { label: 'Chainage', value: data.endPit.chainageNumber || 'N/A' },
      ];

      endInfo.forEach(info => {
        doc.text(`  ${info.label}: ${info.value}`, 15, y);
        y += 7;
      });
    }

    y += 10;

    // Additional Information Section
    doc.setFontSize(12);
    doc.text('5. Additional Information', 10, y);
    y += 10;

    doc.setFontSize(10);
    const additionalInfo = [
      { label: 'Roadside', value: data.roadside || 'N/A' },
      { label: 'Chainage Number', value: data.chainageNumber || 'N/A' },
      { label: 'Distance', value: `${data.distance || 0} meters` },
    ];

    additionalInfo.forEach(info => {
      if (info.value !== 'N/A') {
        doc.text(`${info.label}: ${info.value}`, 10, y);
        y += 7;
      }
    });

    // Media Info
    if (data.images?.length > 0 || data.videos?.length > 0) {
      y += 5;
      doc.setFontSize(12);
      doc.text('6. Media Attachments', 10, y);
      y += 10;

      doc.setFontSize(10);
      if (data.images?.length > 0) {
        doc.text(`Images: ${data.images.length}`, 10, y);
        y += 7;
      }
      if (data.videos?.length > 0) {
        doc.text(`Videos: ${data.videos.length}`, 10, y);
        y += 7;
      }
    }

    y += 10;

    // Metadata Section
    doc.setFontSize(12);
    doc.text('7. Metadata', 10, y);
    y += 10;

    doc.setFontSize(10);
    const metadata = [
      {
        label: 'Created By',
        value:
          typeof data.createdBy === 'string'
            ? data.createdBy.slice(-8)
            : data.createdBy?._id
              ? data.createdBy._id.slice(-8)
              : 'N/A',
      },
      { label: 'Block Code', value: blockCodeText(data.blockcode) || 'N/A' },
      { label: 'Created At', value: formatWhen(data.createdAt) },
      { label: 'Last Updated', value: formatWhen(data.updatedAt) },
    ];

    metadata.forEach(info => {
      doc.text(`${info.label}: ${info.value}`, 10, y);
      y += 7;
    });

    return y;
  };

  const handleDownload = async (format: DownloadFormat) => {
    setIsDownloading(true);
    try {
      const fileName = `trench-${trench.name || trench._id || 'export'}`;
      await downloadData(
        trench,
        format,
        fileName,
        {
          excludeKeys: ['__v'],
          customPdfGenerator: generateTrenchPdfContent,
          fileExtension: format === 'excel' ? 'xlsx' : format
        }
      );
    } catch (error) {
      console.error('Download failed:', error);
      alert('Download failed. Please try again.');
    } finally {
      setIsDownloading(false);
      setShowDownloadMenu(false);
    }
  };

  return (
    <div className="min-w-[320px] max-w-md bg-white rounded-xl overflow-hidden shadow-xl">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-600 to-amber-600 p-4">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-xl font-bold text-white">
              {trench.name || "Trench"}
            </h3>
            <p className="text-orange-100 text-sm opacity-90 mt-1">
              ID: {trench._id?.slice(-6) || "N/A"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-white/20 rounded-full px-3 py-1">
              <span className="text-white font-semibold text-sm">TRENCH</span>
            </div>

            {/* Download Button */}
            <div className="relative">
              <button
                onClick={() => setShowDownloadMenu(!showDownloadMenu)}
                disabled={isDownloading}
                className="bg-white/20 hover:bg-white/30 rounded-full p-2 transition-colors disabled:opacity-50"
                title="Download trench data"
              >
                {isDownloading ? (
                  <svg className="w-4 h-4 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                )}
              </button>

              {/* Download Menu */}
              {showDownloadMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowDownloadMenu(false)}
                  />
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg z-20 border border-gray-200">
                    <div className="p-2">
                      <p className="text-xs font-semibold text-gray-500 px-3 py-1">Download as:</p>
                      {formatOptions.map((option) => (
                        <button
                          key={option.format}
                          onClick={() => handleDownload(option.format)}
                          className="w-full flex items-center gap-3 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded transition-colors"
                        >
                          <span className="text-lg">{option.icon}</span>
                          <span>{option.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="px-4 py-2 space-y-4">
        {/* Dimensions */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-gray-50 p-2 rounded text-center">
            <p className="text-xs text-gray-600 font-semibold">Height</p>
            <p className="text-sm font-bold text-gray-900">{trench.trenchHeight || 0}cm</p>
          </div>
          <div className="bg-gray-50 p-2 rounded text-center">
            <p className="text-xs text-gray-600 font-semibold">Width</p>
            <p className="text-sm font-bold text-gray-900">{trench.trenchWidth || 0}cm</p>
          </div>
          <div className="bg-gray-50 p-2 rounded text-center">
            <p className="text-xs text-gray-600 font-semibold">Length</p>
            <p className="text-sm font-bold text-gray-900">{trench.trenchLength || 0}m</p>
          </div>
        </div>

        {/* Start and End Points */}
        <div className="space-y-3">
          <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-100">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
              <span className="text-sm font-semibold text-emerald-800">Start Point</span>
            </div>
            <p className="text-sm text-gray-700">Pit: {trench.startPit?.name || 'N/A'}</p>
            <div className="text-xs text-gray-600 mt-1">
              Lat: {trench.startPit?.latitude?.toFixed(6) || 'N/A'}, Lng: {trench.startPit?.longitude?.toFixed(6) || 'N/A'}
            </div>
          </div>

          <div className="bg-red-50 p-3 rounded-lg border border-red-100">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-3 h-3 rounded-full bg-red-500"></div>
              <span className="text-sm font-semibold text-red-800">End Point</span>
            </div>
            <p className="text-sm text-gray-700">Pit: {trench.endPit?.name || 'N/A'}</p>
            <div className="text-xs text-gray-600 mt-1">
              Lat: {trench.endPit?.latitude?.toFixed(6) || 'N/A'}, Lng: {trench.endPit?.longitude?.toFixed(6) || 'N/A'}
            </div>
          </div>
        </div>

        {/* Additional Info */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <span className="font-medium text-gray-500">Ducts:</span>
            <span className="ml-1 font-semibold text-gray-900">{trench.numberOfDucts || 0}</span>
          </div>
          <div>
            <span className="font-medium text-gray-500">Strata:</span>
            <span className="ml-1 font-semibold text-gray-900">{trench.strataType || 'N/A'}</span>
          </div>
        </div>

        {/* Media Badges */}
        <div className="flex flex-wrap gap-2">
          {trench.images?.length > 0 && (
            <div className="px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
              Images: {trench.images.length}
            </div>
          )}
          {trench.videos?.length > 0 && (
            <div className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
              Videos: {trench.videos.length}
            </div>
          )}
          {trench.trenchType && (
            <div className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              Type: {trench.trenchType}
            </div>
          )}
          {trench.status && (
            <div className={`px-2 py-1 rounded-full text-xs font-medium ${trench.status === 'completed' ? 'bg-green-100 text-green-800' :
                trench.status === 'in-progress' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-gray-100 text-gray-800'
              }`}>
              Status: {trench.status}
            </div>
          )}
        </div>

        {/* Action Buttons */}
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
              onClick={() => onMoreClick(trench)}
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
          <span>Created</span>
          <span>
            {formatWhen(trench?.createdAt || Date.now())}
          </span>
        </div>
      </div>
    </div>
  );
};

export default TrenchLineSummaryPopup;