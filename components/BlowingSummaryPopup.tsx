import { MapPopupCard } from "./MapPopupCard";
import { useState } from 'react';
import { downloadData as downloadUtil } from '@/utils/downloadUtils';
import { formatWhen } from '@/utils/formatDate';
import { accuracyText, coordPair } from '@/lib/coord';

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

  const rows: Array<[string, string]> = [
    ["Coordinates", coordPair(blowingManhole, "N/A")],
    ["Depth", `${blowingManhole.depth || 0}m`],
    ["Offset", `${blowingManhole.roadoffset || 0}m`],
    ["Accuracy", accuracyText(blowingManhole.accuracy)],
    ["Centre line", `${blowingManhole.centreLineDistance || 0}m`],
    ["Size", blowingManhole.sizeOfManhole || "N/A"],
    ["Type", blowingManhole.typeOfManhole || "N/A"],
    ["Roadside", blowingManhole.roadside || "N/A"],
  ];
  if (blowingManhole.landmarks?.length) rows.push(["Landmarks", String(blowingManhole.landmarks.length)]);
  if (blowingManhole.images?.length) rows.push(["Images", String(blowingManhole.images.length)]);
  if (blowingManhole.videos?.length) rows.push(["Videos", String(blowingManhole.videos.length)]);
  rows.push(["Updated", formatWhen(blowingManhole.updatedAt || Date.now())]);

  return (
    <MapPopupCard
      title={blowingManhole.name || "Blowing manhole"}
      tag="BLOWING"
      rows={rows}
      onView={() => onMoreClick(blowingManhole)}
      download={{
        busy: isDownloading,
        open: showDownloadMenu,
        onToggle: () => setShowDownloadMenu((open) => !open),
        onClose: () => setShowDownloadMenu(false),
        onPick: (format) => downloadData(format as DownloadFormat),
      }}
    />
  );
}

