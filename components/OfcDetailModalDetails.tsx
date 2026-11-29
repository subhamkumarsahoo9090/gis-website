import { useState } from "react";
import { MediaGallery } from "./MediaGallery";
import { StoredRecord } from "./StoredRecord";

interface OfcDetailModalDetailsProps {
  ofc: any;
}

export function OfcDetailModalDetails({
  ofc,
}: OfcDetailModalDetailsProps) {
  return (
    <div className="space-y-6">
      {/* Specifications Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
          <p className="text-sm text-blue-700 font-semibold mb-1">Make & Size</p>
          <p className="text-2xl font-bold text-gray-900">{ofc.makeAndSize || 'N/A'}</p>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border border-green-200">
          <p className="text-sm text-green-700 font-semibold mb-1">Type of OFC</p>
          <p className="text-2xl font-bold text-gray-900">{ofc.typeOfOFC || 'N/A'}</p>
        </div>
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-xl border border-purple-200">
          <p className="text-sm text-purple-700 font-semibold mb-1">Length Used</p>
          <p className="text-2xl font-bold text-gray-900">{ofc.lengthOfOfcUsed || 0}m</p>
        </div>
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-xl border border-orange-200">
          <p className="text-sm text-orange-700 font-semibold mb-1">Drum ID</p>
          <p className="text-2xl font-bold text-gray-900">{ofc.drumId || 'N/A'}</p>
        </div>
      </div>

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
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-red-500"></div>
                  <span className="font-mono text-sm text-gray-700">
                    Lat: {ofc.startManholePit?.latitude?.toFixed(6) || 'N/A'}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                  <span className="font-mono text-sm text-gray-700">
                    Lng: {ofc.startManholePit?.longitude?.toFixed(6) || 'N/A'}
                  </span>
                </div>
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
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-red-500"></div>
                  <span className="font-mono text-sm text-gray-700">
                    Lat: {ofc.endManholePit?.latitude?.toFixed(6) || 'N/A'}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                  <span className="font-mono text-sm text-gray-700">
                    Lng: {ofc.endManholePit?.longitude?.toFixed(6) || 'N/A'}
                  </span>
                </div>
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

      {/* OFC Readings */}
      <div className="space-y-4">
        <h3 className="font-bold text-lg text-gray-800">OFC Readings</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 p-4 rounded-xl border border-indigo-200">
            <p className="text-sm text-indigo-700 font-semibold mb-1">Start Reading</p>
            <p className="text-2xl font-bold text-gray-900">{ofc.startReading || 0}</p>
          </div>
          <div className="bg-gradient-to-br from-pink-50 to-pink-100 p-4 rounded-xl border border-pink-200">
            <p className="text-sm text-pink-700 font-semibold mb-1">End Reading</p>
            <p className="text-2xl font-bold text-gray-900">{ofc.endReading || 0}</p>
          </div>
          <div className="bg-gradient-to-br from-teal-50 to-teal-100 p-4 rounded-xl border border-teal-200">
            <p className="text-sm text-teal-700 font-semibold mb-1">Reading Used</p>
            <p className="text-2xl font-bold text-gray-900">{ofc.readingUsed || 0}</p>
          </div>
        </div>
      </div>

      <MediaGallery images={ofc.images} videos={ofc.videos} title="OFC media" />
      <StoredRecord
        data={ofc}
        exclude={["makeAndSize", "typeOfOFC", "lengthOfOfcUsed", "drumId", "startManholePit", "endManholePit", "startReading", "endReading", "readingUsed"]}
      />

      {/* Media Section */}
      {((ofc.startManholePit?.images?.length > 0 || ofc.startManholePit?.videos?.length > 0) || (ofc.endManholePit?.images?.length > 0 || ofc.endManholePit?.videos?.length > 0)) && (
        <div className="space-y-6">
          {(ofc.startManholePit?.images?.length > 0 || ofc.startManholePit?.videos?.length > 0) && (
            <div className="space-y-3">
              <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500" />
                Start Point Media
              </h3>
              <MediaGallery compact images={ofc.startManholePit?.images} videos={ofc.startManholePit?.videos} title="OFC start point media" />
            </div>
          )}
          {(ofc.endManholePit?.images?.length > 0 || ofc.endManholePit?.videos?.length > 0) && (
            <div className="space-y-3">
              <h3 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500" />
                End Point Media
              </h3>
              <MediaGallery compact images={ofc.endManholePit?.images} videos={ofc.endManholePit?.videos} title="OFC end point media" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
