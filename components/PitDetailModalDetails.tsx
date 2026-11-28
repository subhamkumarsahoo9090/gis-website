import { useState, useEffect } from "react";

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
      {/* Specifications Grid */}
      <div className="grid grid-cols-4 gap-2">
        {[
          ["Depth", `${pit.depth || 0}m`],
          ["Road Offset", `${pit.roadoffset || 0}m`],
          ["Chainage", String(pit.chainageNumber || "N/A")],
          ["Roadside", pit.roadside || "N/A"],
        ].map(([label, value]) => (
          <div key={label} className="bg-white border border-[#e6e8ee] rounded-[6px] px-2 py-2 min-w-0">
            <p className="text-[11px] text-gray-500 truncate">{label}</p>
            <p className="text-sm font-semibold text-gray-900 truncate">{value}</p>
          </div>
        ))}
      </div>

      {/* Detailed Info */}
      <div className="grid grid-cols-1 gap-4">
        <div className="space-y-4">
          <h3 className="font-bold text-lg text-gray-800">Location Details</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Coordinates</label>
              <div className="bg-[#f6f7f9] px-2.5 py-2 rounded-[6px] border border-[#e6e8ee] text-sm text-gray-800 flex items-center gap-4">
                <span className="min-w-0 truncate">Lat: {pit.latitude?.toFixed(6) || "N/A"}</span>
                <span className="min-w-0 truncate">Lng: {pit.longitude?.toFixed(6) || "N/A"}</span>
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
                <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 rounded-lg border border-gray-200 animate-pulse">
                  <div className="space-y-3">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                    <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                  </div>
                </div>
              ) : blockInfo ? (
                <div className="bg-white border border-[#e6e8ee] rounded-[6px] overflow-hidden">
                  {[
                    ["Block code", pit.blockcode || "N/A"],
                    ["Region", blockInfo.region?.name || "N/A"],
                    ["Province", blockInfo.province?.name || "N/A"],
                    ["Block", blockInfo.block?.name || "N/A"],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between gap-3 px-2.5 py-1.5 border-b border-[#eef0f3] last:border-0">
                      <span className="text-[11px] text-gray-500 shrink-0">{label}</span>
                      <span className="text-xs font-medium text-gray-900 text-right break-all">{value}</span>
                    </div>
                  ))}

                  {/* Additional Block Info */}
                  {blockInfo.block?.description && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">Description</div>
                      <p className="text-sm text-gray-600">{blockInfo.block.description}</p>
                    </div>
                  )}
                </div>
              ) : pit.blockcode ? (
                <div className="bg-gradient-to-r from-yellow-50 to-orange-50 p-4 rounded-lg border border-yellow-200">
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
                <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 rounded-lg border border-gray-200">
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
          <h3 className="font-bold text-lg text-gray-800">Features</h3>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="min-w-0 p-2.5 bg-white rounded-[6px] border border-[#e6e8ee]">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-medium text-gray-800 truncate">Man Hole</span>
                  <span className="shrink-0 px-1.5 py-0.5 rounded-[6px] text-[11px] font-semibold bg-[#f6f7f9] text-gray-700 border border-[#e6e8ee]">
                    {pit.isManHole ? "Active" : "Inactive"}
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 mt-1">Access point for maintenance</p>
              </div>
              <div className="min-w-0 p-2.5 bg-white rounded-[6px] border border-[#e6e8ee]">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-medium text-gray-800 truncate">Coupler</span>
                  <span className="shrink-0 px-1.5 py-0.5 rounded-[6px] text-[11px] font-semibold bg-[#f6f7f9] text-gray-700 border border-[#e6e8ee]">
                    {pit.isCoupler ? "Active" : "Inactive"}
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 mt-1">Connection point for cables</p>
              </div>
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
                                  <label className="block text-xs font-medium text-gray-600 mb-1">Latitude</label>
                                  <input
                                    type="number"
                                    step="0.000001"
                                    value={editedLandmark.latitude ?? landmark.latitude ?? ''}
                                    onChange={(e) => setEditedLandmark((prev) => ({ ...prev, latitude: parseFloat(e.target.value) || undefined }))}
                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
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
                                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                                    placeholder="Longitude"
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
        </div>
      </div>

      {/* Upload Media Section */}
      <div className="space-y-4">
        <h3 className="font-bold text-lg text-gray-800">Upload Media</h3>
        <div className="grid grid-cols-2 gap-2">
          <div className="min-w-0">
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Upload Images
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageUpload}
              className="w-full text-xs border border-[#e6e8ee] rounded-[6px] file:mr-2 file:border-0 file:bg-[#f6f7f9] file:px-2 file:py-1.5 file:text-xs file:text-gray-700"
            />
          </div>
          <div className="min-w-0">
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Upload Videos
            </label>
            <input
              type="file"
              accept="video/*"
              multiple
              onChange={handleVideoUpload}
              className="w-full text-xs border border-[#e6e8ee] rounded-[6px] file:mr-2 file:border-0 file:bg-[#f6f7f9] file:px-2 file:py-1.5 file:text-xs file:text-gray-700"
            />
          </div>
        </div>
        {(newImages.length > 0 || newVideos.length > 0) && (
          <div className="flex gap-4">
            <button
              onClick={handleUploadMedia}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl"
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
              <div className="space-y-4">
                {/* Main Image */}
                {/* Thumbnails */}
                {pit.images.length > 1 && (
                  <div className="flex space-x-2 overflow-x-auto pb-2">
                    {pit.images.map((img: string, idx: number) => (
                      <button
                        key={idx}
                        onClick={() => setActiveImageIndex(idx)}
                        className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${activeImageIndex === idx ? 'border-purple-600 ring-2 ring-purple-300 ring-offset-2' : 'border-gray-200 hover:border-purple-400'}`}
                      >
                        <img
                          src={img}
                          alt={`Thumb ${idx + 1}`}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.src = 'https://via.placeholder.com/100?text=Image';
                          }}
                        />
                      </button>
                    ))}
                  </div>
                )}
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
              <div className="grid grid-cols-1 gap-3">
                {pit.videos.map((video: any, idx: number) => (
                  <div key={idx} className="relative rounded-xl overflow-hidden border border-gray-200">
                    <video
                      src={video}
                      controls
                      className="w-full h-48 object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                    <div className="absolute top-2 right-2 bg-black/60 text-white px-2 py-1 rounded text-xs backdrop-blur-sm">
                      Video {idx + 1}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
