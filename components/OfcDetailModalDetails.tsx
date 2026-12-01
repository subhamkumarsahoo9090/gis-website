import { MediaGallery } from "./MediaGallery";
import { StoredRecord } from "./StoredRecord";
import { DetailGrid, SpecCards } from "./DetailBits";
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

      <div className="grid grid-cols-2 items-start gap-2.5">
        <section className="min-w-0 space-y-1.5">
          <h3 className="text-[13px] font-semibold text-gray-800">Start point</h3>
          <DetailGrid
            columns={2}
            items={[
              { label: "Pit", value: ofc.startManholePit?.name || "N/A" },
              { label: "Depth", value: `${ofc.startManholePit?.depth || 0}m` },
              { label: "Roadside", value: ofc.startManholePit?.roadside || "N/A" },
              { label: "Lat", value: latText(ofc.startManholePit) },
              { label: "Long", value: lngText(ofc.startManholePit) },
            ]}
          />
        </section>
        <section className="min-w-0 space-y-1.5">
          <h3 className="text-[13px] font-semibold text-gray-800">End point</h3>
          <DetailGrid
            columns={2}
            items={[
              { label: "Pit", value: ofc.endManholePit?.name || "N/A" },
              { label: "Depth", value: `${ofc.endManholePit?.depth || 0}m` },
              { label: "Roadside", value: ofc.endManholePit?.roadside || "N/A" },
              { label: "Lat", value: latText(ofc.endManholePit) },
              { label: "Long", value: lngText(ofc.endManholePit) },
            ]}
          />
        </section>
      </div>

      <section className="space-y-1.5">
        <h3 className="text-[13px] font-semibold text-gray-800">OFC readings</h3>
        <DetailGrid
          columns={3}
          items={[
            { label: "Start reading", value: String(ofc.startReading || 0) },
            { label: "End reading", value: String(ofc.endReading || 0) },
            { label: "Reading used", value: String(ofc.readingUsed || 0) },
          ]}
        />
      </section>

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
