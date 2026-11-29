'use client';

import { formatWhen } from "@/utils/formatDate";

interface PitCoordinateSummaryPopupProps {
  pitCoordinate: any;
  onMoreClick: (pitCoordinate: any) => void;
}

export function PitCoordinateSummaryPopup({ 
  pitCoordinate, 
  onMoreClick 
}: PitCoordinateSummaryPopupProps) {
  return (
    <div className="min-w-[280px] max-w-sm bg-white rounded-xl overflow-hidden shadow-xl">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-xl font-bold text-white">{pitCoordinate.name}</h3>
            <p className="text-emerald-100 text-sm opacity-90">
              ID: {pitCoordinate._id?.slice(-6) || 'N/A'}
            </p>
          </div>
          <div className="bg-white/20 rounded-full px-3 py-1">
            <span className="text-white font-semibold text-sm">COORD</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-4 space-y-4">
        {/* Location */}
        <div className="space-y-1">
          <div className="flex items-center text-gray-600 text-sm">
            <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
            </svg>
            Coordinates
          </div>
          <p className="text-xs font-mono bg-gray-50 p-2 rounded">
            {pitCoordinate.latitude?.toFixed(6)}, {pitCoordinate.longitude?.toFixed(6)}
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-emerald-50 p-2 rounded text-center">
            <p className="text-xs text-emerald-700 font-semibold">Depth</p>
            <p className="text-sm font-bold text-gray-900">{pitCoordinate.depth || 0}m</p>
          </div>
          <div className="bg-teal-50 p-2 rounded text-center">
            <p className="text-xs text-teal-700 font-semibold">Offset</p>
            <p className="text-sm font-bold text-gray-900">{pitCoordinate.roadoffset || 0}m</p>
          </div>
          <div className="bg-cyan-50 p-2 rounded text-center">
            <p className="text-xs text-cyan-700 font-semibold">Roadside</p>
            <p className="text-sm font-bold text-gray-900">{pitCoordinate.roadside || 'N/A'}</p>
          </div>
        </div>

        {/* Trench Info */}
        {pitCoordinate.trenchPicked && (
          <div className="bg-gradient-to-r from-emerald-50 to-teal-50 p-3 rounded-lg border border-emerald-200">
            <div className="flex items-center gap-2 mb-1">
              <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              <span className="text-sm font-semibold text-gray-800">Trench</span>
            </div>
            <p className="text-sm text-gray-600 truncate">{pitCoordinate.trenchPicked.name}</p>
            <div className="flex items-center gap-2 mt-2">
              <span className="px-2 py-1 bg-emerald-100 text-emerald-800 text-xs rounded-full">
                {pitCoordinate.trenchPicked.trenchType}
              </span>
              <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                {pitCoordinate.trenchPicked.trenchLength}m
              </span>
            </div>
          </div>
        )}

        {/* Features */}
        <div className="flex flex-wrap gap-2">
          {pitCoordinate.roadside && (
            <div className={`px-2 py-1 rounded-full text-xs font-medium ${
              pitCoordinate.roadside === 'RHS' 
                ? 'bg-blue-100 text-blue-800' 
                : 'bg-orange-100 text-orange-800'
            }`}>
              Roadside: {pitCoordinate.roadside}
            </div>
          )}
          {pitCoordinate.images?.length > 0 && (
            <div className="px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
              Images: {pitCoordinate.images.length}
            </div>
          )}
          {pitCoordinate.videos?.length > 0 && (
            <div className="px-2 py-1 rounded-full text-xs font-medium bg-violet-100 text-violet-800">
              Videos: {pitCoordinate.videos.length}
            </div>
          )}
          {pitCoordinate.trenchPicked?.isOFC && (
            <div className="px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
              OFC Trench
            </div>
          )}
        </div>

        {/* Creator Info */}
        {pitCoordinate.createdBy && (
          <div className="pt-3 border-t border-gray-200">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400 flex items-center justify-center text-white text-xs font-semibold">
                {pitCoordinate.createdBy.name?.charAt(0) || 'U'}
              </div>
              <div className="flex-1">
                <p className="text-xs font-medium text-gray-800">{pitCoordinate.createdBy.name}</p>
                <p className="text-xs text-gray-500">Created</p>
              </div>
              <span className="text-xs text-gray-500">
                {formatWhen(pitCoordinate.createdAt)}
              </span>
            </div>
          </div>
        )}

        {/* More Button */}
        <button
          onClick={() => onMoreClick(pitCoordinate)}
          className="w-full mt-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white py-2.5 rounded-lg font-semibold hover:from-emerald-700 hover:to-teal-700 transition-all flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          View Details & Edit
        </button>
      </div>

      {/* Footer */}
      <div className="bg-gray-50 px-4 py-2 border-t border-gray-200">
        <div className="flex items-center justify-between text-xs text-gray-600">
          <div className="flex items-center">
            <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
            </svg>
            <span>Updated</span>
          </div>
          <span>{formatWhen(pitCoordinate.updatedAt || Date.now())}</span>
        </div>
      </div>
    </div>
  );
}