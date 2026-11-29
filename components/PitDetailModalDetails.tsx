import { useState, useEffect, useMemo } from "react";
import { Maximize2, Play } from "lucide-react";
import { MediaItem, MediaLightbox } from "./MediaLightbox";
import { StoredRecord } from "./StoredRecord";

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

const SPEC_ITEMS: {
  label: string;
  getValue: (pit: any) => string;
  icon: string;
  accent: { bar: string; icon: string };
}[] = [
  {
    label: "Depth",
    getValue: (pit) => `${pit.depth || 0}m`,
    icon: "M19 14l-7 7m0 0l-7-7m7 7V3",
    accent: { bar: "from-violet-500 to-indigo-500", icon: "bg-violet-100 text-violet-600" },
  },
  {
    label: "Road Offset",
    getValue: (pit) => `${pit.roadoffset || 0}m`,
    icon: "M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4",
    accent: { bar: "from-sky-500 to-cyan-400", icon: "bg-sky-100 text-sky-600" },
  },
  {
    label: "Chainage",
    getValue: (pit) => String(pit.chainageNumber || "N/A"),
    icon: "M7 20l4-16m2 16l4-16M6 9h14M4 15h14",
    accent: { bar: "from-amber-500 to-orange-400", icon: "bg-amber-100 text-amber-600" },
  },
  {
    label: "Roadside",
    getValue: (pit) => pit.roadside || "N/A",
    icon: "M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7",
    accent: { bar: "from-emerald-500 to-teal-400", icon: "bg-emerald-100 text-emerald-600" },
  },
];

