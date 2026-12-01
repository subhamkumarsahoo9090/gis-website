import { MediaGallery } from "./MediaGallery";
import { StoredRecord } from "./StoredRecord";
import { DetailGrid, SpecCards } from "./DetailBits";
import { TrenchDepthGraph } from "./TrenchDepthGraph";
import { collectMedia } from "@/lib/media";

function shown(value: unknown) {
  if (value == null || value === "") return "N/A";
  return String(value);
}

function pitRows(pit?: { name?: string; depth?: number; roadside?: string; chainageNumber?: string } | null) {
  return [
    { label: "Name", value: shown(pit?.name) },
    { label: "Depth", value: `${pit?.depth || 0}m` },
    { label: "Roadside", value: shown(pit?.roadside) },
    { label: "Chainage", value: shown(pit?.chainageNumber) },
  ];
}

interface TrenchDetailModalDetailsProps {
  trench: any;
  pitCoordinates?: any[];
  activeImageIndex: number;
  setActiveImageIndex: React.Dispatch<React.SetStateAction<number>>;
  newImages: File[];
  newVideos: File[];
  handleImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleVideoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleUploadMedia: () => void;
}

export function TrenchDetailModalDetails({
  trench,
  pitCoordinates = [],
  activeImageIndex,
  setActiveImageIndex,
  newImages,
  newVideos,
  handleImageUpload,
  handleVideoUpload,
  handleUploadMedia,
}: TrenchDetailModalDetailsProps) {
  const media = collectMedia(trench);
  const startMedia = collectMedia(trench.startPit);
  const endMedia = collectMedia(trench.endPit);
  return (
    <div className="space-y-5">
      <SpecCards
        items={[
          { label: "Height", value: `${trench.trenchHeight || 0}m` },
          { label: "Width", value: `${trench.trenchWidth || 0}m` },
          { label: "Length", value: `${trench.trenchLength || 0}m` },
          { label: "Ducts", value: String(trench.numberOfDucts || 0) },
        ]}
      />

      <TrenchDepthGraph trench={trench} pitCoordinates={pitCoordinates} />

      <div className="space-y-4">
        <section className="space-y-1.5">
          <h3 className="text-[13px] font-semibold text-gray-800">Trench Details</h3>
          <DetailGrid
            columns={3}
            items={[
              { label: "Trench Type", value: shown(trench.trenchType) },
              { label: "Service Type", value: shown(trench.trenchServiceType) },
              { label: "Strata Type", value: shown(trench.strataType) },
              { label: "Ownership Type", value: shown(trench.ownershipType) },
              { label: "Pincode", value: shown(trench.pincode) },
            ]}
          />
        </section>

        <section className="space-y-1.5">
          <h3 className="text-[13px] font-semibold text-gray-800">Pit Information</h3>
          <div className="grid grid-cols-2 gap-2.5 items-start">
            <div className="min-w-0 space-y-1">
              <h4 className="text-xs font-semibold text-gray-700">Start Pit</h4>
              <DetailGrid columns={2} items={pitRows(trench.startPit)} />
            </div>
            <div className="min-w-0 space-y-1">
              <h4 className="text-xs font-semibold text-gray-700">End Pit</h4>
              <DetailGrid columns={2} items={pitRows(trench.endPit)} />
            </div>
          </div>
        </section>

        <StoredRecord
          data={trench}
          exclude={[
            "trenchHeight",
            "trenchWidth",
            "trenchLength",
            "numberOfDucts",
            "trenchType",
            "trenchServiceType",
            "strataType",
            "ownershipType",
            "pincode",
            "startPit",
            "endPit",
            "isAcquire",
            "acquireFrom",
            "remarks",
          ]}
        />
      </div>

      {trench.isAcquire && (
        <section className="space-y-1.5">
          <h3 className="text-[13px] font-semibold text-gray-800">Acquisition</h3>
          <DetailGrid columns={2} items={[{ label: "Acquired from", value: shown(trench.acquireFrom) }]} />
        </section>
      )}

      {trench.remarks && (
        <section className="space-y-1.5">
          <h3 className="text-[13px] font-semibold text-gray-800">Remarks</h3>
          <DetailGrid columns={2} items={[{ label: "Note", value: shown(trench.remarks) }]} />
        </section>
      )}

      {/* Upload Media Section */}
      {/* <div className="space-y-4">
        <h3 className="font-bold text-lg text-gray-800">Upload Media</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Upload Images
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageUpload}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Upload Videos
            </label>
            <input
              type="file"
              accept="video/*"
              multiple
              onChange={handleVideoUpload}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
            />
          </div>
        </div>
        {(newImages.length > 0 || newVideos.length > 0) && (
          <div className="flex gap-4">
            <button
              onClick={handleUploadMedia}
              className="px-6 py-3 bg-gradient-to-r from-orange-600 to-red-600 text-white rounded-lg font-semibold hover:from-orange-700 hover:to-red-700 transition-all shadow-lg hover:shadow-xl"
            >
              Upload Media
            </button>
            <span className="text-sm text-gray-600 self-center">
              {newImages.length > 0 && `${newImages.length} image(s)`}
              {newImages.length > 0 && newVideos.length > 0 && ', '}
              {newVideos.length > 0 && `${newVideos.length} video(s)`}
            </span>
          </div>
        )}
      </div> */}

      <MediaGallery images={media.images} videos={media.videos} title="Trench media" />

      {/* Media Section */}
      {(startMedia.images.length > 0 || startMedia.videos.length > 0 || endMedia.images.length > 0 || endMedia.videos.length > 0) && (
        <div className="space-y-5">
          {(startMedia.images.length > 0 || startMedia.videos.length > 0) && (
            <div className="space-y-3">
              <h3 className="flex items-center gap-2 text-[13px] font-semibold text-gray-800">
                <span className="w-1 h-4 rounded-full bg-gradient-to-b from-[#6B5FCF] to-sky-400" />
                Start pit media
              </h3>
              <MediaGallery compact images={startMedia.images} videos={startMedia.videos} title="Trench start pit media" />
            </div>
          )}
          {(endMedia.images.length > 0 || endMedia.videos.length > 0) && (
            <div className="space-y-3">
              <h3 className="flex items-center gap-2 text-[13px] font-semibold text-gray-800">
                <span className="w-1 h-4 rounded-full bg-gradient-to-b from-[#6B5FCF] to-sky-400" />
                End pit media
              </h3>
              <MediaGallery compact images={endMedia.images} videos={endMedia.videos} title="Trench end pit media" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
