import { useState, useEffect } from "react";
import { MediaGallery } from "./MediaGallery";
import { StoredRecord } from "./StoredRecord";
import { DetailGrid, SpecCards, UploadDropzone } from "./DetailBits";
import { collectMedia } from "@/lib/media";
import { blockCodeText, refId } from "@/lib/refId";
import { latText, lngText } from "@/lib/coord";

interface Landmark {
  name?: string;
  image?: string;
  latitude?: number;
  longitude?: number;
  _id?: string;
}

interface BlowingDetailModalDetailsProps {
  blowingManhole: any;
  activeImageIndex: number;
  setActiveImageIndex: React.Dispatch<React.SetStateAction<number>>;
  blockInfo: any;
  isLoadingBlock: boolean;
  newImages: File[];
  newVideos: File[];
  handleImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleVideoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleUploadMedia: () => void;
  onLandmarkUpdate?: (landmarks: Landmark[], landmarkImageFiles?: { index: number; file: File }[]) => void;
}

export function BlowingDetailModalDetails({
  blowingManhole,
  activeImageIndex,
  setActiveImageIndex,
  blockInfo,
  isLoadingBlock,
  newImages,
  newVideos,
  handleImageUpload,
  handleVideoUpload,
  handleUploadMedia,
  onLandmarkUpdate,
}: BlowingDetailModalDetailsProps) {
  const [editingLandmarkIndex, setEditingLandmarkIndex] = useState<number | null>(null);
  const [editedLandmark, setEditedLandmark] = useState<Partial<Landmark>>({});
  const [newLandmarkImage, setNewLandmarkImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (newLandmarkImage) {
      const url = URL.createObjectURL(newLandmarkImage);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setPreviewUrl(null);
  }, [newLandmarkImage]);

  const handleStartEdit = (landmark: Landmark, index: number) => {
    setEditingLandmarkIndex(index);
    setEditedLandmark({ ...landmark });
    setNewLandmarkImage(null);
  };

  const handleCancelEdit = () => {
    setEditingLandmarkIndex(null);
    setEditedLandmark({});
    setNewLandmarkImage(null);
  };

  const handleSaveLandmark = () => {
    if (editingLandmarkIndex === null || !blowingManhole.landmarks) return;

    const updatedLandmarks = [...blowingManhole.landmarks];
    const landmarkToSave: Landmark = {
      ...updatedLandmarks[editingLandmarkIndex],
      ...editedLandmark,
      latitude: editedLandmark.latitude ?? updatedLandmarks[editingLandmarkIndex].latitude,
      longitude: editedLandmark.longitude ?? updatedLandmarks[editingLandmarkIndex].longitude,
    };
    updatedLandmarks[editingLandmarkIndex] = landmarkToSave;

    const imageFiles = newLandmarkImage
      ? [{ index: editingLandmarkIndex, file: newLandmarkImage }]
      : undefined;

    onLandmarkUpdate?.(updatedLandmarks, imageFiles);
    handleCancelEdit();
  };

  const media = collectMedia(blowingManhole);
  return (
    <div className="space-y-5">
      <SpecCards
        items={[
          { label: "Depth", value: `${blowingManhole.depth || 0}m` },
          { label: "Road offset", value: `${blowingManhole.roadoffset || 0}m` },
          { label: "Chainage", value: String(blowingManhole.chainageNumber || "N/A") },
          { label: "Centre line", value: `${blowingManhole.centreLineDistance || 0}m` },
        ]}
      />
      <SpecCards
        items={[
          { label: "Manhole size", value: blowingManhole.sizeOfManhole || "N/A" },
          { label: "Manhole type", value: blowingManhole.typeOfManhole || "N/A" },
        ]}
      />

      <section className="space-y-1.5">
        <h3 className="text-[13px] font-semibold text-gray-800">Location</h3>
        <DetailGrid
          columns={2}
          items={[
            { label: "Lat", value: latText(blowingManhole) },
            { label: "Long", value: lngText(blowingManhole) },
          ]}
        />
      </section>

      <section className="space-y-1.5">
        <h3 className="text-[13px] font-semibold text-gray-800">Block</h3>
        {isLoadingBlock ? (
          <div className="h-14 animate-pulse rounded-lg border border-gray-200 bg-[#f6f7f9]" />
        ) : (
          <DetailGrid
            columns={3}
            items={[
              { label: "Name", value: blockInfo?.block?.name || (refId(blowingManhole.blockcode) ? "Unavailable" : "Not assigned") },
              { label: "Code", value: blockCodeText(blowingManhole.blockcode) || "N/A" },
              { label: "State", value: blockInfo?.region?.name || "N/A" },
              { label: "District", value: blockInfo?.province?.name || "N/A" },
              ...(blockInfo?.block?.description ? [{ label: "Description", value: String(blockInfo.block.description) }] : []),
            ]}
          />
        )}
      </section>

      <section className="space-y-1.5">
        <h3 className="text-[13px] font-semibold text-gray-800">Features</h3>
        <DetailGrid columns={3} items={[{ label: "Roadside", value: blowingManhole.roadside || "N/A" }]} />
      </section>

      <div className="space-y-4">
          {/* Landmarks Section */}
          {blowingManhole.landmarks?.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                <svg className="w-4 h-4 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Landmarks ({blowingManhole.landmarks.length})
              </h4>
              <div className="space-y-4">
                {blowingManhole.landmarks.map((landmark: Landmark, index: number) => {
                  const isEditing = editingLandmarkIndex === index;
                  const displayLandmark = isEditing ? { ...landmark, ...editedLandmark } : landmark;
                  const displayImage = previewUrl ?? displayLandmark.image;

                  return (
                    <div
                      key={landmark._id || landmark.name || index}
                      className="p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-200 overflow-hidden"
                    >
                      {isEditing ? (
                        <div className="space-y-4">
                          <div className="flex items-start justify-between gap-2">
                            {displayLandmark.name && (
                              <p className="font-semibold text-gray-800">{displayLandmark.name}</p>
                            )}
                            <div className="flex gap-2">
                              <button
                                onClick={handleCancelEdit}
                                className="px-3 py-1.5 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={handleSaveLandmark}
                                className="px-3 py-1.5 text-sm font-medium text-white bg-amber-600 rounded-lg hover:bg-amber-700"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                          <div className="flex gap-4">
                            <div className="flex-shrink-0">
                              <label className="block text-xs font-medium text-gray-600 mb-1">Image</label>
                              <div className="relative">
                                <div className="w-24 h-24 rounded-lg overflow-hidden border border-amber-200 bg-gray-50">
                                  {displayImage ? (
                                    <img
                                      src={displayImage}
                                      alt={displayLandmark.name || 'Landmark'}
                                      className="w-full h-full object-cover"
                                      onError={(e) => {
                                        e.currentTarget.src = 'https://via.placeholder.com/96?text=Image';
                                      }}
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">No image</div>
                                  )}
                                </div>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) setNewLandmarkImage(file);
                                  }}
                                />
                              </div>
                              <p className="text-xs text-gray-500 mt-1">Click to change</p>
                            </div>
                            <div className="flex-1 space-y-3 min-w-0">
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Lat</label>
                                <input
                                  type="number"
                                  step="0.000001"
                                  value={editedLandmark.latitude ?? landmark.latitude ?? ''}
                                  onChange={(e) => setEditedLandmark((prev) => ({ ...prev, latitude: parseFloat(e.target.value) || undefined }))}
                                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                                  placeholder="Lat"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">Long</label>
                                <input
                                  type="number"
                                  step="0.000001"
                                  value={editedLandmark.longitude ?? landmark.longitude ?? ''}
                                  onChange={(e) => setEditedLandmark((prev) => ({ ...prev, longitude: parseFloat(e.target.value) || undefined }))}
                                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                                  placeholder="Long"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex gap-4">
                          {displayLandmark.image && (
                            <div className="flex-shrink-0 w-24 h-24 rounded-lg overflow-hidden border border-amber-200">
                              <img
                                src={displayLandmark.image}
                                alt={displayLandmark.name || 'Landmark'}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.src = 'https://via.placeholder.com/96?text=Image';
                                }}
                              />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                {displayLandmark.name && (
                                  <p className="font-semibold text-gray-800 mb-2">{displayLandmark.name}</p>
                                )}
                                <div className="space-y-1">
                                    <p className="break-all font-mono text-[12px] leading-snug text-gray-700">
                                      <span className="text-gray-500">Lat</span> {latText(displayLandmark)}
                                      <span className="text-gray-500 ml-3">Long</span> {lngText(displayLandmark)}
                                    </p>
                                </div>
                              </div>
                              {onLandmarkUpdate && (
                                <button
                                  onClick={() => handleStartEdit(landmark, index)}
                                  className="flex-shrink-0 p-2 text-amber-600 hover:bg-amber-100 rounded-lg transition-colors"
                                  title="Edit landmark"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                  </svg>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
      </div>

      <UploadDropzone
        newImages={newImages}
        newVideos={newVideos}
        onImages={handleImageUpload}
        onVideos={handleVideoUpload}
        onUpload={handleUploadMedia}
      />

      <MediaGallery images={media.images} videos={media.videos} title="Blowing manhole media" />
      <StoredRecord
        data={blowingManhole}
        exclude={["depth", "roadoffset", "chainageNumber", "centreLineDistance", "sizeOfManhole", "typeOfManhole", "latitude", "longitude", "blockcode", "roadside", "landmarks"]}
      />
    </div>
  );
}
