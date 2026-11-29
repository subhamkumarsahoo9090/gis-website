import { formatWhen } from "@/utils/formatDate";

interface TrenchSummaryPopupProps {
  trench: any;
  onMoreClick?: (trench: any) => void;
  pitType?: 'start' | 'end';
}

const TrenchSummaryPopup = ({ trench, onMoreClick ,pitType}: TrenchSummaryPopupProps) => {
    console.log("Rendering TrenchPitSummaryPopup for pit:", trench.startPit);
  return (
    <div className="min-w-[280px] max-w-sm bg-white rounded-xl overflow-hidden shadow-xl">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-600 to-red-600 p-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-xl font-bold text-white">{trench.name}</h3>
            <p className="text-orange-100 text-sm opacity-90">
              ID: {trench._id?.slice(-6) || 'N/A'}
            </p>
          </div>
          <div className="bg-white/20 rounded-full px-3 py-1">
            <span className="text-white font-semibold text-sm">TRENCH</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-4 space-y-4">
        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-orange-50 p-2 rounded text-center">
            <p className="text-xs text-orange-700 font-semibold">Length</p>
            <p className="text-sm font-bold text-gray-900">{trench.trenchLength || 0}m</p>
          </div>
          <div className="bg-red-50 p-2 rounded text-center">
            <p className="text-xs text-red-700 font-semibold">Width</p>
            <p className="text-sm font-bold text-gray-900">{trench.trenchWidth || 0}m</p>
          </div>
          <div className="bg-yellow-50 p-2 rounded text-center">
            <p className="text-xs text-yellow-700 font-semibold">Height</p>
            <p className="text-sm font-bold text-gray-900">{trench.trenchHeight || 0}m</p>
          </div>
        </div>

        {/* Details */}
        <div className="space-y-2 text-sm text-gray-700">
          <div className="flex justify-between">
            <span className="font-medium">Type</span>
            <span>{trench.trenchType || 'N/A'}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-medium">Service Type</span>
            <span>{trench.trenchServiceType || 'N/A'}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-medium">Ducts</span>
            <span>{trench.numberOfDucts || 0}</span>
          </div>
        </div>

        {/* Start and End Pits */}
        <div className="space-y-2">
          <div className="bg-green-50 p-3 rounded-lg border border-green-200">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span className="text-sm font-semibold text-green-800">Start: {trench.startPit?.name || 'N/A'}</span>
            </div>
          </div>
          <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <span className="text-sm font-semibold text-blue-800">End: {trench.endPit?.name || 'N/A'}</span>
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="flex flex-wrap gap-2">
          <div className={`px-2 py-1 rounded-full text-xs font-medium ${trench.isOFC ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-800'}`}>
            OFC: {trench.isOFC ? 'Yes' : 'No'}
          </div>
          <div className={`px-2 py-1 rounded-full text-xs font-medium ${trench.isAcquire ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
            Acquired: {trench.isAcquire ? 'Yes' : 'No'}
          </div>
        </div>

        {/* More Button */}
        {onMoreClick && (
          <button
            onClick={() => {
              if (pitType === 'start') {
                onMoreClick(trench.startPit);
              } else if (pitType === 'end') {
                onMoreClick(trench.endPit);
              }else{
                onMoreClick(trench);
              }
            }}
            className="w-full mt-2 bg-gradient-to-r from-orange-600 to-red-600 text-white py-2.5 rounded-lg font-semibold hover:from-orange-700 hover:to-red-700 transition-all flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            View Details
          </button>
        )}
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
          <span>{formatWhen(trench.updatedAt || Date.now())}</span>
        </div>
      </div>
    </div>
  );
};

export default TrenchSummaryPopup;
