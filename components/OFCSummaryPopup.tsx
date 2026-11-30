import { MapPopupCard } from "./MapPopupCard";
import { useState } from 'react';
import { OFC } from "@/types/ofc";
import { downloadData, type DownloadFormat } from '../utils/downloadUtils';
import { blockCodeText } from "@/lib/refId";
import { formatWhen } from "@/utils/formatDate";
import { accuracyText, latText, lngText } from "@/lib/coord";

interface OFCSummaryPopupProps {
  ofc: OFC;
  onMoreClick?: any;
  pointStatus: "start" | "end";
}

const OFCSummaryPopup = ({ ofc, onMoreClick, pointStatus }: OFCSummaryPopupProps) => {
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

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
        { label: 'Lat', value: latText(data.startManholePit) },
        { label: 'Long', value: lngText(data.startManholePit) },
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
        { label: 'Lat', value: latText(data.endManholePit) },
        { label: 'Long', value: lngText(data.endManholePit) },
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

  const rows: Array<[string, string]> = [
    ["Length", `${ofc.lengthOfOfcUsed || 0}m`],
    ["Accuracy", accuracyText(ofc.accuracy, pointStatus === "end" ? ofc.endManholePit?.accuracy : ofc.startManholePit?.accuracy)],
    ["Start reading", String(ofc.startReading || 0)],
    ["End reading", String(ofc.endReading || 0)],
    ["Type", ofc.typeOfOFC || "N/A"],
    ["Drum ID", ofc.drumId || "N/A"],
    ["From", ofc.startManholePit?.name || "N/A"],
    ["To", ofc.endManholePit?.name || "N/A"],
    ["Updated", formatWhen(ofc?.updatedAt || Date.now())],
  ];

  return (
    <MapPopupCard
      title={ofc.makeAndSize || "OFC Cable"}
      tag="OFC"
      caption={pointStatus === "start" ? "Start point" : "End point"}
      rows={rows}
      onView={onMoreClick ? () => onMoreClick(ofc, pointStatus) : undefined}
      download={{
        busy: isDownloading,
        open: showDownloadMenu,
        onToggle: () => setShowDownloadMenu((open) => !open),
        onClose: () => setShowDownloadMenu(false),
        onPick: (format) => handleDownload(format as DownloadFormat),
      }}
    />
  );
};

export default OFCSummaryPopup;