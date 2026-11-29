import { useState } from "react";
import SelectField from "./SelectField";
import { blockCodeText, refId } from "@/lib/refId";

interface BlowingDetailModalEditProps {
  blowingManhole: any;
  editedBlowingManhole: any;
  setEditedBlowingManhole: React.Dispatch<React.SetStateAction<any>>;
  allBlocks: any[];
  isLoadingBlocks: boolean;
  editBlockInfo: any;
  isLoadingEditBlock: boolean;
  handleBlockCodeChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  handleSave: () => void;
  handleCancel: () => void;
}

export function BlowingDetailModalEdit({
  blowingManhole,
  editedBlowingManhole,
  setEditedBlowingManhole,
  allBlocks,
  isLoadingBlocks,
  editBlockInfo,
  isLoadingEditBlock,
  handleBlockCodeChange,
  handleSave,
  handleCancel,
}: BlowingDetailModalEditProps) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Blowing Manhole Name *
            </label>
            <input
              type="text"
              value={editedBlowingManhole.name}
              onChange={(e) => setEditedBlowingManhole({...editedBlowingManhole, name: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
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
                  value={editedBlowingManhole.latitude}
                  onChange={(e) => setEditedBlowingManhole({...editedBlowingManhole, latitude: parseFloat(e.target.value)})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
                  placeholder="Latitude"
                />
              </div>
              <div>
                <input
                  type="number"
                  step="0.000001"
                  value={editedBlowingManhole.longitude}
                  onChange={(e) => setEditedBlowingManhole({...editedBlowingManhole, longitude: parseFloat(e.target.value)})}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
                  placeholder="Longitude"
                />
              </div>
            </div>
          </div>

          <div>
            <SelectField
              label="Block Code"
              name="blockcode"
              value={allBlocks.find(b => b._id === refId(editedBlowingManhole.blockcode) || b.code === blockCodeText(editedBlowingManhole.blockcode))?._id || refId(editedBlowingManhole.blockcode) || ""}
              onChange={handleBlockCodeChange}
              options={[
                { label: "Select Block Code", value: "" },
                ...allBlocks.map((block: any) => ({
                  label: block.code,
                  value: block._id
                }))
              ]}
            />
          </div>
          {/* Block Details Display */}
          {isLoadingEditBlock ? (
            <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 rounded-lg border border-gray-200 animate-pulse">
              <div className="space-y-3">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                <div className="h-4 bg-gray-200 rounded w-2/3"></div>
              </div>
            </div>
          ) : editBlockInfo ? (
            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 p-4 rounded-xl border border-indigo-200 shadow-sm">
              {/* Block Code Badge */}
              <div className="mb-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-full text-sm font-semibold">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Block Code: {allBlocks.find(b => b._id === refId(editedBlowingManhole.blockcode))?.name || blockCodeText(editedBlowingManhole.blockcode) || "N/A"}
                </div>
              </div>

              {/* Hierarchy Visualization */}
              <div className="space-y-4">
                {/* State Level */}
                <div className="flex items-center gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold">State</div>
                    <div className="font-semibold text-gray-800">{editBlockInfo.region?.name || 'N/A'}</div>
                  </div>
                </div>

                {/* Connector Line */}
                <div className="ml-4 pl-3 border-l-2 border-dashed border-gray-300 h-4"></div>

                {/* District Level */}
                <div className="flex items-center gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold">District</div>
                    <div className="font-semibold text-gray-800">{editBlockInfo.province?.name || 'N/A'}</div>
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
                    <div className="font-semibold text-gray-800">{editBlockInfo.block?.name || 'N/A'}</div>
                  </div>
                </div>
              </div>

              {/* Additional Block Info */}
              {editBlockInfo.block?.description && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="text-xs text-gray-500 uppercase tracking-wider font-semibold mb-1">Description</div>
                  <p className="text-sm text-gray-600">{editBlockInfo.block.description}</p>
                </div>
              )}
            </div>
          ) : blockCodeText(editedBlowingManhole.blockcode) ? (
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
                    Block code <span className="font-mono font-semibold">{blockCodeText(editedBlowingManhole.blockcode)}</span> found but details couldn't be loaded
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Depth (m) *
              </label>
              <input
                type="number"
                step="0.1"
                value={editedBlowingManhole.depth}
                onChange={(e) => setEditedBlowingManhole({...editedBlowingManhole, depth: parseFloat(e.target.value)})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Road Offset (m)
              </label>
              <input
                type="number"
                step="0.1"
                value={editedBlowingManhole.roadoffset}
                onChange={(e) => setEditedBlowingManhole({...editedBlowingManhole, roadoffset: parseFloat(e.target.value)})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Chainage Number
            </label>
            <input
              type="text"
              value={editedBlowingManhole.chainageNumber}
              onChange={(e) => setEditedBlowingManhole({...editedBlowingManhole, chainageNumber: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
            />
          </div>

          <div>
            <SelectField
              label="Roadside"
              name="roadside"
              value={editedBlowingManhole.roadside || ""}
              onChange={(e) => setEditedBlowingManhole({...editedBlowingManhole, roadside: e.target.value})}
              options={[
                { label: "LHS", value: "LHS" },
                { label: "RHS", value: "RHS" }
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Centre Line Distance (m)
              </label>
              <input
                type="number"
                step="0.1"
                value={editedBlowingManhole.centreLineDistance}
                onChange={(e) => setEditedBlowingManhole({...editedBlowingManhole, centreLineDistance: parseFloat(e.target.value)})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Size of Manhole
              </label>
              <input
                type="text"
                value={editedBlowingManhole.sizeOfManhole}
                onChange={(e) => setEditedBlowingManhole({...editedBlowingManhole, sizeOfManhole: e.target.value})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Type of Manhole
            </label>
            <input
              type="text"
              value={editedBlowingManhole.typeOfManhole}
              onChange={(e) => setEditedBlowingManhole({...editedBlowingManhole, typeOfManhole: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-4 pt-6">
        <button
          onClick={handleCancel}
          className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-all hover:border-gray-400"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-600 to-red-600 text-white rounded-lg font-semibold hover:from-orange-700 hover:to-red-700 transition-all shadow-lg hover:shadow-xl"
        >
          Save Changes
        </button>
      </div>
    </div>
  );
}
