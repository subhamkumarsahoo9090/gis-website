import { MapPopupCard } from "./MapPopupCard";
import { useState } from 'react';
import { downloadData, type DownloadFormat } from '../utils/trenchDownloadUtils';
import { blockCodeText } from "@/lib/refId";
import { formatWhen } from "@/utils/formatDate";
import { accuracyText, latText, lngText } from "@/lib/coord";

interface TrenchLineSummaryPopupProps {
  trench: any;
  onMoreClick?: (trench: any) => void;
}

const TrenchLineSummaryPopup = ({ trench, onMoreClick }: TrenchLineSummaryPopupProps) => {
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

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
        { label: 'Lat', value: latText(data.startPit) },
        { label: 'Long', value: lngText(data.startPit) },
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
        { label: 'Lat', value: latText(data.endPit) },
        { label: 'Long', value: lngText(data.endPit) },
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

  const rows: Array<[string, string]> = [
    ["Height", `${trench.trenchHeight || 0}m`],
    ["Width", `${trench.trenchWidth || 0}m`],
    ["Length", `${trench.trenchLength || 0}m`],
    ["Accuracy", accuracyText(trench.accuracy, trench.startPit?.accuracy)],
    ["Ducts", String(trench.numberOfDucts || 0)],
    ["Strata", trench.strataType || "N/A"],
    ["Type", trench.trenchType || "N/A"],
    ["Start", trench.startPit?.name || "N/A"],
    ["End", trench.endPit?.name || "N/A"],
  ];
  if (trench.images?.length) rows.push(["Images", String(trench.images.length)]);
  if (trench.videos?.length) rows.push(["Videos", String(trench.videos.length)]);
  if (trench.status) rows.push(["Status", trench.status]);
  rows.push(["Updated", formatWhen(trench?.createdAt || Date.now())]);

  return (
    <MapPopupCard
      title={trench.name || "Trench"}
      tag="TRENCH"
      rows={rows}
      onView={onMoreClick ? () => onMoreClick(trench) : undefined}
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

export default TrenchLineSummaryPopup;