import { useState } from 'react';
import { downloadData as downloadUtil } from '@/utils/downloadUtils';
import { formatWhen } from '@/utils/formatDate';

interface PitSummaryPopupProps {
  pit: any;
  onMoreClick: (pit: any) => void;
  caption?: string;
}

type DownloadFormat = 'json' | 'csv' | 'pdf' | 'excel' | 'shp';

export function PitSummaryPopup({ pit, onMoreClick, caption }: PitSummaryPopupProps) {
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // Download utility functions
  const downloadData = async (format: DownloadFormat) => {
    setIsDownloading(true);
    try {
      const fileName = `pit-${pit.name || pit._id}-${new Date().toISOString().split('T')[0]}`;
      
      switch (format) {
        case 'json':
          downloadAsJson(pit);
          break;
        case 'csv':
          downloadAsCsv(pit);
          break;
        case 'pdf':
          await downloadAsPdf(pit);
          break;
        case 'excel':
          downloadAsExcel(pit);
          break;
        case 'shp':
          await downloadUtil(pit, 'shp', fileName);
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
    link.download = `pit-${pit.name || pit._id}-${new Date().toISOString().split('T')[0]}.json`;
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
    link.download = `pit-${pit.name || pit._id}-${new Date().toISOString().split('T')[0]}.csv`;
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
      doc.text(`PIT Report: ${data.name}`, 10, 10);
      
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
      
      doc.save(`pit-${data.name || data._id}-${new Date().toISOString().split('T')[0]}.pdf`);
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

  const captionClass = caption === "Trench End" ? "text-red-600" : "text-emerald-600";
  const rows: Array<[string, string]> = [
    ["Coordinates", `${pit.latitude?.toFixed(6) ?? ""}, ${pit.longitude?.toFixed(6) ?? ""}`],
    ["Depth", `${pit.depth || 0}m`],
    ["Offset", `${pit.roadoffset || 0}m`],
    ["Chainage", String(pit.chainageNumber || "N/A")],
    ["Man Hole", pit.isManHole ? "Yes" : "No"],
    ["Coupler", pit.isCoupler ? "Yes" : "No"],
  ];
  if (pit.images?.length > 0) rows.push(["Images", String(pit.images.length)]);
  if (pit.videos?.length > 0) rows.push(["Videos", String(pit.videos.length)]);
  rows.push(["Updated", formatWhen(pit.updatedAt || Date.now())]);

  return (
    <div className="w-[250px] bg-white text-left [&_p]:m-0">
      <div className="mb-2 rounded-[6px] border border-[#e6e8ee] overflow-hidden">
        <div className="px-2.5 py-2 bg-[#f4f2fc] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-gray-900 truncate leading-tight">{pit.name}</div>
            {caption && (
              <div className={`text-[11px] font-semibold leading-tight mt-0.5 ${captionClass}`}>{caption}</div>
            )}
          </div>
          <span className="shrink-0 text-[11px] font-semibold text-white bg-[#6B5FCF] px-2 py-0.5 rounded-[6px]">
            PIT
          </span>
        </div>
      </div>

      <div className="border border-[#e6e8ee] rounded-[6px] overflow-hidden">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-3 px-2.5 py-1.5 border-b border-[#eef0f3] last:border-0">
            <span className="text-[11px] text-gray-500 shrink-0">{label}</span>
            <span className="text-xs font-medium text-gray-900 text-right truncate">{value}</span>
          </div>
        ))}
      </div>

      <div className="flex gap-2 pt-2">
        <div className="relative flex-1">
          <button
            type="button"
            onClick={() => setShowDownloadMenu((open) => !open)}
            disabled={isDownloading}
            className="w-full h-8 px-2 text-sm font-medium text-gray-700 border border-[#e6e8ee] rounded-[6px] hover:bg-[#f6f7f9] disabled:opacity-60"
          >
            {isDownloading ? "Saving..." : "Download"}
          </button>
          {showDownloadMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowDownloadMenu(false)} />
              <div className="absolute left-0 bottom-9 z-20 w-36 bg-white border border-[#e6e8ee] rounded-[6px] py-1 shadow-sm">
                <p className="px-2.5 py-1 text-[11px] font-medium text-gray-500">Download as</p>
                {formatOptions.map((option) => (
                  <button
                    key={option.format}
                    type="button"
                    onClick={() => downloadData(option.format)}
                    className="w-full text-left px-2.5 py-1.5 text-sm text-gray-700 hover:bg-[#f6f7f9]"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => onMoreClick(pit)}
          className="flex-1 h-8 px-2 text-sm font-semibold text-white bg-[#6B5FCF] rounded-[6px] hover:bg-[#5D4FBF]"
        >
          View Detail
        </button>
      </div>
    </div>
  );
}