"use client";

import { MediaGallery } from "./MediaGallery";
import { StoredRecord } from "./StoredRecord";
import { DetailGrid, SpecCards, UploadDropzone } from "./DetailBits";
import { collectMedia } from "@/lib/media";
import { latText, lngText } from "@/lib/coord";

interface CouplerDetailModalDetailsProps {
  coupler: any;
  activeImageIndex: number;
  setActiveImageIndex: React.Dispatch<React.SetStateAction<number>>;
  newImages: File[];
  newVideos: File[];
  handleImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleVideoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleUploadMedia: () => void;
}

export function CouplerDetailModalDetails({
  coupler,
  activeImageIndex,
  setActiveImageIndex,
  newImages,
  newVideos,
  handleImageUpload,
  handleVideoUpload,
  handleUploadMedia,
}: CouplerDetailModalDetailsProps) {
  const media = collectMedia(coupler);
  return (
    <div className="space-y-5">
      <SpecCards
        items={[
          { label: "Depth", value: `${coupler.depth || 0}m` },
          { label: "Center line", value: `${coupler.centerLineDistance || 0}m` },
          { label: "Make & size", value: coupler.makeAndSize || "N/A" },
          { label: "Roadside", value: coupler.roadside || "N/A" },
        ]}
      />

      <section className="space-y-1.5">
        <h3 className="text-[13px] font-semibold text-gray-800">Location</h3>
        <DetailGrid
          columns={3}
          items={[
            { label: "Pit", value: coupler.pit?.name || "N/A" },
            { label: "Lat", value: latText(coupler.pit) },
            { label: "Long", value: lngText(coupler.pit) },
          ]}
        />
      </section>

      <section className="space-y-1.5">
        <h3 className="text-[13px] font-semibold text-gray-800">Coupler</h3>
        <DetailGrid
          columns={2}
          items={[
            { label: "Type", value: coupler.couplerType || "N/A" },
            { label: "Nearest landmark", value: coupler.nearestLandmark || "N/A" },
          ]}
        />
      </section>

      <UploadDropzone
        newImages={newImages}
        newVideos={newVideos}
        onImages={handleImageUpload}
        onVideos={handleVideoUpload}
        onUpload={handleUploadMedia}
      />

      <MediaGallery images={media.images} videos={media.videos} title="Coupler media" />
      <StoredRecord
        data={coupler}
        exclude={["depth", "centerLineDistance", "makeAndSize", "roadside", "couplerType", "nearestLandmark", "pit"]}
      />
    </div>
  );
}

export default CouplerDetailModalDetails;