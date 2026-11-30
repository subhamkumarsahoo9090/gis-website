import { MapPopupCard } from "./MapPopupCard";
import { useState } from 'react';
import { downloadData, type DownloadFormat } from '../utils/trenchDownloadUtils';
import { formatWhen } from '@/utils/formatDate';
import { accuracyText, coordPair, latText, lngText } from '@/lib/coord';
interface CouplerSummaryPopupProps {
  coupler: any;
  onMoreClick?: (coupler: any) => void;
}

const CouplerSummaryPopup = ({ coupler, onMoreClick }: CouplerSummaryPopupProps) => {
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
const [isDownloading, setIsDownloading] = useState(false);

  const pit = coupler?.pit;
const generateCouplerPdfContent = (data: any, doc: any) => {
  const pit = data.pit;

  doc.setFontSize(16);
  doc.text("Coupler Inspection Report", 10, 10);

  doc.setFontSize(10);
  doc.text(`Coupler ID: ${data._id?.slice(-8) || "N/A"}`, 10, 20);
  doc.text(`Generated: ${formatWhen(new Date())}`, 10, 26);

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
    { label: "Lat", value: latText(pit) },
    { label: "Long", value: lngText(pit) },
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

  doc.text(`Created At: ${formatWhen(data.createdAt)}`, 10, y);
  y += 7;
  doc.text(`Updated At: ${formatWhen(data.updatedAt)}`, 10, y);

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

  const rows: Array<[string, string]> = [
    ["Coordinates", coordPair(pit, "N/A")],
    ["Depth", `${coupler?.depth || 0}m`],
    ["Type", coupler?.couplerType || "N/A"],
    ["Make / size", coupler?.makeAndSize || "N/A"],
    ["Center dist.", `${coupler?.centerLineDistance || 0}m`],
    ["Roadside", coupler?.roadside || "N/A"],
    ["Landmark", coupler?.nearestLandmark || "N/A"],
    ["Accuracy", accuracyText(coupler?.accuracy, pit?.accuracy)],
  ];
  if (coupler?.images?.length) rows.push(["Images", String(coupler.images.length)]);
  if (coupler?.videos?.length) rows.push(["Videos", String(coupler.videos.length)]);
  rows.push(["Updated", formatWhen(coupler?.updatedAt || Date.now())]);

  return (
    <MapPopupCard
      title={pit?.name ? `Coupler – ${pit.name}` : "Coupler"}
      tag="COUPLER"
      rows={rows}
      onView={onMoreClick ? () => onMoreClick(coupler) : undefined}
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

export default CouplerSummaryPopup;