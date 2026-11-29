import { formatWhen } from "@/utils/formatDate";

interface TrenchPitSummaryPopupProps {
  pit: any;
  onMoreClick?: (pit: any) => void;
}

const TrenchPitSummaryPopup = ({ pit, onMoreClick }: TrenchPitSummaryPopupProps) => {

  return (
    <div className="min-w-[280px] max-w-sm bg-white rounded-xl overflow-hidden shadow-xl">
      {/* Compact Header */}
      <div className="bg-gradient-to-r from-orange-600 to-amber-600 p-3">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-lg font-bold text-white">
              {pit?.name || "Pit"}
            </h3>
            <p className="text-orange-100 text-xs opacity-90 mt-0.5">
              ID: {pit._id?.slice(-6) || "N/A"}
            </p>
          </div>
          <div className="bg-white/20 rounded-full px-2.5 py-0.5">
            <span className="text-white font-semibold text-xs">PIT</span>
          </div>
        </div>
      </div>

      {/* Main Content - Compact */}
      <div className="p-3 space-y-3">
        {/* Quick Stats - Smaller */}
        <div className="grid grid-cols-2 gap-1.5">
          <div className="bg-orange-50 p-1.5 rounded text-center">
            <p className="text-[10px] text-orange-700 font-semibold">Depth</p>
            <p className="text-xs font-bold text-gray-900">
              {pit.depth || 0}m
            </p>
          </div>

          <div className="bg-amber-50 p-1.5 rounded text-center">
            <p className="text-[10px] text-amber-700 font-semibold">Road Offset</p>
            <p className="text-xs font-bold text-gray-900">
              {pit.roadoffset || 0}m
            </p>
          </div>
        </div>

        {/* Compact Pit Details */}
        <div className="grid grid-cols-2 gap-2 text-xs text-gray-700">
          <div className="space-y-0.5">
            <span className="font-medium text-gray-500">Roadside</span>
            <p className="font-medium truncate">{pit.roadside || "N/A"}</p>
          </div>
          <div className="space-y-0.5">
            <span className="font-medium text-gray-500">Chainage</span>
            <p className="font-medium truncate">{pit.chainageNumber || "N/A"}</p>
          </div>
        </div>

        {/* Coordinates */}
        <div className="bg-gray-50 p-2 rounded-lg border border-gray-200">
          <div className="text-xs text-gray-600 mb-1">Coordinates</div>
          <div className="font-mono text-xs text-gray-800">
            <div>Lat: {pit.latitude?.toFixed(6) || 'N/A'}</div>
            <div>Lng: {pit.longitude?.toFixed(6) || 'N/A'}</div>
          </div>
        </div>

        {/* Compact Button */}
        {onMoreClick && (
          <button
            onClick={() => onMoreClick(pit)}
            className="w-full mt-1 bg-gradient-to-r from-orange-600 to-amber-600 text-white py-2 rounded-lg font-semibold hover:from-orange-700 hover:to-amber-700 transition-all flex items-center justify-center gap-1.5 text-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            View Pit Details
          </button>
        )}
      </div>

      {/* Compact Footer */}
      <div className="bg-gray-50 px-3 py-1.5 border-t border-gray-200">
        <div className="flex items-center justify-between text-[10px] text-gray-600">
          <span>Created</span>
          <span>
            {formatWhen(pit?.createdAt || Date.now())}
          </span>
        </div>
      </div>
    </div>
  );
};

export default TrenchPitSummaryPopup;
