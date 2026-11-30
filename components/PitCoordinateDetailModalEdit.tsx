"use client";
import SelectField from "./SelectField";

interface PitCoordinateDetailModalEditProps {
  pitCoordinate: any;
  editedPitCoordinate: any;
  setEditedPitCoordinate: React.Dispatch<React.SetStateAction<any>>;
  allTrenches: any[];
  isLoadingTrenches: boolean;
  editTrenchInfo: any;
  isLoadingEditTrench: boolean;
  handleTrenchChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  handleSave: () => void;
  handleCancel: () => void;
}

export function PitCoordinateDetailModalEdit({
  pitCoordinate,
  editedPitCoordinate,
  setEditedPitCoordinate,
  allTrenches,
  isLoadingTrenches,
  editTrenchInfo,
  isLoadingEditTrench,
  handleTrenchChange,
  handleSave,
  handleCancel,
}: PitCoordinateDetailModalEditProps) {
  console.log("Editing Pit Coordinate--->:", editedPitCoordinate);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left Column */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Coordinate Name *
            </label>
            <input
              type="text"
              value={editedPitCoordinate.name}
              onChange={(e) => setEditedPitCoordinate({...editedPitCoordinate, name: e.target.value})}
              className="w-full h-10 px-3 text-sm text-gray-900 bg-white border border-[#e6e8ee] rounded-[6px] focus:outline-none focus:border-[#6B5FCF] focus:ring-4 focus:ring-[#6B5FCF]/10"
              placeholder="Enter coordinate name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Coordinates *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <input
                  type="number"
                  step="0.000001"
                  value={editedPitCoordinate.latitude}
                  onChange={(e) => setEditedPitCoordinate({...editedPitCoordinate, latitude: parseFloat(e.target.value)})}
                  className="w-full h-10 px-3 text-sm text-gray-900 bg-white border border-[#e6e8ee] rounded-[6px] focus:outline-none focus:border-[#6B5FCF] focus:ring-4 focus:ring-[#6B5FCF]/10"
                  placeholder="Lat"
                />
              </div>
              <div>
                <input
                  type="number"
                  step="0.000001"
                  value={editedPitCoordinate.longitude}
                  onChange={(e) => setEditedPitCoordinate({...editedPitCoordinate, longitude: parseFloat(e.target.value)})}
                  className="w-full h-10 px-3 text-sm text-gray-900 bg-white border border-[#e6e8ee] rounded-[6px] focus:outline-none focus:border-[#6B5FCF] focus:ring-4 focus:ring-[#6B5FCF]/10"
                  placeholder="Long"
                />
              </div>
            </div>
          </div>

          <div>
            <SelectField
              label="Associated Trench"
              name="trenchPicked"
              value={editedPitCoordinate.trenchPicked?._id || ""}
              onChange={handleTrenchChange}
              options={[
                { label: "Select a Trench", value: "" },
                ...allTrenches.map((trench: any) => ({
                  label: `${trench.name} (${trench.trenchType})`,
                  value: trench._id
                }))
              ]}
            />
          </div>

   
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Depth (m) *
              </label>
              <input
                type="number"
                step="0.1"
                value={editedPitCoordinate.depth}
                onChange={(e) => setEditedPitCoordinate({...editedPitCoordinate, depth: parseFloat(e.target.value)})}
                className="w-full h-10 px-3 text-sm text-gray-900 bg-white border border-[#e6e8ee] rounded-[6px] focus:outline-none focus:border-[#6B5FCF] focus:ring-4 focus:ring-[#6B5FCF]/10"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Road Offset (m)
              </label>
              <input
                type="number"
                step="0.1"
                value={editedPitCoordinate.roadoffset}
                onChange={(e) => setEditedPitCoordinate({...editedPitCoordinate, roadoffset: parseFloat(e.target.value)})}
                className="w-full h-10 px-3 text-sm text-gray-900 bg-white border border-[#e6e8ee] rounded-[6px] focus:outline-none focus:border-[#6B5FCF] focus:ring-4 focus:ring-[#6B5FCF]/10"
              />
            </div>
          </div>

          <div>
            <SelectField
              label="Roadside"
              name="roadside"
              value={editedPitCoordinate.roadside || ""}
              onChange={(e) => setEditedPitCoordinate({...editedPitCoordinate, roadside: e.target.value})}
              options={[
                { label: "Select Roadside", value: "" },
                { label: "Left Hand Side (LHS)", value: "LHS" },
                { label: "Right Hand Side (RHS)", value: "RHS" }
              ]}
            />
          </div>

          {/* Previous & Next Coordinate Connections (if applicable) */}
          <div className="space-y-3">
            <h4 className="font-medium text-gray-700">Coordinate Connections</h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Previous Coordinate
                </label>
                <input
                  type="text"
                  value={editedPitCoordinate.prevCoordinate?.name || ""}
                  onChange={(e) => setEditedPitCoordinate({
                    ...editedPitCoordinate,
                    prevCoordinate: { name: e.target.value }
                  })}
                  className="w-full h-10 px-3 text-sm text-gray-900 bg-white border border-[#e6e8ee] rounded-[6px] focus:outline-none focus:border-[#6B5FCF] focus:ring-4 focus:ring-[#6B5FCF]/10"
                  placeholder="Previous coordinate name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Next Coordinate
                </label>
                <input
                  type="text"
                  value={editedPitCoordinate.nextCoordinate?.name || ""}
                  onChange={(e) => setEditedPitCoordinate({
                    ...editedPitCoordinate,
                    nextCoordinate: { name: e.target.value }
                  })}
                  className="w-full h-10 px-3 text-sm text-gray-900 bg-white border border-[#e6e8ee] rounded-[6px] focus:outline-none focus:border-[#6B5FCF] focus:ring-4 focus:ring-[#6B5FCF]/10"
                  placeholder="Next coordinate name"
                />
              </div>
            </div>
          </div>

          {/* OFC Information */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="isOFC"
                checked={editedPitCoordinate.trenchPicked?.isOFC || false}
                onChange={(e) => setEditedPitCoordinate({
                  ...editedPitCoordinate,
                  trenchPicked: {
                    ...editedPitCoordinate.trenchPicked,
                    isOFC: e.target.checked
                  }
                })}
                className="w-4 h-4 text-[#6B5FCF] rounded focus:ring-[#6B5FCF]"
              />
              <label htmlFor="isOFC" className="text-sm font-medium text-gray-700">
                This is an OFC (Optical Fiber Cable) trench
              </label>
            </div>
            {editedPitCoordinate.trenchPicked?.isOFC && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  OFC ID
                </label>
                <input
                  type="text"
                  value={editedPitCoordinate.trenchPicked?.ofcId || ""}
                  onChange={(e) => setEditedPitCoordinate({
                    ...editedPitCoordinate,
                    trenchPicked: {
                      ...editedPitCoordinate.trenchPicked,
                      ofcId: e.target.value
                    }
                  })}
                  className="w-full h-10 px-3 text-sm text-gray-900 bg-white border border-[#e6e8ee] rounded-[6px] focus:outline-none focus:border-[#6B5FCF] focus:ring-4 focus:ring-[#6B5FCF]/10"
                  placeholder="Enter OFC ID"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2 pt-4 border-t border-[#eef0f3]">
        <button
          type="button"
          onClick={handleCancel}
          className="flex-1 h-9 px-4 text-sm font-semibold rounded-[6px] border border-[#e6e8ee] text-gray-700 hover:bg-[#f6f7f9]"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="flex-1 h-9 px-4 text-sm font-semibold rounded-[6px] text-white bg-gradient-to-r from-[#6B5FCF] to-indigo-500 hover:from-[#5a4fbf] hover:to-indigo-600"
        >
          Save Changes
        </button>
      </div>
    </div>
  );
}