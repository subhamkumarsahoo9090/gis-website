"use client";

interface PitCoordinateDetailModalDetailsProps {
  pitCoordinate: any;
  activeImageIndex: number;
  setActiveImageIndex: React.Dispatch<React.SetStateAction<number>>;
  trenchInfo: any;
  isLoadingTrench: boolean;
  newImages: File[];
  newVideos: File[];
  handleImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleVideoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleUploadMedia: () => void;
}

export function PitCoordinateDetailModalDetails({
  pitCoordinate,
  activeImageIndex,
  setActiveImageIndex,
  trenchInfo,
  isLoadingTrench,
  newImages,
  newVideos,
  handleImageUpload,
  handleVideoUpload,
  handleUploadMedia,
}: PitCoordinateDetailModalDetailsProps) {
  return (
    <div className="space-y-6">
      {/* Specifications Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 p-4 rounded-xl border border-emerald-200">
          <p className="text-sm text-emerald-700 font-semibold mb-1">Depth</p>
          <p className="text-2xl font-bold text-gray-900">{pitCoordinate.depth || 0}m</p>
        </div>
        <div className="bg-gradient-to-br from-teal-50 to-teal-100 p-4 rounded-xl border border-teal-200">
          <p className="text-sm text-teal-700 font-semibold mb-1">Road Offset</p>
          <p className="text-2xl font-bold text-gray-900">{pitCoordinate.roadoffset || 0}m</p>
        </div>
        <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 p-4 rounded-xl border border-cyan-200">
          <p className="text-sm text-cyan-700 font-semibold mb-1">Latitude</p>
          <p className="text-2xl font-bold text-gray-900">{pitCoordinate.latitude?.toFixed(6) || 'N/A'}</p>
        </div>
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
          <p className="text-sm text-blue-700 font-semibold mb-1">Longitude</p>
          <p className="text-2xl font-bold text-gray-900">{pitCoordinate.longitude?.toFixed(6) || 'N/A'}</p>
        </div>
      </div>

      {/* Detailed Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Column - Location & Trench Info */}
        <div className="space-y-4">
          <h3 className="font-bold text-lg text-gray-800">Location Details</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Coordinates</label>
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-3 rounded-lg border border-gray-200">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-red-500"></div>
                  <span className="font-mono text-sm text-gray-700">
                    Lat: {pitCoordinate.latitude?.toFixed(6) || 'N/A'}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                  <span className="font-mono text-sm text-gray-700">
                    Lng: {pitCoordinate.longitude?.toFixed(6) || 'N/A'}
                  </span>
                </div>
              </div>
            </div>

            {/* Trench Information */}
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  Trench Information
                </div>
              </label>

              {isLoadingTrench ? (
                <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 rounded-lg border border-gray-200 animate-pulse">
                  <div className="space-y-3">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                    <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                  </div>
                </div>
              ) : trenchInfo ? (
                <div className="bg-gradient-to-br from-emerald-50 to-teal-50 p-4 rounded-xl border border-emerald-200 shadow-sm">
                  {/* Trench Name Badge */}
                  <div className="mb-3">
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-full text-sm font-semibold">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Trench Name: {trenchInfo.name}
                    </div>
                  </div>

                  {/* Trench Details */}
                  {/* <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Type</div>
                        <div className="font-semibold text-gray-800">{trenchInfo.trenchType || 'N/A'}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Service Type</div>
                        <div className="font-semibold text-gray-800">{trenchInfo.trenchServiceType || 'N/A'}</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Length</div>
                        <div className="font-semibold text-gray-800">{trenchInfo.trenchLength || 0}m</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Ducts</div>
                        <div className="font-semibold text-gray-800">{trenchInfo.numberOfDucts || 0}</div>
                      </div>
                    </div>

                    {trenchInfo.strataType && (
                      <div>
                        <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Strata Type</div>
                        <div className="font-semibold text-gray-800">{trenchInfo.strataType}</div>
                      </div>
                    )}
                  </div> */}

                  {/* Ownership Info */}
                  {trenchInfo.ownershipType && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">Ownership</div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          trenchInfo.ownershipType === 'Govt' 
                            ? 'bg-green-100 text-green-800 border border-green-200'
                            : 'bg-blue-100 text-blue-800 border border-blue-200'
                        }`}>
                          {trenchInfo.ownershipType}
                        </span>
                        {trenchInfo.isAcquire && (
                          <span className="px-2 py-1 rounded-full text-xs font-semibold bg-orange-100 text-orange-800 border border-orange-200">
                            Acquired
                          </span>
                        )}
                      </div>
                    </div>
                  )}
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
                      <div className="font-semibold text-gray-800">No Trench Assigned</div>
                      <div className="text-sm text-gray-600 mt-1">This coordinate is not assigned to any trench</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Additional Info */}
        <div className="space-y-4">
          <h3 className="font-bold text-lg text-gray-800">Additional Information</h3>
          <div className="space-y-3">
            {/* Roadside Information */}
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 rounded-xl border border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    pitCoordinate.roadside === 'RHS' 
                      ? 'bg-blue-100 text-blue-600' 
                      : 'bg-orange-100 text-orange-600'
                  }`}>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  </div>
                  <div>
                    <span className="font-medium text-gray-800">Roadside Position</span>
                    <p className="text-sm text-gray-500">Location relative to road</p>
                  </div>
                </div>
                <span className={`px-4 py-2 rounded-full text-sm font-semibold ${
                  pitCoordinate.roadside === 'RHS' 
                    ? 'bg-blue-100 text-blue-800 border border-blue-200'
                    : 'bg-orange-100 text-orange-800 border border-orange-200'
                }`}>
                  {pitCoordinate.roadside || 'Not Set'}
                </span>
              </div>
            </div>

            {/* Creator Information */}
            {pitCoordinate.createdBy && (
              <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-xl border border-purple-200">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-gray-800">Created By</h4>
                  <span className="text-xs text-gray-500">
                    {new Date(pitCoordinate.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center text-white font-semibold">
                    {pitCoordinate.createdBy.name?.charAt(0) || 'U'}
                  </div>
                  <div>
                    <div className="font-semibold text-gray-800">{pitCoordinate.createdBy.name}</div>
                    <div className="text-sm text-gray-600">{pitCoordinate.createdBy.email}</div>
                    <div className="text-xs text-gray-500 mt-1">
                      Role: <span className="font-semibold">{pitCoordinate.createdBy.role}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Coordinate Connections */}
            {(pitCoordinate.prevCoordinate || pitCoordinate.nextCoordinate) && (
              <div className="bg-gradient-to-r from-indigo-50 to-violet-50 p-4 rounded-xl border border-indigo-200">
                <h4 className="font-semibold text-gray-800 mb-3">Coordinate Connections</h4>
                <div className="space-y-2">
                  {pitCoordinate.prevCoordinate && (
                    <div className="flex items-center gap-2 text-sm">
                      <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                      <span className="text-gray-600">Previous:</span>
                      <span className="font-semibold text-gray-800">{pitCoordinate.prevCoordinate.name}</span>
                    </div>
                  )}
                  {pitCoordinate.nextCoordinate && (
                    <div className="flex items-center gap-2 text-sm">
                      <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                      <span className="text-gray-600">Next:</span>
                      <span className="font-semibold text-gray-800">{pitCoordinate.nextCoordinate.name}</span>
                    </div>
                  )}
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
              Upload Images (Min 5 required)
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageUpload}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-transparent"
            />
            {newImages.length > 0 && (
              <p className="text-sm text-gray-600 mt-1">
                Selected: {newImages.length} image(s)
              </p>
            )}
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
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:border-transparent"
            />
            {newVideos.length > 0 && (
              <p className="text-sm text-gray-600 mt-1">
                Selected: {newVideos.length} video(s)
              </p>
            )}
          </div>
        </div>
        {(newImages.length > 0 || newVideos.length > 0) && (
          <div className="flex gap-4">
            <button
              onClick={handleUploadMedia}
              className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg font-semibold hover:from-emerald-700 hover:to-teal-700 transition-all shadow-lg hover:shadow-xl"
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
      {(pitCoordinate.images?.length > 0 || pitCoordinate.videos?.length > 0) && (
        <div className="space-y-6">
          {/* Images */}
          {pitCoordinate.images?.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                </svg>
                Images ({pitCoordinate.images.length})
              </h3>
              <div className="space-y-4">
                {/* Main Image */}
                <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-100 aspect-video">
                  <img
                    src={pitCoordinate.images[activeImageIndex]}
                    alt={`Main view ${activeImageIndex + 1}`}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      e.currentTarget.src = 'https://via.placeholder.com/800x450?text=Image+Not+Found';
                    }}
                  />
                  <div className="absolute bottom-4 left-4 bg-black/60 text-white px-3 py-1 rounded-full text-sm backdrop-blur-sm">
                    {activeImageIndex + 1} / {pitCoordinate.images.length}
                  </div>
                </div>

                {/* Thumbnails */}
                {pitCoordinate.images.length > 1 && (
                  <div className="flex space-x-2 overflow-x-auto pb-2">
                    {pitCoordinate.images.map((img: string, idx: number) => (
                      <button
                        key={idx}
                        onClick={() => setActiveImageIndex(idx)}
                        className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${
                          activeImageIndex === idx 
                            ? 'border-emerald-600 ring-2 ring-emerald-300 ring-offset-2' 
                            : 'border-gray-200 hover:border-emerald-400'
                        }`}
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
          {pitCoordinate.videos?.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                </svg>
                Videos ({pitCoordinate.videos.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pitCoordinate.videos.map((video: string, idx: number) => (
                  <div key={idx} className="relative rounded-xl overflow-hidden border border-gray-200">
                    <video
                      src={video}
                      controls
                      className="w-full h-48 object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        const parent = e.currentTarget.parentElement;
                        if (parent) {
                          parent.innerHTML = `
                            <div class="w-full h-48 flex items-center justify-center bg-gray-100">
                              <div class="text-center">
                                <svg class="w-12 h-12 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <p class="text-sm text-gray-600">Video not available</p>
                              </div>
                            </div>
                          `;
                        }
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