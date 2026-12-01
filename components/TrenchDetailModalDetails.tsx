import { MediaGallery } from "./MediaGallery";
import { StoredRecord } from "./StoredRecord";
import { SpecCards } from "./DetailBits";
import { TrenchDepthGraph } from "./TrenchDepthGraph";
import { collectMedia } from "@/lib/media";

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

      {/* Detailed Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h3 className="font-bold text-lg text-gray-800">Trench Details</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Trench Type</label>
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-3 rounded-lg border border-gray-200">
                <span className="font-semibold text-gray-800">{trench.trenchType || 'N/A'}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Service Type</label>
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-3 rounded-lg border border-gray-200">
                <span className="font-semibold text-gray-800">{trench.trenchServiceType || 'N/A'}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Strata Type</label>
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-3 rounded-lg border border-gray-200">
                <span className="font-semibold text-gray-800">{trench.strataType || 'N/A'}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Ownership Type</label>
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-3 rounded-lg border border-gray-200">
                <span className="font-semibold text-gray-800">{trench.ownershipType || 'N/A'}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Pincode</label>
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-3 rounded-lg border border-gray-200">
                <span className="font-semibold text-gray-800">{trench.pincode || 'N/A'}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="font-bold text-lg text-gray-800">Pit Information</h3>
          <div className="space-y-4">
            {/* Start Pit */}
            <div className="bg-white p-3 rounded-[6px] border border-[#e6e8ee]">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-8 h-8 rounded-[6px] bg-[#6B5FCF]/10 text-[#6B5FCF] flex items-center justify-center">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                  </svg>
                </div>
                <div>
                  <span className="font-semibold text-gray-800">Start Pit</span>
                  <p className="text-sm text-gray-600">{trench.startPit?.name || 'N/A'}</p>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Depth:</span>
                  <span className="font-medium">{trench.startPit?.depth || 0}m</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Roadside:</span>
                  <span className="font-medium">{trench.startPit?.roadside || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Chainage:</span>
                  <span className="font-medium">{trench.startPit?.chainageNumber || 'N/A'}</span>
                </div>
              </div>
            </div>

            {/* End Pit */}
            <div className="bg-white p-3 rounded-[6px] border border-[#e6e8ee]">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-8 h-8 rounded-[6px] bg-[#6B5FCF]/10 text-[#6B5FCF] flex items-center justify-center">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                  </svg>
                </div>
                <div>
                  <span className="font-semibold text-gray-800">End Pit</span>
                  <p className="text-sm text-gray-600">{trench.endPit?.name || 'N/A'}</p>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Depth:</span>
                  <span className="font-medium">{trench.endPit?.depth || 0}m</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Roadside:</span>
                  <span className="font-medium">{trench.endPit?.roadside || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Chainage:</span>
                  <span className="font-medium">{trench.endPit?.chainageNumber || 'N/A'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Acquisition Details */}
      {trench.isAcquire && (
        <div className="space-y-4">
          <h3 className="font-bold text-lg text-gray-800">Acquisition Details</h3>
          <div className="bg-white p-3 rounded-[6px] border border-[#e6e8ee]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <span className="font-semibold text-gray-800">Acquired From</span>
                <p className="text-sm text-gray-600">{trench.acquireFrom || 'N/A'}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Remarks */}
      {trench.remarks && (
        <div className="space-y-4">
          <h3 className="font-bold text-lg text-gray-800">Remarks</h3>
          <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 rounded-xl border border-gray-200">
            <p className="text-gray-700">{trench.remarks}</p>
          </div>
        </div>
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
