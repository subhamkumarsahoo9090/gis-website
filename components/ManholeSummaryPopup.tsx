import { MapPopupCard } from "./MapPopupCard";
import { useState } from 'react';
import { downloadManholeData, type DownloadFormat } from '../utils/downloadUtils';
import { formatWhen } from '@/utils/formatDate';
import { accuracyText, coordPair } from '@/lib/coord';

interface ManholeSummaryPopupProps {
  manhole: any;
  onMoreClick?: (manhole: any) => void;
}

const ManholeSummaryPopup = ({ manhole, onMoreClick }: ManholeSummaryPopupProps) => {
  const pit = manhole?.pit;
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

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
  const rows: Array<[string, string]> = [
    ["Coordinates", coordPair(pit, "N/A")],
    ["Depth", `${manhole?.depth || 0}m`],
    ["Accuracy", accuracyText(manhole?.accuracy, pit?.accuracy)],
    ["Roadside", manhole?.roadside || "N/A"],
    ["Center dist.", `${manhole?.centreLineDistance || 0}m`],
    ["Type of pit", manhole?.typeOfPit || "N/A"],
    ["Size", manhole?.sizeOfPit || "N/A"],
    ["Landmark", manhole?.nearestLandmark || "N/A"],
  ];
  if (manhole?.images?.length) rows.push(["Images", String(manhole.images.length)]);
  if (manhole?.videos?.length) rows.push(["Videos", String(manhole.videos.length)]);
  rows.push(["Updated", formatWhen(manhole?.updatedAt || Date.now())]);

  return (
    <MapPopupCard
      title={pit?.name ? `Manhole – ${pit.name}` : "Manhole"}
      tag="MANHOLE"
      rows={rows}
      onView={onMoreClick ? () => onMoreClick(manhole) : undefined}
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

export default ManholeSummaryPopup;