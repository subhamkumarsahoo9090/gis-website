import { useState } from 'react';
import { downloadData, downloadManholeData, type DownloadFormat } from '../utils/downloadUtils';
import { formatWhen } from '@/utils/formatDate';

interface ManholeSummaryPopupProps {
  manhole: any;
  onMoreClick?: (manhole: any) => void;
}

const ManholeSummaryPopup = ({ manhole, onMoreClick }: ManholeSummaryPopupProps) => {
  const pit = manhole?.pit;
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

  // In your component's handleDownload function
const handleDownload = async (format: DownloadFormat) => {
  setIsDownloading(true);
  try {
    await downloadManholeData(manhole, format);
  } catch (error) {
    console.error('Download failed:', error);
    alert('Download failed. Please try again.');
  } finally {
    setIsDownloading(false);
    setShowDownloadMenu(false);
  }
};
  return (
    <div className="min-w-[300px] max-w-sm bg-white rounded-xl overflow-hidden shadow-xl">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-xl font-bold text-white">
              Manhole – {pit?.name || "N/A"}
            </h3>
            <p className="text-emerald-100 text-sm opacity-90">
              ID: {manhole?._id?.slice(-6) || "N/A"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-white/20 rounded-full px-3 py-1">
              <span className="text-white font-semibold text-sm">MANHOLE</span>
            </div>
            
            {/* Download Button with Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowDownloadMenu(!showDownloadMenu)}
                disabled={isDownloading}
                className="bg-white/20 hover:bg-white/30 rounded-full p-2 transition-colors disabled:opacity-50"
                title="Download manhole data"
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
          <div className="bg-emerald-50 p-2 rounded text-center">
            <p className="text-xs text-emerald-700 font-semibold">Depth</p>
            <p className="text-sm font-bold text-gray-900">
              {manhole?.depth || 0}m
            </p>
          </div>

          <div className="bg-blue-50 p-2 rounded text-center">
            <p className="text-xs text-blue-700 font-semibold">Roadside</p>
            <p className="text-sm font-bold text-gray-900">
              {manhole?.roadside || "N/A"}
            </p>
          </div>

          <div className="bg-purple-50 p-2 rounded text-center">
            <p className="text-xs text-purple-700 font-semibold">Center Dist.</p>
            <p className="text-sm font-bold text-gray-900">
              {manhole?.centreLineDistance || 0}m
            </p>
          </div>
        </div>

        {/* Details */}
        <div className="space-y-2 text-sm text-gray-700">
          <div className="flex justify-between">
            <span className="font-medium">Type of Pit</span>
            <span>{manhole?.typeOfPit || "N/A"}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-medium">Size of Pit</span>
            <span>{manhole?.sizeOfPit || "N/A"}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-medium">Nearest Landmark</span>
            <span className="text-right max-w-[160px] truncate">
              {manhole?.nearestLandmark || "N/A"}
            </span>
          </div>
        </div>

        {/* Media Badges */}
        <div className="flex flex-wrap gap-2">
          <div className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
            Manhole: Yes
          </div>

          {manhole?.images?.length > 0 && (
            <div className="px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
              Images: {manhole.images.length}
            </div>
          )}

          {manhole?.videos?.length > 0 && (
            <div className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
              Videos: {manhole.videos.length}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 mt-2">
          <button
            onClick={() => setShowDownloadMenu(true)}
            className="flex-1 bg-gradient-to-r from-gray-600 to-gray-700 text-white py-2.5 rounded-lg font-semibold hover:from-gray-700 hover:to-gray-800 transition-all flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Download
          </button>
          
          {onMoreClick && (
            <button
              onClick={() => onMoreClick(manhole)}
              className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-600 text-white py-2.5 rounded-lg font-semibold hover:from-emerald-700 hover:to-teal-700 transition-all flex items-center justify-center gap-2"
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
            {formatWhen(manhole?.updatedAt || Date.now())}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ManholeSummaryPopup;