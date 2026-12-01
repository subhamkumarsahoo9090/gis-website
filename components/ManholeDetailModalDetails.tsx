import { MediaGallery } from "./MediaGallery";
import { StoredRecord } from "./StoredRecord";
import { DetailGrid, SpecCards, UploadDropzone } from "./DetailBits";
import { collectMedia } from "@/lib/media";
import { latText, lngText } from "@/lib/coord";

interface ManholeDetailModalDetailsProps {
  manhole: any;
  activeImageIndex: number;
  setActiveImageIndex: React.Dispatch<React.SetStateAction<number>>;
  newImages: File[];
  newVideos: File[];
  handleImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleVideoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleUploadMedia: () => void;
}

export function ManholeDetailModalDetails({
  manhole,
  activeImageIndex,
  setActiveImageIndex,
  newImages,
  newVideos,
  handleImageUpload,
  handleVideoUpload,
  handleUploadMedia,
}: ManholeDetailModalDetailsProps) {
  const media = collectMedia(manhole);
  return (
    <div className="space-y-5">
      <SpecCards
        items={[
          { label: "Depth", value: `${manhole.depth || 0}m` },
          { label: "Centre line", value: `${manhole.centreLineDistance || 0}m` },
          { label: "Size", value: manhole.sizeOfManhole || "N/A" },
          { label: "Roadside", value: manhole.roadside || "N/A" },
        ]}
      />

      <section className="space-y-1.5">
        <h3 className="text-[13px] font-semibold text-gray-800">Location</h3>
        <DetailGrid
          columns={3}
          items={[
            { label: "Pit", value: manhole.pit?.name || "N/A" },
            { label: "Lat", value: latText(manhole.pit) },
            { label: "Long", value: lngText(manhole.pit) },
          ]}
        />
      </section>

      <section className="space-y-1.5">
        <h3 className="text-[13px] font-semibold text-gray-800">Manhole</h3>
        <DetailGrid
          columns={3}
          items={[
            { label: "Type", value: manhole.typeOfManhole || "N/A" },
            { label: "Nearest landmark", value: manhole.nearestLandmark || "N/A" },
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

      <MediaGallery images={media.images} videos={media.videos} title="Manhole media" />
      <StoredRecord
        data={manhole}
        exclude={["depth", "centreLineDistance", "sizeOfManhole", "roadside", "typeOfManhole", "typeOfPit", "nearestLandmark", "pit"]}
      />
    </div>
  );
}
