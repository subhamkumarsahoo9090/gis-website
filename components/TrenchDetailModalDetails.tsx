import { useState } from "react";

interface TrenchDetailModalDetailsProps {
  trench: any;
  activeImageIndex: number;
  setActiveImageIndex: React.Dispatch<React.SetStateAction<number>>;
  newImages: File[];
  newVideos: File[];
  handleImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleVideoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleUploadMedia: () => void;
}

export function TrenchDetailModalDetails({
  trench,
  activeImageIndex,
  setActiveImageIndex,
  newImages,
  newVideos,
  handleImageUpload,
  handleVideoUpload,
  handleUploadMedia,
}: TrenchDetailModalDetailsProps) {
  return (
    <div className="space-y-6">
      {/* Specifications Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-xl border border-orange-200">
          <p className="text-sm text-orange-700 font-semibold mb-1">Height</p>
          <p className="text-2xl font-bold text-gray-900">{trench.trenchHeight || 0}m</p>
        </div>
        <div className="bg-gradient-to-br from-red-50 to-red-100 p-4 rounded-xl border border-red-200">
          <p className="text-sm text-red-700 font-semibold mb-1">Width</p>
          <p className="text-2xl font-bold text-gray-900">{trench.trenchWidth || 0}m</p>
        </div>
        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 p-4 rounded-xl border border-yellow-200">
          <p className="text-sm text-yellow-700 font-semibold mb-1">Length</p>
          <p className="text-2xl font-bold text-gray-900">{trench.trenchLength || 0}m</p>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border border-green-200">
          <p className="text-sm text-green-700 font-semibold mb-1">Ducts</p>
          <p className="text-2xl font-bold text-gray-900">{trench.numberOfDucts || 0}</p>
        </div>
      </div>

      {/* Detailed Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h3 className="font-bold text-lg text-gray-800">Trench Details</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Trench Type</label>
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-3 rounded-lg border border-gray-200">
                <span className="font-semibold text-gray-800">{trench.trenchType || 'N/A'}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Service Type</label>
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-3 rounded-lg border border-gray-200">
                <span className="font-semibold text-gray-800">{trench.trenchServiceType || 'N/A'}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Strata Type</label>
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-3 rounded-lg border border-gray-200">
                <span className="font-semibold text-gray-800">{trench.strataType || 'N/A'}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Ownership Type</label>
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-3 rounded-lg border border-gray-200">
                <span className="font-semibold text-gray-800">{trench.ownershipType || 'N/A'}</span>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Pincode</label>
              <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-3 rounded-lg border border-gray-200">
                <span className="font-semibold text-gray-800">{trench.pincode || 'N/A'}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="font-bold text-lg text-gray-800">Pit Information</h3>
          <div className="space-y-4">
            {/* Start Pit */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-xl border border-blue-200">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                  </svg>
                </div>
                <div>
                  <span className="font-semibold text-gray-800">Start Pit</span>
                  <p className="text-sm text-gray-600">{trench.startPit?.name || 'N/A'}</p>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Depth:</span>
                  <span className="font-medium">{trench.startPit?.depth || 0}m</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Roadside:</span>
                  <span className="font-medium">{trench.startPit?.roadside || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Chainage:</span>
                  <span className="font-medium">{trench.startPit?.chainageNumber || 'N/A'}</span>
                </div>
              </div>
            </div>

            {/* End Pit */}
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 rounded-xl border border-green-200">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                  </svg>
                </div>
                <div>
                  <span className="font-semibold text-gray-800">End Pit</span>
                  <p className="text-sm text-gray-600">{trench.endPit?.name || 'N/A'}</p>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Depth:</span>
                  <span className="font-medium">{trench.endPit?.depth || 0}m</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Roadside:</span>
                  <span className="font-medium">{trench.endPit?.roadside || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Chainage:</span>
                  <span className="font-medium">{trench.endPit?.chainageNumber || 'N/A'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Acquisition Details */}
      {trench.isAcquire && (
        <div className="space-y-4">
          <h3 className="font-bold text-lg text-gray-800">Acquisition Details</h3>
          <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-xl border border-purple-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <span className="font-semibold text-gray-800">Acquired From</span>
                <p className="text-sm text-gray-600">{trench.acquireFrom || 'N/A'}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Remarks */}
      {trench.remarks && (
        <div className="space-y-4">
          <h3 className="font-bold text-lg text-gray-800">Remarks</h3>
          <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 rounded-xl border border-gray-200">
            <p className="text-gray-700">{trench.remarks}</p>
          </div>
        </div>
      )}

      {/* Upload Media Section */}
      {/* <div className="space-y-4">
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
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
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
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
            />
          </div>
        </div>
        {(newImages.length > 0 || newVideos.length > 0) && (
          <div className="flex gap-4">
            <button
              onClick={handleUploadMedia}
              className="px-6 py-3 bg-gradient-to-r from-orange-600 to-red-600 text-white rounded-lg font-semibold hover:from-orange-700 hover:to-red-700 transition-all shadow-lg hover:shadow-xl"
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
      </div> */}

      {/* Media Section */}
      {(trench.startPit?.images?.length > 0 || trench.startPit?.videos?.length > 0 ||
        trench.endPit?.images?.length > 0 || trench.endPit?.videos?.length > 0) && (
        <div className="space-y-6">
          {/* Start Pit Media */}
          {(trench.startPit?.images?.length > 0 || trench.startPit?.videos?.length > 0) && (
            <div className="space-y-4">
              <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                </svg>
                Start Pit Media
              </h3>

              {/* Start Pit Images */}
              {trench.startPit.images?.length > 0 && (
                <div className="space-y-4">
                  <h4 className="font-semibold text-gray-700">Images ({trench.startPit.images.length})</h4>
                  {trench.startPit.images.length > 1 && (
                    <div className="flex space-x-2 overflow-x-auto pb-2">
                      {trench.startPit.images.map((img: string, idx: number) => (
                        <button
                          key={idx}
                          onClick={() => setActiveImageIndex(idx)}
                          className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${activeImageIndex === idx ? 'border-blue-600 ring-2 ring-blue-300 ring-offset-2' : 'border-gray-200 hover:border-blue-400'}`}
                        >
                          <img
                            src={img}
                            alt={`Start Pit Thumb ${idx + 1}`}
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
              )}

              {/* Start Pit Videos */}
              {trench.startPit.videos?.length > 0 && (
                <div className="space-y-4">
                  <h4 className="font-semibold text-gray-700">Videos ({trench.startPit.videos.length})</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {trench.startPit.videos.map((video: any, idx: number) => (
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
                          Start Pit Video {idx + 1}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* End Pit Media */}
          {(trench.endPit?.images?.length > 0 || trench.endPit?.videos?.length > 0) && (
            <div className="space-y-4">
              <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                </svg>
                End Pit Media
              </h3>

              {/* End Pit Images */}
              {trench.endPit.images?.length > 0 && (
                <div className="space-y-4">
                  <h4 className="font-semibold text-gray-700">Images ({trench.endPit.images.length})</h4>
                  {trench.endPit.images.length > 1 && (
                    <div className="flex space-x-2 overflow-x-auto pb-2">
                      {trench.endPit.images.map((img: string, idx: number) => (
                        <button
                          key={idx}
                          onClick={() => setActiveImageIndex(idx)}
                          className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${activeImageIndex === idx ? 'border-green-600 ring-2 ring-green-300 ring-offset-2' : 'border-gray-200 hover:border-green-400'}`}
                        >
                          <img
                            src={img}
                            alt={`End Pit Thumb ${idx + 1}`}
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
              )}

              {/* End Pit Videos */}
              {trench.endPit.videos?.length > 0 && (
                <div className="space-y-4">
                  <h4 className="font-semibold text-gray-700">Videos ({trench.endPit.videos.length})</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {trench.endPit.videos.map((video: any, idx: number) => (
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
                          End Pit Video {idx + 1}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}
        </div>
      )}
    </div>
  );
}
