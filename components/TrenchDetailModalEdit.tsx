import { useState } from "react";
import SelectField from "./SelectField";

interface TrenchDetailModalEditProps {
  trench: any;
  editedTrench: any;
  setEditedTrench: React.Dispatch<React.SetStateAction<any>>;
  handleSave: () => void;
  handleCancel: () => void;
}

export function TrenchDetailModalEdit({
  trench,
  editedTrench,
  setEditedTrench,
  handleSave,
  handleCancel,
}: TrenchDetailModalEditProps) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Trench Name *
            </label>
            <input
              type="text"
              value={editedTrench.name}
              onChange={(e) => setEditedTrench({...editedTrench, name: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Trench Type
            </label>
            <input
              type="text"
              value={editedTrench.trenchType || ""}
              onChange={(e) => setEditedTrench({...editedTrench, trenchType: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Service Type
            </label>
            <input
              type="text"
              value={editedTrench.trenchServiceType}
              onChange={(e) => setEditedTrench({...editedTrench, trenchServiceType: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Strata Type
            </label>
            <input
              type="text"
              value={editedTrench.strataType}
              onChange={(e) => setEditedTrench({...editedTrench, strataType: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
            />
          </div>
          
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Height (m) *
              </label>
              <input
                type="number"
                step="0.1"
                value={editedTrench.trenchHeight}
                onChange={(e) => setEditedTrench({...editedTrench, trenchHeight: parseFloat(e.target.value)})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Width (m) *
              </label>
              <input
                type="number"
                step="0.1"
                value={editedTrench.trenchWidth}
                onChange={(e) => setEditedTrench({...editedTrench, trenchWidth: parseFloat(e.target.value)})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Length (m) *
              </label>
              <input
                type="number"
                step="0.1"
                value={editedTrench.trenchLength}
                onChange={(e) => setEditedTrench({...editedTrench, trenchLength: parseFloat(e.target.value)})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Number of Ducts *
              </label>
              <input
                type="number"
                value={editedTrench.numberOfDucts}
                onChange={(e) => setEditedTrench({...editedTrench, numberOfDucts: parseInt(e.target.value)})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
              />
            </div>
          </div>

          {/* <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Location A *
            </label>
            <input
              type="text"
              value={editedTrench.locationA || ""}
              onChange={(e) => setEditedTrench({...editedTrench, locationA: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Location B *
            </label>
            <input
              type="text"
              value={editedTrench.locationB || ""}
              onChange={(e) => setEditedTrench({...editedTrench, locationB: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
            />
          </div> */}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Pincode
            </label>
            <input
              type="text"
              value={editedTrench.pincode}
              onChange={(e) => setEditedTrench({...editedTrench, pincode: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
            />
          </div>

          <div>
            <SelectField
              label="Ownership Type"
              name="ownershipType"
              value={editedTrench.ownershipType || ""}
              onChange={(e) => setEditedTrench({...editedTrench, ownershipType: e.target.value})}
              options={[
                { label: "Select Ownership Type", value: "" },
                { label: "Govt", value: "Govt" },
                { label: "Private", value: "Private" },
                { label: "Other", value: "Other" }
              ]}
            />
          </div>
        </div>
      </div>

      {/* Acquisition Details */}
      <div className="space-y-4">
        <h3 className="font-bold text-lg text-gray-800">Acquisition Details</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center space-x-3">
            <input
              type="checkbox"
              id="isAcquire"
              checked={editedTrench.isAcquire}
              onChange={(e) => setEditedTrench({...editedTrench, isAcquire: e.target.checked})}
              className="w-4 h-4 text-orange-600 bg-gray-100 border-gray-300 rounded focus:ring-orange-500"
            />
            <label htmlFor="isAcquire" className="text-sm font-medium text-gray-700">
              Is Acquired
            </label>
          </div>

          {editedTrench.isAcquire && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Acquired From
              </label>
              <input
                type="text"
                value={editedTrench.acquireFrom}
                onChange={(e) => setEditedTrench({...editedTrench, acquireFrom: e.target.value})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
              />
            </div>
          )}
        </div>
      </div>

      {/* Remarks */}
      <div className="space-y-4">
        <h3 className="font-bold text-lg text-gray-800">Remarks</h3>
        <textarea
          value={editedTrench.remarks}
          onChange={(e) => setEditedTrench({...editedTrench, remarks: e.target.value})}
          rows={3}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-600 focus:border-transparent"
          placeholder="Enter remarks..."
        />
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