function SectionTitle({ title }: { title: string }) {
  return (
    <h3 className="flex items-center gap-2 font-bold text-lg text-gray-800">
      <span className="w-1 h-5 rounded-full bg-gradient-to-b from-[#6B5FCF] to-sky-400" />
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
  const mediaItems = useMemo<MediaItem[]>(
    () => [
      ...(pit.images || []).map((src: string) => ({ type: "image" as const, src })),
      ...(pit.videos || []).map((src: string) => ({ type: "video" as const, src })),
    ],
    [pit.images, pit.videos]
  );
  const [editingLandmarkIndex, setEditingLandmarkIndex] = useState<number | null>(null);
  const [editedLandmark, setEditedLandmark] = useState<Partial<Landmark>>({});
  const [newLandmarkImage, setNewLandmarkImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [blockCodeCopied, setBlockCodeCopied] = useState(false);

  const handleCopyBlockCode = async () => {
    try {
      await navigator.clipboard.writeText(pit.blockcode);
      setBlockCodeCopied(true);
      setTimeout(() => setBlockCodeCopied(false), 1500);
    } catch {
      setBlockCodeCopied(false);
    }
  };

  const hasCoords = pit.latitude != null && pit.longitude != null;

  const handleCopyCoords = async () => {
    try {
      await navigator.clipboard.writeText(`${pit.latitude}, ${pit.longitude}`);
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
    <div className="space-y-6">
      <StoredRecord data={pit} />
      {/* Specifications Grid */}
      <div className="grid grid-cols-4 gap-2">
        {SPEC_ITEMS.map(({ label, getValue, icon, accent }) => (
          <div
            key={label}
            className="group relative bg-white border border-[#e6e8ee] rounded-[6px] px-2.5 py-2.5 min-w-0 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${accent.bar}`} />
            <div className="flex items-center gap-1.5">
              <span className={`shrink-0 w-6 h-6 rounded-[6px] flex items-center justify-center ${accent.icon}`}>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={icon} />
                </svg>
              </span>
              <p className="text-[11px] text-gray-500 truncate">{label}</p>
            </div>
            <p className="text-base font-bold text-gray-900 truncate mt-1.5">{getValue(pit)}</p>
          </div>
        ))}
      </div>

      {/* Detailed Info */}
      <div className="grid grid-cols-1 gap-4">
        <div className="space-y-4">
          <SectionTitle title="Location Details" />
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Coordinates</label>
              <div className="relative overflow-hidden rounded-[6px] border border-[#e6e8ee] bg-[linear-gradient(135deg,#f5f3ff_0%,#eef2ff_50%,#f0f9ff_100%)] px-3 py-2.5">
                <div
                  className="absolute inset-0 opacity-40 pointer-events-none"
                  style={{
                    backgroundImage:
                      "linear-gradient(#e0e7ff 1px, transparent 1px), linear-gradient(90deg, #e0e7ff 1px, transparent 1px)",
                    backgroundSize: "16px 16px",
                  }}
                />
                <div className="relative flex items-center gap-3">
                  <span className="relative flex shrink-0 w-3 h-3">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-[#6B5FCF] opacity-60 animate-ping" />
                    <span className="relative inline-flex w-3 h-3 rounded-full bg-[#6B5FCF] border-2 border-white" />
                  </span>
                  <div className="flex-1 min-w-0 flex items-center gap-4 font-mono text-sm text-gray-800">
                    <span className="min-w-0 truncate"><span className="text-gray-500">Lat</span> {pit.latitude?.toFixed(6) || "N/A"}</span>
                    <span className="min-w-0 truncate"><span className="text-gray-500">Lng</span> {pit.longitude?.toFixed(6) || "N/A"}</span>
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
                        href={`https://www.google.com/maps?q=${pit.latitude},${pit.longitude}`}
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

            {/* Enhanced Block Code UI */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  Block Information
                </div>
              </label>

              {isLoadingBlock ? (
                <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 rounded-[6px] border border-gray-200 animate-pulse">
                  <div className="space-y-3">
                    <div className="h-4 bg-gray-200 rounded-[6px] w-3/4"></div>
                    <div className="h-4 bg-gray-200 rounded-[6px] w-1/2"></div>
                    <div className="h-4 bg-gray-200 rounded-[6px] w-2/3"></div>
                  </div>
                </div>
              ) : blockInfo ? (
                <div className="bg-white border border-[#e6e8ee] rounded-[6px] overflow-hidden">
                  <div className="relative px-3 py-3 bg-gradient-to-r from-[#faf9ff] to-[#f5f7ff] border-b border-[#eef0f3] overflow-hidden">
                    <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-[#6B5FCF]/5" />
                    <div className="absolute right-10 -bottom-8 w-16 h-16 rounded-full bg-[#6B5FCF]/5" />
                    <p className="relative text-[10px] uppercase tracking-wider text-[#6B5FCF] font-semibold">Assigned Block</p>
                    <p className="relative text-base font-bold text-gray-900 mt-0.5 truncate">{blockInfo.block?.name || "N/A"}</p>
                    <div className="relative mt-2 flex items-center gap-2">
                      <span className="min-w-0 truncate px-2 py-0.5 rounded-[6px] bg-white border border-[#e6e8ee] font-mono text-[11px] text-gray-700">
                        {pit.blockcode || "N/A"}
                      </span>
                      {pit.blockcode && (
                        <button
                          type="button"
                          onClick={handleCopyBlockCode}
                          className="shrink-0 h-6 px-2 rounded-[6px] bg-white border border-[#e6e8ee] text-[#6B5FCF] text-[11px] font-semibold hover:bg-[#f5f3ff] hover:border-[#6B5FCF]/40 transition-colors"
                        >
                          {blockCodeCopied ? "Copied" : "Copy"}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 divide-x divide-[#eef0f3]">
                    {[
                      ["State", blockInfo.region?.name || "N/A", "bg-violet-500"],
                      ["District", blockInfo.province?.name || "N/A", "bg-sky-500"],
                    ].map(([label, value, dot]) => (
                      <div key={label} className="px-3 py-2.5 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
                          <span className="text-[11px] text-gray-500">{label}</span>
                        </div>
                        <p className="text-sm font-semibold text-gray-900 mt-0.5 truncate">{value}</p>
                      </div>
                    ))}
                  </div>

                  {blockInfo.block?.description && (
                    <div className="px-3 py-2.5 border-t border-[#eef0f3] bg-[#fafbfc]">
                      <div className="text-[11px] text-gray-500 font-semibold mb-0.5">Description</div>
                      <p className="text-xs text-gray-600">{blockInfo.block.description}</p>
                    </div>
                  )}
                </div>
              ) : pit.blockcode ? (
                <div className="bg-gradient-to-r from-yellow-50 to-orange-50 p-4 rounded-[6px] border border-yellow-200">
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0">
                      <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.998-.833-2.732 0L4.282 16.5c-.77.833.192 2.5 1.732 2.5z" />
                      </svg>
                    </div>
                    <div>
                      <div className="font-semibold text-gray-800">Block Information Unavailable</div>
                      <div className="text-sm text-gray-600 mt-1">
                        Block code <span className="font-mono font-semibold">{pit.blockcode}</span> found but details couldn't be loaded
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 rounded-[6px] border border-gray-200">
                  <div className="flex items-center gap-3">
                    <div className="flex-shrink-0">
                      <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <div>
                      <div className="font-semibold text-gray-800">No Block Assigned</div>
                      <div className="text-sm text-gray-600 mt-1">This pit is not assigned to any block</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <SectionTitle title="Features" />
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {[
                {
                  name: "Man Hole",
                  description: "Access point for maintenance",
                  active: !!pit.isManHole,
                  icon: "M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4",
                },
                {
                  name: "Coupler",
                  description: "Connection point for cables",
                  active: !!pit.isCoupler,
                  icon: "M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1",
                },
              ].map((feature) => (
                <div
                  key={feature.name}
                  className={`min-w-0 p-3 rounded-[6px] border transition-all duration-200 hover:shadow-md ${
                    feature.active
                      ? "bg-gradient-to-br from-emerald-50 to-white border-emerald-200"
                      : "bg-white border-[#e6e8ee]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`shrink-0 w-7 h-7 rounded-[6px] flex items-center justify-center ${
                          feature.active ? "bg-emerald-500 text-white" : "bg-gray-100 text-gray-400"
                        }`}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={feature.icon} />
                        </svg>
                      </span>
                      <span className="text-sm font-semibold text-gray-800 truncate">{feature.name}</span>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[11px] font-semibold ${
                        feature.active ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${feature.active ? "bg-emerald-500" : "bg-gray-400"}`} />
                      {feature.active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 mt-2">{feature.description}</p>
                </div>
              ))}
            </div>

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
                                  <label className="block text-xs font-medium text-gray-600 mb-1">Latitude</label>
                                  <input
                                    type="number"
                                    step="0.000001"
                                    value={editedLandmark.latitude ?? landmark.latitude ?? ''}
                                    onChange={(e) => setEditedLandmark((prev) => ({ ...prev, latitude: parseFloat(e.target.value) || undefined }))}
                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[6px] focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                                    placeholder="Latitude"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-gray-600 mb-1">Longitude</label>
                                  <input
                                    type="number"
                                    step="0.000001"
                                    value={editedLandmark.longitude ?? landmark.longitude ?? ''}
                                    onChange={(e) => setEditedLandmark((prev) => ({ ...prev, longitude: parseFloat(e.target.value) || undefined }))}
                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-[6px] focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                                    placeholder="Longitude"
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
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                      <span className="w-2 h-2 rounded-full bg-red-500 flex-shrink-0"></span>
                                      <span className="font-mono text-sm text-gray-700">
                                        Lat: {displayLandmark.latitude?.toFixed(6) ?? 'N/A'}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className="w-2 h-2 rounded-full bg-blue-500 flex-shrink-0"></span>
                                      <span className="font-mono text-sm text-gray-700">
                                        Lng: {displayLandmark.longitude?.toFixed(6) ?? 'N/A'}
                                      </span>
                                    </div>
                                  </div>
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
      {(pit.images?.length > 0 || pit.videos?.length > 0) && (
        <div className="space-y-6">
          {/* Images */}
          {pit.images?.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                </svg>
                Images ({pit.images.length})
              </h3>
              <div className="grid grid-cols-4 gap-2">
                {pit.images.map((img: string, idx: number) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActiveImageIndex(idx);
                      setViewerIndex(idx);
                    }}
                    title="Click to view"
                    className="group relative aspect-square rounded-[6px] overflow-hidden border border-gray-200 hover:border-[#6B5FCF] transition-colors"
                  >
                    <img
                      src={img}
                      alt={`Pit image ${idx + 1}`}
                      className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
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
          {pit.videos?.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                </svg>
                Videos ({pit.videos.length})
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {pit.videos.map((video: any, idx: number) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setViewerIndex((pit.images?.length || 0) + idx)}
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
