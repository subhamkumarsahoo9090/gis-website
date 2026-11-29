import { useState } from 'react';
import { OFC } from "@/types/ofc";
import { downloadData, type DownloadFormat } from '../utils/downloadUtils';
import { blockCodeText } from "@/lib/refId";
import { formatWhen } from "@/utils/formatDate";

interface OFCSummaryPopupProps {
  ofc: OFC;
  onMoreClick?: any;
  pointStatus: "start" | "end";
}

const OFCSummaryPopup = ({ ofc, onMoreClick, pointStatus }: OFCSummaryPopupProps) => {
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

  // Custom PDF generator for OFC data
  const generateOFCPdfContent = (data: any, doc: any) => {
    doc.setFontSize(16);
    doc.text('OFC Cable Inspection Report', 10, 10);
    
    doc.setFontSize(10);
    doc.text(`Report ID: ${data._id?.slice(-8) || 'N/A'}`, 10, 20);
    doc.text(`Generated: ${formatWhen(new Date())}`, 10, 27);
    
    let y = 40;
    
    // Cable Information Section
    doc.setFontSize(12);
    doc.text('1. Cable Information', 10, y);
    y += 10;
    
    doc.setFontSize(10);
    const cableInfo = [
      { label: 'Make & Size', value: data.makeAndSize || 'N/A' },
      { label: 'Type of OFC', value: data.typeOfOFC || 'N/A' },
      { label: 'Drum ID', value: data.drumId || 'N/A' },
      { label: 'Length Used', value: `${data.lengthOfOfcUsed || 0} meters` },
      { label: 'Start Reading', value: data.startReading || '0' },
      { label: 'End Reading', value: data.endReading || '0' },
      { label: 'Remaining Length', value: `${data.lengthRemaining || 0} meters` },
      { label: 'Status', value: data.status || 'N/A' },
    ];
    
    cableInfo.forEach(info => {
      doc.text(`${info.label}: ${info.value}`, 10, y);
      y += 7;
    });
    
    y += 10;
    
    // Connection Points Section
    doc.setFontSize(12);
    doc.text('2. Connection Points', 10, y);
    y += 10;
    
    doc.setFontSize(10);
    
    // Start Point
    if (data.startManholePit) {
      doc.text('Start Point:', 10, y);
      y += 7;
      const startInfo = [
        { label: 'Pit Name', value: data.startManholePit.name || 'N/A' },
        { label: 'Pit ID', value: data.startManholePit._id?.slice(-8) || 'N/A' },
        { label: 'Latitude', value: data.startManholePit.latitude?.toFixed(6) || 'N/A' },
        { label: 'Longitude', value: data.startManholePit.longitude?.toFixed(6) || 'N/A' },
      ];
      
      startInfo.forEach(info => {
        doc.text(`  ${info.label}: ${info.value}`, 15, y);
        y += 7;
      });
      y += 3;
    }
    
    // End Point
    if (data.endManholePit) {
      doc.text('End Point:', 10, y);
      y += 7;
      const endInfo = [
        { label: 'Pit Name', value: data.endManholePit.name || 'N/A' },
        { label: 'Pit ID', value: data.endManholePit._id?.slice(-8) || 'N/A' },
        { label: 'Latitude', value: data.endManholePit.latitude?.toFixed(6) || 'N/A' },
        { label: 'Longitude', value: data.endManholePit.longitude?.toFixed(6) || 'N/A' },
      ];
      
      endInfo.forEach(info => {
        doc.text(`  ${info.label}: ${info.value}`, 15, y);
        y += 7;
      });
    }
    
    y += 10;
    
    // Installation Details Section
    doc.setFontSize(12);
    doc.text('3. Installation Details', 10, y);
    y += 10;
    
    doc.setFontSize(10);
    const installInfo = [
      { label: 'Depth of Installation', value: `${data.depthOfInstallation || 0} meters` },
      { label: 'Tube Size', value: data.tubeSize || 'N/A' },
      { label: 'Color of Tube', value: data.colorOfTube || 'N/A' },
      { label: 'Type of Tube', value: data.typeOfTube || 'N/A' },
    ];
    
    installInfo.forEach(info => {
      if (info.value !== 'N/A') {
        doc.text(`${info.label}: ${info.value}`, 10, y);
        y += 7;
      }
    });
    
    y += 10;
    
    // Metadata Section
    doc.setFontSize(12);
    doc.text('4. Metadata', 10, y);
    y += 10;
    
    doc.setFontSize(10);
    const metadata = [
      { label: 'Created By', value: data.createdBy?.slice(-8) || 'N/A' },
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
      const fileName = `ofc-${ofc.makeAndSize || ofc._id || 'export'}`;
      await downloadData(
        ofc,
        format,
        fileName,
        {
          excludeKeys: ['__v'],
          customPdfGenerator: generateOFCPdfContent,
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
    <div className="min-w-[280px] max-w-sm bg-white rounded-xl overflow-hidden shadow-xl">
      {/* Compact Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-3">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-lg font-bold text-white">
              {ofc.makeAndSize || "OFC Cable"}
            </h3>
            <p className="text-blue-100 text-xs opacity-90 mt-0.5">
              ID: {ofc._id?.slice(-6) || "N/A"}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <div className="bg-white/20 rounded-full px-2.5 py-0.5">
              <span className="text-white font-semibold text-xs">OFC</span>
            </div>
            
            {/* Download Button */}
            <div className="relative">
              <button
                onClick={() => setShowDownloadMenu(!showDownloadMenu)}
                disabled={isDownloading}
                className="bg-white/20 hover:bg-white/30 rounded-full p-1 transition-colors disabled:opacity-50"
                title="Download OFC data"
              >
                {isDownloading ? (
                  <svg className="w-3 h-3 text-white animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                ) : (
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                  <div className="absolute right-0 mt-2 w-40 bg-white rounded-lg shadow-lg z-20 border border-gray-200">
                    <div className="p-1.5">
                      <p className="text-[10px] font-semibold text-gray-500 px-2 py-1">Download as:</p>
                      {formatOptions.map((option) => (
                        <button
                          key={option.format}
                          onClick={() => handleDownload(option.format)}
                          className="w-full flex items-center gap-2 px-2 py-1.5 text-xs text-gray-700 hover:bg-gray-100 rounded transition-colors"
                        >
                          <span className="text-sm">{option.icon}</span>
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

      {/* Main Content - Compact */}
      <div className="p-3 space-y-3">
        {/* Quick Stats - Smaller */}
        <div className="grid grid-cols-3 gap-1.5">
          <div className="bg-blue-50 p-1.5 rounded text-center">
            <p className="text-[10px] text-blue-700 font-semibold">Length</p>
            <p className="text-xs font-bold text-gray-900">
              {ofc.lengthOfOfcUsed || 0}m
            </p>
          </div>

          <div className="bg-purple-50 p-1.5 rounded text-center">
            <p className="text-[10px] text-purple-700 font-semibold">Start</p>
            <p className="text-xs font-bold text-gray-900">
              {ofc.startReading || 0}
            </p>
          </div>

          <div className="bg-rose-50 p-1.5 rounded text-center">
            <p className="text-[10px] text-rose-700 font-semibold">End</p>
            <p className="text-xs font-bold text-gray-900">
              {ofc.endReading || 0}
            </p>
          </div>
        </div>

        {/* Compact OFC Details */}
        <div className="grid grid-cols-2 gap-2 text-xs text-gray-700">
          <div className="space-y-0.5">
            <span className="font-medium text-gray-500">Type</span>
            <p className="font-medium truncate">{ofc.typeOfOFC || "N/A"}</p>
          </div>
          <div className="space-y-0.5">
            <span className="font-medium text-gray-500">Drum ID</span>
            <p className="font-medium truncate">{ofc.drumId || "N/A"}</p>
          </div>
        </div>

        {/* Compact Start/End Points */}
        <div className="space-y-2">
          <div className="bg-emerald-50 p-2 rounded-lg border border-emerald-100">
            <div className="flex items-center gap-1.5 mb-1">
              <div className="w-4 h-4 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                <svg className="w-2.5 h-2.5 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 2a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V3a1 1 0 011-1z"/>
                </svg>
              </div>
              <span className="text-xs font-semibold text-emerald-800 truncate">From: {ofc.startManholePit?.name || "N/A"}</span>
            </div>
          </div>

          <div className="bg-rose-50 p-2 rounded-lg border border-rose-100">
            <div className="flex items-center gap-1.5 mb-1">
              <div className="w-4 h-4 rounded-full bg-rose-100 flex items-center justify-center flex-shrink-0">
                <svg className="w-2.5 h-2.5 text-rose-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd"/>
                </svg>
              </div>
              <span className="text-xs font-semibold text-rose-800 truncate">To: {ofc.endManholePit?.name || "N/A"}</span>
            </div>
          </div>
        </div>

        {/* Compact Badges */}
        <div className="flex flex-wrap gap-1.5">
          <div className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-100 text-blue-800 truncate max-w-[100px]">
            {ofc.typeOfOFC || "Standard"}
          </div>

          {ofc.drumId && (
            <div className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-100 text-purple-800 truncate max-w-[100px]">
              Drum: {ofc.drumId}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 mt-1">
          <button
            onClick={() => setShowDownloadMenu(true)}
            className="flex-1 bg-gradient-to-r from-gray-600 to-gray-700 text-white py-2 rounded-lg font-semibold hover:from-gray-700 hover:to-gray-800 transition-all flex items-center justify-center gap-1.5 text-xs"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Download
          </button>
          
          {onMoreClick && (
            <button
              onClick={() => onMoreClick(ofc, pointStatus)}
              className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-2 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all flex items-center justify-center gap-1.5 text-xs"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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

      {/* Compact Footer */}
      <div className="bg-gray-50 px-3 py-1.5 border-t border-gray-200">
        <div className="flex items-center justify-between text-[10px] text-gray-600">
          <span>Updated</span>
          <span>
            {formatWhen(ofc?.updatedAt || Date.now())}
          </span>
        </div>
      </div>
    </div>
  );
};

export default OFCSummaryPopup;