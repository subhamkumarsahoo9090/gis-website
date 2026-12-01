import { useState, useEffect, useMemo } from "react";
import { Maximize2, Play } from "lucide-react";
import { MediaItem, MediaLightbox } from "./MediaLightbox";
import { StoredRecord } from "./StoredRecord";
import { DetailGrid, SpecCards } from "./DetailBits";
import { blockCodeText, isDatabaseId, refId } from "@/lib/refId";
import { collectMedia } from "@/lib/media";
import { coordPair, fullDecimal, latText, lngText } from "@/lib/coord";

interface Landmark {
  name?: string;
  image?: string;
  latitude?: number;
  longitude?: number;
  _id?: string;
}

interface PitDetailModalDetailsProps {
  pit: any;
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

function SectionTitle({ title }: { title: string }) {
  return (
    <h3 className="flex items-center gap-2 text-[13px] font-semibold text-gray-800">
      <span className="w-1 h-4 rounded-full bg-gradient-to-b from-[#6B5FCF] to-sky-400" />
      {title}
    </h3>
  );
}

export function PitDetailModalDetails({
  pit,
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
}: PitDetailModalDetailsProps) {
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const collected = useMemo(() => collectMedia(pit), [pit]);
  const mediaItems = useMemo<MediaItem[]>(
    () => [
      ...collected.images.map((src) => ({ type: "image" as const, src })),
      ...collected.videos.map((src) => ({ type: "video" as const, src })),
    ],
    [collected]
  );
  const [editingLandmarkIndex, setEditingLandmarkIndex] = useState<number | null>(null);
  const [editedLandmark, setEditedLandmark] = useState<Partial<Landmark>>({});
  const [newLandmarkImage, setNewLandmarkImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [blockCodeCopied, setBlockCodeCopied] = useState(false);

  const blockCode =
    (typeof blockInfo?.block?.code === "string" && !isDatabaseId(blockInfo.block.code) ? blockInfo.block.code : "") ||
    blockCodeText(pit.blockcode);

  const handleCopyBlockCode = async () => {
    try {
      await navigator.clipboard.writeText(blockCode);
      setBlockCodeCopied(true);
      setTimeout(() => setBlockCodeCopied(false), 1500);
    } catch {
      setBlockCodeCopied(false);
    }
  };

  const hasCoords = pit.latitude != null && pit.longitude != null;

  const handleCopyCoords = async () => {
    try {
      await navigator.clipboard.writeText(coordPair(pit));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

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
    if (editingLandmarkIndex === null || !pit.landmarks) return;

    const updatedLandmarks = [...pit.landmarks];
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

  return (
    <div className="space-y-5">
      <SpecCards
        items={[
          { label: "Depth", value: `${pit.depth || 0}m` },
          { label: "Road Offset", value: `${pit.roadoffset || 0}m` },
          { label: "Chainage", value: pit.chainageNumber != null && pit.chainageNumber !== "" ? String(pit.chainageNumber) : "N/A" },
          { label: "Accuracy", value: fullDecimal(pit.accuracy, "m") || "—" },
        ]}
      />

      {/* Detailed Info */}
      <div className="grid grid-cols-1 gap-4">
        <div className="space-y-4">
          <SectionTitle title="Location Details" />
          <div className="space-y-3">
            <div>
              <label className="block text-[12px] font-medium text-gray-500 mb-1">Coordinates</label>
              <div className="rounded-[6px] border border-[#e6e8ee] bg-gradient-to-r from-[#f5f3ff] to-[#f0f9ff] px-3 py-2.5">
                <div className="flex items-center gap-3">
                  <div className="flex-1 min-w-0 break-all font-mono text-[12px] leading-snug text-gray-800">
                    <span className="text-gray-500">Lat</span> {latText(pit)}
                    <span className="text-gray-500 ml-3">Long</span> {lngText(pit)}
                  </div>
                  {hasCoords && (
                    <div className="shrink-0 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handleCopyCoords}
                        title="Copy coordinates"
                        className="h-7 px-2 inline-flex items-center gap-1 rounded-[6px] bg-white/80 border border-[#e6e8ee] text-[11px] font-medium text-gray-700 hover:bg-white hover:text-[#6B5FCF] transition-colors"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          {copied ? (
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          ) : (
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          )}
                        </svg>
                        {copied ? "Copied" : "Copy"}
                      </button>
                      <a
                        href={`https://www.google.com/maps?q=${latText(pit, "")},${lngText(pit, "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open in Google Maps"
                        className="h-7 px-2 inline-flex items-center gap-1 rounded-[6px] bg-[#6B5FCF] text-[11px] font-medium text-white hover:bg-[#5a4fbf] transition-colors"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                        Map
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>

          </div>
        </div>

        <section className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-semibold text-gray-800">Block</h3>
            {blockCode && (
              <button
                type="button"
                onClick={handleCopyBlockCode}
                className="h-6 shrink-0 rounded-[6px] border border-[#e6e8ee] bg-white px-2 text-[11px] font-semibold text-[#6B5FCF] hover:border-[#6B5FCF]/40 hover:bg-[#f5f3ff]"
              >
                {blockCodeCopied ? "Copied" : "Copy code"}
              </button>
            )}
          </div>
          {isLoadingBlock ? (
            <div className="h-14 animate-pulse rounded-lg border border-gray-200 bg-[#f6f7f9]" />
          ) : (
            <DetailGrid
              columns={3}
              items={[
                { label: "Name", value: blockInfo?.block?.name || (refId(pit.blockcode) ? "Unavailable" : "Not assigned") },
                { label: "Code", value: blockCode || "N/A" },
                { label: "State", value: blockInfo?.region?.name || "N/A" },
                { label: "District", value: blockInfo?.province?.name || "N/A" },
                ...(blockInfo?.block?.description ? [{ label: "Description", value: String(blockInfo.block.description) }] : []),
              ]}
            />
          )}
        </section>

        <div className="space-y-4">
          <h3 className="text-[13px] font-semibold text-gray-800">Features</h3>
          <div className="space-y-3">
            <DetailGrid
              columns={3}
              items={[
                { label: "Roadside", value: pit.roadside || "N/A" },
                { label: "Manhole", value: pit.isManHole ? "Yes" : "No" },
                { label: "Coupler", value: pit.isCoupler ? "Yes" : "No" },
              ]}
            />

            {/* Landmarks Section */}
            {pit.landmarks?.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <svg className="w-4 h-4 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Landmarks ({pit.landmarks.length})
                </h4>
                <div className="space-y-4">
                  {pit.landmarks.map((landmark: Landmark, index: number) => {
                    const isEditing = editingLandmarkIndex === index;
                    const displayLandmark = isEditing ? { ...landmark, ...editedLandmark } : landmark;
                    const displayImage = previewUrl ?? displayLandmark.image;

                    return (
                      <div
                        key={landmark._id || landmark.name || index}
                        className="p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-[6px] border border-amber-200 overflow-hidden"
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
                                  className="px-3 py-1.5 text-sm font-medium text-gray-600 bg-gray-100 rounded-[6px] hover:bg-gray-200"
                                >
                                  Cancel
                                </button>
                                <button
                                  onClick={handleSaveLandmark}
                                  className="px-3 py-1.5 text-sm font-medium text-white bg-amber-600 rounded-[6px] hover:bg-amber-700"
                                >
                                  Save
                                </button>
                              </div>
                            </div>
                            <div className="flex gap-4">
                              <div className="flex-shrink-0">
                                <label className="block text-xs font-medium text-gray-600 mb-1">Image</label>
                                <div className="relative">
                                  <div className="w-24 h-24 rounded-[6px] overflow-hidden border border-amber-200 bg-gray-50">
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
                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[6px] focus:ring-2 focus:ring-amber-500 focus:border-transparent"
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
                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[6px] focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                                    placeholder="Long"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="flex gap-4">
                            {displayLandmark.image && (
                              <div className="flex-shrink-0 w-24 h-24 rounded-[6px] overflow-hidden border border-amber-200">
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
                                  <p className="break-all font-mono text-[12px] leading-snug text-gray-700">
                                    <span className="text-gray-500">Lat</span> {latText(displayLandmark)}
                                    <span className="text-gray-500 ml-3">Long</span> {lngText(displayLandmark)}
                                  </p>
                                </div>
                                {onLandmarkUpdate && (
                                  <button
                                    onClick={() => handleStartEdit(landmark, index)}
                                    className="flex-shrink-0 p-2 text-amber-600 hover:bg-amber-100 rounded-[6px] transition-colors"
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
        </div>
      </div>

      <StoredRecord
        data={pit}
        exclude={[
          "name",
          "depth",
          "roadoffset",
          "chainageNumber",
          "roadside",
          "accuracy",
          "latitude",
          "longitude",
          "blockcode",
          "isManHole",
          "isCoupler",
          "landmarks",
        ]}
      />

      {/* Upload Media Section */}
      <div className="space-y-4">
        <SectionTitle title="Upload Media" />
        <div className="grid grid-cols-2 gap-2">
          {[
            {
              label: "Upload Images",
              hint: "PNG, JPG, WEBP",
              accept: "image/*",
              onChange: handleImageUpload,
              count: newImages.length,
              icon: "M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z",
            },
            {
              label: "Upload Videos",
              hint: "MP4, MOV, WEBM",
              accept: "video/*",
              onChange: handleVideoUpload,
              count: newVideos.length,
              icon: "M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z",
            },
          ].map((item) => (
            <label
              key={item.label}
              className={`group relative min-w-0 flex flex-col items-center justify-center gap-1.5 px-3 py-4 rounded-[6px] border-2 border-dashed cursor-pointer text-center transition-all duration-200 ${
                item.count > 0
                  ? "border-[#6B5FCF] bg-[#f5f3ff]"
                  : "border-[#d9dce5] bg-[#fafbfc] hover:border-[#6B5FCF] hover:bg-[#f5f3ff]"
              }`}
            >
              <span className="w-9 h-9 rounded-[6px] bg-white shadow-sm flex items-center justify-center text-[#6B5FCF] transition-transform duration-200 group-hover:scale-110">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={item.icon} />
                </svg>
              </span>
              <span className="text-xs font-semibold text-gray-800">{item.label}</span>
              <span className="text-[11px] text-gray-500">
                {item.count > 0 ? `${item.count} file(s) selected` : `Click to browse · ${item.hint}`}
              </span>
              <input
                type="file"
                accept={item.accept}
                multiple
                onChange={item.onChange}
                className="sr-only"
              />
            </label>
          ))}
        </div>
        {(newImages.length > 0 || newVideos.length > 0) && (
          <div className="flex gap-4">
            <button
              onClick={handleUploadMedia}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-[6px] font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl"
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
      </div>

      {/* Media Section */}
      {(collected.images.length > 0 || collected.videos.length > 0) && (
        <div className="space-y-6">
          {/* Images */}
          {collected.images.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                </svg>
                Images ({collected.images.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {collected.images.map((img: string, idx: number) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActiveImageIndex(idx);
                      setViewerIndex(idx);
                    }}
                    title="Click to view"
                    className="group relative h-32 w-32 shrink-0 rounded-[6px] overflow-hidden border border-gray-200 bg-slate-50 hover:border-[#6B5FCF] transition-colors"
                  >
                    <img
                      src={img}
                      alt={`Pit image ${idx + 1}`}
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.src = 'https://via.placeholder.com/100?text=Image';
                      }}
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-slate-900/0 group-hover:bg-slate-900/35 transition-colors">
                      <Maximize2 className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Videos */}
          {collected.videos.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                </svg>
                Videos ({collected.videos.length})
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {collected.videos.map((video: string, idx: number) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setViewerIndex(collected.images.length + idx)}
                    title="Click to play"
                    className="group relative aspect-video rounded-[6px] overflow-hidden border border-gray-200 bg-slate-100 hover:border-[#6B5FCF] transition-colors"
                  >
                    <video src={video} muted preload="metadata" className="w-full h-full object-cover" />
                    <span className="absolute inset-0 flex items-center justify-center bg-slate-900/20 group-hover:bg-slate-900/40 transition-colors">
                      <span className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shadow">
                        <Play className="w-4 h-4 text-[#6B5FCF] ml-0.5" fill="#6B5FCF" />
                      </span>
                    </span>
                    <span className="absolute top-1.5 right-1.5 bg-white/90 text-gray-700 px-1.5 py-0.5 rounded-[6px] text-[11px] font-medium">
                      Video {idx + 1}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <MediaLightbox
        items={mediaItems}
        index={viewerIndex}
        onIndexChange={setViewerIndex}
        title={pit.name ? `${pit.name} media` : "Pit media"}
      />
    </div>
  );
}
