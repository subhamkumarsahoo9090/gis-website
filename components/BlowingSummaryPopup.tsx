import { useState } from 'react';
import { downloadData as downloadUtil } from '@/utils/downloadUtils';
import { formatWhen } from '@/utils/formatDate';

interface BlowingSummaryPopupProps {
  blowingManhole: any;
  onMoreClick: (blowingManhole: any) => void;
}

type DownloadFormat = 'json' | 'csv' | 'pdf' | 'excel' | 'shp';

export function BlowingSummaryPopup({ blowingManhole, onMoreClick }: BlowingSummaryPopupProps) {
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // Download utility functions
  const downloadData = async (format: DownloadFormat) => {
    setIsDownloading(true);
    try {
      const fileName = `blowing-manhole-${blowingManhole.name || blowingManhole._id}-${new Date().toISOString().split('T')[0]}`;
      
      switch (format) {
        case 'json':
          downloadAsJson(blowingManhole);
          break;
        case 'csv':
          downloadAsCsv(blowingManhole);
          break;
        case 'pdf':
          await downloadAsPdf(blowingManhole);
          break;
        case 'excel':
          downloadAsExcel(blowingManhole);
          break;
        case 'shp':
          await downloadUtil(blowingManhole, 'shp', fileName);
          break;
      }
    } catch (error) {
      console.error('Download failed:', error);
      alert('Download failed. Please try again.');
    } finally {
      setIsDownloading(false);
      setShowDownloadMenu(false);
    }
  };

  const downloadAsJson = (data: any) => {
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `blowing-manhole-${blowingManhole.name || blowingManhole._id}-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const downloadAsCsv = (data: any) => {
    // Flatten nested objects and arrays
    const flattenObject = (obj: any, prefix = ''): Record<string, string> => {
      return Object.keys(obj).reduce((acc, key) => {
        const pre = prefix.length ? `${prefix}.` : '';
        if (typeof obj[key] === 'object' && obj[key] !== null && !Array.isArray(obj[key])) {
          Object.assign(acc, flattenObject(obj[key], pre + key));
        } else if (Array.isArray(obj[key])) {
          acc[pre + key] = obj[key].length.toString();
          if (key === 'images' || key === 'videos') {
            acc[pre + key + '_urls'] = obj[key].join('; ');
          }
        } else {
          acc[pre + key] = String(obj[key]);
        }
        return acc;
      }, {} as Record<string, string>);
    };

    const flatData = flattenObject(data);
    
    // Create CSV content
    const headers = Object.keys(flatData).join(',');
    const values = Object.values(flatData)
      .map(value => `"${value.replace(/"/g, '""')}"`)
      .join(',');
    const csvContent = `${headers}\n${values}`;
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `blowing-manhole-${blowingManhole.name || blowingManhole._id}-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const downloadAsExcel = (data: any) => {
    // Convert to CSV first (simple implementation)
    // For full Excel support, you might want to use a library like xlsx
    downloadAsCsv(data); // Using CSV as a simple alternative
  };

  const downloadAsPdf = async (data: any) => {
    // For PDF generation, you can use a library like jspdf or html2pdf
    // Here's a simple implementation using jsPDF
    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF();
      
      // Add title
      doc.setFontSize(16);
      doc.text(`BLOWING MANHOLE Report: ${data.name}`, 10, 10);
      
      // Add subtitle
      doc.setFontSize(12);
      doc.text(`ID: ${data._id}`, 10, 20);
      doc.text(`Generated: ${formatWhen(new Date())}`, 10, 27);
      
      // Add data
      let y = 40;
      doc.setFontSize(10);
      
      const formatKey = (key: string) => 
        key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
      
      Object.entries(data).forEach(([key, value]) => {
        if (key === '__v' || key === '_id') return;
        
        if (Array.isArray(value)) {
          doc.text(`${formatKey(key)}: ${value.length} items`, 10, y);
          y += 7;
          if (value.length > 0 && (key === 'images' || key === 'videos')) {
            value.forEach((item, index) => {
              if (y > 280) {
                doc.addPage();
                y = 20;
              }
              doc.text(`  ${index + 1}. ${item}`, 15, y);
              y += 7;
            });
          }
        } else if (typeof value === 'object' && value !== null) {
          // Skip nested objects for simplicity
          doc.text(`${formatKey(key)}: [Object]`, 10, y);
          y += 7;
        } else {
          doc.text(`${formatKey(key)}: ${value}`, 10, y);
          y += 7;
        }
        
        if (y > 280) {
          doc.addPage();
          y = 20;
        }
      });
      
      doc.save(`blowing-manhole-${data.name || data._id}-${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error('PDF generation failed:', error);
      // Fallback to JSON download
      downloadAsJson(data);
    }
  };

  // Format options
  const formatOptions: Array<{ format: DownloadFormat; label: string; icon: string }> = [
    { format: 'json', label: 'JSON', icon: '{ }' },
    { format: 'csv', label: 'CSV', icon: '📊' },
    { format: 'excel', label: 'Excel', icon: '📈' },
    { format: 'pdf', label: 'PDF', icon: '📄' },
    { format: 'shp', label: 'SHP', icon: '🗺️' },
  ];

  return (
    <div className="min-w-[280px] max-w-sm bg-white rounded-xl overflow-hidden shadow-xl">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-600 to-red-600 p-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-xl font-bold text-white">{blowingManhole.name}</h3>
            <p className="text-orange-100 text-sm opacity-90">
              ID: {blowingManhole._id?.slice(-6) || 'N/A'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-white/20 rounded-full px-3 py-1">
              <span className="text-white font-semibold text-sm">BLOWING</span>
            </div>
            
            {/* Download Button with Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowDownloadMenu(!showDownloadMenu)}
                disabled={isDownloading}
                className="bg-white/20 hover:bg-white/30 rounded-full p-2 transition-colors disabled:opacity-50"
                title="Download data"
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
                          onClick={() => downloadData(option.format)}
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

      {/* Content */}
      <div className="p-4 space-y-4">
        {/* Location */}
        <div className="space-y-1">
          <div className="flex items-center text-gray-600 text-sm">
            <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
            </svg>
            Coordinates
          </div>
          <p className="text-xs font-mono bg-gray-50 p-2 rounded">
            {blowingManhole.latitude?.toFixed(6)}, {blowingManhole.longitude?.toFixed(6)}
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-orange-50 p-2 rounded text-center">
            <p className="text-xs text-orange-700 font-semibold">Depth</p>
            <p className="text-sm font-bold text-gray-900">{blowingManhole.depth || 0}m</p>
          </div>
          <div className="bg-blue-50 p-2 rounded text-center">
            <p className="text-xs text-blue-700 font-semibold">Offset</p>
            <p className="text-sm font-bold text-gray-900">{blowingManhole.roadoffset || 0}m</p>
          </div>
          <div className="bg-green-50 p-2 rounded text-center">
            <p className="text-xs text-green-700 font-semibold">Chainage</p>
            <p className="text-sm font-bold text-gray-900">{blowingManhole.chainageNumber || 'N/A'}</p>
          </div>
        </div>

        {/* Blowing Manhole Specific Stats */}
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-red-50 p-2 rounded text-center">
            <p className="text-xs text-red-700 font-semibold">Centre Line</p>
            <p className="text-sm font-bold text-gray-900">{blowingManhole.centreLineDistance || 0}m</p>
          </div>
          <div className="bg-purple-50 p-2 rounded text-center">
            <p className="text-xs text-purple-700 font-semibold">Size</p>
            <p className="text-sm font-bold text-gray-900">{blowingManhole.sizeOfManhole || 'N/A'}</p>
          </div>
        </div>

        {/* Features */}
        <div className="flex flex-wrap gap-2">
          <div className="px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
            Type: {blowingManhole.typeOfManhole || 'N/A'}
          </div>
          <div className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            Roadside: {blowingManhole.roadside || 'N/A'}
          </div>
          {blowingManhole.landmarks?.length > 0 && (
            <div className="px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
              Landmarks: {blowingManhole.landmarks.length}
            </div>
          )}
          {blowingManhole.images?.length > 0 && (
            <div className="px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
              Images: {blowingManhole.images.length}
            </div>
          )}
          {blowingManhole.videos?.length > 0 && (
            <div className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
              Videos: {blowingManhole.videos.length}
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
          
          <button
            onClick={() => onMoreClick(blowingManhole)}
            className="flex-1 bg-gradient-to-r from-orange-600 to-red-600 text-white py-2.5 rounded-lg font-semibold hover:from-orange-700 hover:to-red-700 transition-all flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Details
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="bg-gray-50 px-4 py-2 border-t border-gray-200">
        <div className="flex items-center justify-between text-xs text-gray-600">
          <div className="flex items-center">
            <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
            </svg>
            <span>Updated</span>
          </div>
          <span>{formatWhen(blowingManhole.updatedAt || Date.now())}</span>
        </div>
      </div>
    </div>
  );
}
