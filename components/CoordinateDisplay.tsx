"use client";

interface CoordinateDisplayProps {
  lat: number;
  lng: number;
  zoom: number;
}

export function CoordinateDisplay({ lat, lng, zoom }: CoordinateDisplayProps) {
  return (
    <div className="map-coords absolute bottom-4 left-4 bg-gradient-to-r from-white to-gray-50 px-5 py-3 rounded-xl shadow-2xl  border-2 border-indigo-100 backdrop-blur-sm">
      <div className="map-coords-row flex items-center space-x-6 text-sm">
        <div className="flex items-center space-x-2">
          <svg className="w-4 h-4 text-indigo-600" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
          </svg>
          <div>
            <span className="text-gray-500 font-medium text-xs">Coordinates</span>
            <div className="text-indigo-900 font-mono font-semibold">
              {lat.toFixed(4)}, {lng.toFixed(4)}
            </div>
          </div>
        </div>
        <div className="border-l-2 border-indigo-200 pl-6 flex items-center space-x-2">
          <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <div>
            <span className="text-gray-500 font-medium text-xs">Zoom</span>
            <div className="text-purple-900 font-mono font-semibold">{zoom}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
