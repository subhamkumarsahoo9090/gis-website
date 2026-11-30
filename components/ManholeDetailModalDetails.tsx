import { MediaGallery } from "./MediaGallery";
import { StoredRecord } from "./StoredRecord";
import { SpecCards, UploadDropzone } from "./DetailBits";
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

      {/* Detailed Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h3 className="font-bold text-lg text-gray-800">Location Details</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Coordinates</label>
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-3 rounded-lg border border-gray-200">
                <span className="break-all font-mono text-[12px] leading-snug text-gray-700">
                  <span className="text-gray-500">Lat</span> {latText(manhole.pit)}
                  <span className="text-gray-500 ml-3">Long</span> {lngText(manhole.pit)}
                </span>
              </div>
            </div>

            {/* here you show pit info */}
            
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="font-bold text-lg text-gray-800">Manhole Details</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl border border-gray-200 hover:border-gray-300 transition-colors">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${manhole.typeOfPit ? 'bg-green-100 text-green-600' : 'bg-gray-200 text-gray-600'}`}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
                <div>
                  <span className="font-medium text-gray-800">Type of Manhole</span>
                  <p className="text-sm text-gray-500">Manhole type classification</p>
                </div>
              </div>
              <span className={`px-4 py-2 rounded-full text-sm font-semibold ${manhole.typeOfManhole ? 'bg-green-100 text-green-800 border border-green-200' : 'bg-gray-200 text-gray-800 border border-gray-300'}`}>
                {manhole.typeOfManhole || 'N/A'}
              </span>
            </div>
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl border border-gray-200 hover:border-gray-300 transition-colors">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${manhole.nearestLandmark ? 'bg-blue-100 text-blue-600' : 'bg-gray-200 text-gray-600'}`}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <div>
                  <span className="font-medium text-gray-800">Nearest Landmark</span>
                  <p className="text-sm text-gray-500">Closest identifiable location</p>
                </div>
              </div>
              <span className={`px-4 py-2 rounded-full text-sm font-semibold ${manhole.nearestLandmark ? 'bg-blue-100 text-blue-800 border border-blue-200' : 'bg-gray-200 text-gray-800 border border-gray-300'}`}>
                {manhole.nearestLandmark || 'N/A'}
              </span>
            </div>
          </div>
        </div>
      </div>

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
