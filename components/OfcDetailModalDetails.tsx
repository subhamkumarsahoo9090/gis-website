import { MediaGallery } from "./MediaGallery";
import { StoredRecord } from "./StoredRecord";
import { SpecCards } from "./DetailBits";
import { collectMedia } from "@/lib/media";
import { latText, lngText } from "@/lib/coord";

interface OfcDetailModalDetailsProps {
  ofc: any;
}

export function OfcDetailModalDetails({
  ofc,
}: OfcDetailModalDetailsProps) {
  const media = collectMedia(ofc);
  const startMedia = collectMedia(ofc.startManholePit);
  const endMedia = collectMedia(ofc.endManholePit);
  return (
    <div className="space-y-5">
      <SpecCards
        items={[
          { label: "Make & size", value: ofc.makeAndSize || "N/A" },
          { label: "Type of OFC", value: ofc.typeOfOFC || "N/A" },
          { label: "Length used", value: `${ofc.lengthOfOfcUsed || 0}m` },
          { label: "Drum ID", value: ofc.drumId || "N/A" },
        ]}
      />

      {/* Detailed Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h3 className="font-bold text-lg text-gray-800">Start Point Details</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Pit Name</label>
              <p className="text-lg font-semibold text-gray-900">{ofc.startManholePit?.name || 'N/A'}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Coordinates</label>
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-3 rounded-lg border border-gray-200">
                <span className="break-all font-mono text-[12px] leading-snug text-gray-700">
                  <span className="text-gray-500">Lat</span> {latText(ofc.startManholePit)}
                  <span className="text-gray-500 ml-3">Long</span> {lngText(ofc.startManholePit)}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Depth</label>
                <p className="text-lg font-semibold text-gray-900">{ofc.startManholePit?.depth || 0}m</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Roadside</label>
                <p className="text-lg font-semibold text-gray-900">{ofc.startManholePit?.roadside || 'N/A'}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="font-bold text-lg text-gray-800">End Point Details</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Pit Name</label>
              <p className="text-lg font-semibold text-gray-900">{ofc.endManholePit?.name || 'N/A'}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Coordinates</label>
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-3 rounded-lg border border-gray-200">
                <span className="break-all font-mono text-[12px] leading-snug text-gray-700">
                  <span className="text-gray-500">Lat</span> {latText(ofc.endManholePit)}
                  <span className="text-gray-500 ml-3">Long</span> {lngText(ofc.endManholePit)}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Depth</label>
                <p className="text-lg font-semibold text-gray-900">{ofc.endManholePit?.depth || 0}m</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Roadside</label>
                <p className="text-lg font-semibold text-gray-900">{ofc.endManholePit?.roadside || 'N/A'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="flex items-center gap-2 text-[13px] font-semibold text-gray-800">
          <span className="w-1 h-4 rounded-full bg-gradient-to-b from-[#6B5FCF] to-sky-400" />
          OFC readings
        </h3>
        <SpecCards
          items={[
            { label: "Start reading", value: String(ofc.startReading || 0) },
            { label: "End reading", value: String(ofc.endReading || 0) },
            { label: "Reading used", value: String(ofc.readingUsed || 0) },
          ]}
        />
      </div>

      <MediaGallery images={media.images} videos={media.videos} title="OFC media" />
      <StoredRecord
        data={ofc}
        exclude={["makeAndSize", "typeOfOFC", "lengthOfOfcUsed", "drumId", "startManholePit", "endManholePit", "startReading", "endReading", "readingUsed"]}
      />

      {/* Media Section */}
      {(startMedia.images.length > 0 || startMedia.videos.length > 0 || endMedia.images.length > 0 || endMedia.videos.length > 0) && (
        <div className="space-y-5">
          {(startMedia.images.length > 0 || startMedia.videos.length > 0) && (
            <div className="space-y-3">
              <h3 className="flex items-center gap-2 text-[13px] font-semibold text-gray-800">
                <span className="w-1 h-4 rounded-full bg-gradient-to-b from-[#6B5FCF] to-sky-400" />
                Start point media
              </h3>
              <MediaGallery compact images={startMedia.images} videos={startMedia.videos} title="OFC start point media" />
            </div>
          )}
          {(endMedia.images.length > 0 || endMedia.videos.length > 0) && (
            <div className="space-y-3">
              <h3 className="flex items-center gap-2 text-[13px] font-semibold text-gray-800">
                <span className="w-1 h-4 rounded-full bg-gradient-to-b from-[#6B5FCF] to-sky-400" />
                End point media
              </h3>
              <MediaGallery compact images={endMedia.images} videos={endMedia.videos} title="OFC end point media" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
