"use client";

interface CouplerDetailModalDetailsProps {
  coupler: any;
  activeImageIndex: number;
  setActiveImageIndex: React.Dispatch<React.SetStateAction<number>>;
  newImages: File[];
  newVideos: File[];
  handleImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleVideoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleUploadMedia: () => void;
}

export function CouplerDetailModalDetails({
  coupler,
  activeImageIndex,
  setActiveImageIndex,
  newImages,
  newVideos,
  handleImageUpload,
  handleVideoUpload,
  handleUploadMedia,
}: CouplerDetailModalDetailsProps) {
  return (
    <div className="space-y-6">
      {/* Specifications Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-amber-50 to-amber-100 p-4 rounded-xl border border-amber-200">
          <p className="text-sm text-amber-700 font-semibold mb-1">Depth</p>
          <p className="text-2xl font-bold text-gray-900">{coupler.depth || 0}m</p>
        </div>
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-xl border border-orange-200">
          <p className="text-sm text-orange-700 font-semibold mb-1">Center Line Distance</p>
          <p className="text-2xl font-bold text-gray-900">{coupler.centerLineDistance || 0}m</p>
        </div>
        <div className="bg-gradient-to-br from-red-50 to-red-100 p-4 rounded-xl border border-red-200">
          <p className="text-sm text-red-700 font-semibold mb-1">Make & Size</p>
          <p className="text-2xl font-bold text-gray-900">{coupler.makeAndSize || 'N/A'}</p>
        </div>
        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 p-4 rounded-xl border border-yellow-200">
          <p className="text-sm text-yellow-700 font-semibold mb-1">Roadside</p>
          <p className="text-2xl font-bold text-gray-900">{coupler.roadside || 'N/A'}</p>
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
                    Lat: {coupler.pit?.latitude?.toFixed(6) || 'N/A'}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                  <span className="font-mono text-sm text-gray-700">
                    Lng: {coupler.pit?.longitude?.toFixed(6) || 'N/A'}
                  </span>
                </div>
              </div>
            </div>
            
            {/* Pit Info */}
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl border border-gray-200 hover:border-gray-300 transition-colors">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${coupler.pit?.name ? 'bg-amber-100 text-amber-600' : 'bg-gray-200 text-gray-600'}`}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
                <div>
                  <span className="font-medium text-gray-800">Pit Name</span>
                  <p className="text-sm text-gray-500">Associated pit</p>
                </div>
              </div>
              <span className={`px-4 py-2 rounded-full text-sm font-semibold ${coupler.pit?.name ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-gray-200 text-gray-800 border border-gray-300'}`}>
                {coupler.pit?.name || 'N/A'}
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="font-bold text-lg text-gray-800">Coupler Details</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl border border-gray-200 hover:border-gray-300 transition-colors">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${coupler.couplerType ? 'bg-red-100 text-red-600' : 'bg-gray-200 text-gray-600'}`}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z" />
                  </svg>
                </div>
                <div>
                  <span className="font-medium text-gray-800">Coupler Type</span>
                  <p className="text-sm text-gray-500">Type of coupler</p>
                </div>
              </div>
              <span className={`px-4 py-2 rounded-full text-sm font-semibold ${coupler.couplerType ? 'bg-red-100 text-red-800 border border-red-200' : 'bg-gray-200 text-gray-800 border border-gray-300'}`}>
                {coupler.couplerType || 'N/A'}
              </span>
            </div>
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl border border-gray-200 hover:border-gray-300 transition-colors">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${coupler.nearestLandmark ? 'bg-blue-100 text-blue-600' : 'bg-gray-200 text-gray-600'}`}>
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
              <span className={`px-4 py-2 rounded-full text-sm font-semibold ${coupler.nearestLandmark ? 'bg-blue-100 text-blue-800 border border-blue-200' : 'bg-gray-200 text-gray-800 border border-gray-300'}`}>
                {coupler.nearestLandmark || 'N/A'}
              </span>
            </div>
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
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-600 focus:border-transparent"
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
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-600 focus:border-transparent"
            />
          </div>
        </div>
        {(newImages.length > 0 || newVideos.length > 0) && (
          <div className="flex gap-4">
            <button
              onClick={handleUploadMedia}
              className="px-6 py-3 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg font-semibold hover:from-amber-700 hover:to-orange-700 transition-all shadow-lg hover:shadow-xl"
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
      {(coupler.images?.length > 0 || coupler.videos?.length > 0) && (
        <div className="space-y-6">
          {/* Images */}
          {coupler.images?.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                </svg>
                Images ({coupler.images.length})
              </h3>
              <div className="space-y-4">
                {/* Main Image */}
                <div className="relative rounded-xl overflow-hidden border border-gray-300 bg-gray-100 aspect-video">
                  <img
                    src={coupler.images[activeImageIndex]}
                    alt={`Main ${activeImageIndex + 1}`}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      e.currentTarget.src = 'https://via.placeholder.com/800x450?text=Image+Not+Found';
                    }}
                  />
                  <div className="absolute bottom-4 right-4 bg-black/60 text-white px-3 py-1 rounded-full text-sm backdrop-blur-sm">
                    {activeImageIndex + 1} / {coupler.images.length}
                  </div>
                </div>
                
                {/* Thumbnails */}
                {coupler.images.length > 1 && (
                  <div className="flex space-x-2 overflow-x-auto pb-2">
                    {coupler.images.map((img: string, idx: number) => (
                      <button
                        key={idx}
                        onClick={() => setActiveImageIndex(idx)}
                        className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${activeImageIndex === idx ? 'border-amber-600 ring-2 ring-amber-300 ring-offset-2' : 'border-gray-200 hover:border-amber-400'}`}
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
          {coupler.videos?.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                </svg>
                Videos ({coupler.videos.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {coupler.videos.map((video: any, idx: number) => (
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

export default CouplerDetailModalDetails;