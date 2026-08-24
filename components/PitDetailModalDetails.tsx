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
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-xl border border-purple-200">
          <p className="text-sm text-purple-700 font-semibold mb-1">Depth</p>
          <p className="text-2xl font-bold text-gray-900">{pit.depth || 0}m</p>
        </div>
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
          <p className="text-sm text-blue-700 font-semibold mb-1">Road Offset</p>
          <p className="text-2xl font-bold text-gray-900">{pit.roadoffset || 0}m</p>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border border-green-200">
          <p className="text-sm text-green-700 font-semibold mb-1">Chainage</p>
          <p className="text-2xl font-bold text-gray-900">{pit.chainageNumber || 'N/A'}</p>
        </div>
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-xl border border-orange-200">
          <p className="text-sm text-orange-700 font-semibold mb-1">Roadside</p>
          <p className="text-2xl font-bold text-gray-900">{pit.roadside || 'N/A'}</p>
        </div>
      </div>

      {/* Detailed Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h3 className="font-bold text-lg text-gray-800">Location Details</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Coordinates</label>
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-3 rounded-lg border border-gray-200">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-red-500"></div>
                  <span className="font-mono text-sm text-gray-700">
                    Lat: {pit.latitude?.toFixed(6) || 'N/A'}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                  <span className="font-mono text-sm text-gray-700">
                    Lng: {pit.longitude?.toFixed(6) || 'N/A'}
                  </span>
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
                <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 rounded-lg border border-gray-200 animate-pulse">
                  <div className="space-y-3">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                    <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                  </div>
                </div>
              ) : blockInfo ? (
                <div className="bg-gradient-to-br from-indigo-50 to-purple-50 p-4 rounded-xl border border-indigo-200 shadow-sm">
                  {/* Block Code Badge */}
                  <div className="mb-3">
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-full text-sm font-semibold">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Block Code: {pit.blockcode}
                    </div>
                  </div>

                  {/* Hierarchy Visualization */}
                  <div className="space-y-4">
                    {/* Region Level */}
                    <div className="flex items-center gap-3">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Region</div>
                        <div className="font-semibold text-gray-800">{blockInfo.region?.name || 'N/A'}</div>
                      </div>
                    </div>

                    {/* Connector Line */}
                    <div className="ml-4 pl-3 border-l-2 border-dashed border-gray-300 h-4"></div>

                    {/* Province Level */}
                    <div className="flex items-center gap-3">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Province</div>
                        <div className="font-semibold text-gray-800">{blockInfo.province?.name || 'N/A'}</div>
                      </div>
                    </div>

                    {/* Connector Line */}
                    <div className="ml-4 pl-3 border-l-2 border-dashed border-gray-300 h-4"></div>

                    {/* Block Level */}
                    <div className="flex items-center gap-3">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Block</div>
                        <div className="font-semibold text-gray-800">{blockInfo.block?.name || 'N/A'}</div>
                      </div>
                    </div>
                  </div>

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
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl border border-gray-200 hover:border-gray-300 transition-colors">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${pit.isManHole ? 'bg-green-100 text-green-600' : 'bg-gray-200 text-gray-600'}`}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
                <div>
                  <span className="font-medium text-gray-800">Man Hole</span>
                  <p className="text-sm text-gray-500">Access point for maintenance</p>
                </div>
              </div>
              <span className={`px-4 py-2 rounded-full text-sm font-semibold ${pit.isManHole ? 'bg-green-100 text-green-800 border border-green-200' : 'bg-gray-200 text-gray-800 border border-gray-300'}`}>
                {pit.isManHole ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl border border-gray-200 hover:border-gray-300 transition-colors">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${pit.isCoupler ? 'bg-blue-100 text-blue-600' : 'bg-gray-200 text-gray-600'}`}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div>
                  <span className="font-medium text-gray-800">Coupler</span>
                  <p className="text-sm text-gray-500">Connection point for cables</p>
                </div>
              </div>
              <span className={`px-4 py-2 rounded-full text-sm font-semibold ${pit.isCoupler ? 'bg-blue-100 text-blue-800 border border-blue-200' : 'bg-gray-200 text-gray-800 border border-gray-300'}`}>
                {pit.isCoupler ? 'Active' : 'Inactive'}
              </span>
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
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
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
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
