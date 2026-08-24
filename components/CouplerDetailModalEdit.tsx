"use client";

import { useState, useEffect } from "react";
import SelectField from "./SelectField";
import { pitService } from "@/services/pit.service";

interface CouplerDetailModalEditProps {
  editedCoupler: any;
  setEditedCoupler: React.Dispatch<React.SetStateAction<any>>;
  handleSave: () => void;
  handleCancel: () => void;
}

export function CouplerDetailModalEdit({
  editedCoupler,
  setEditedCoupler,
  handleSave,
  handleCancel,
}: CouplerDetailModalEditProps) {
  const [pits, setPits] = useState<any[]>([]);

  useEffect(() => {
    const fetchPits = async () => {
      if (editedCoupler.pit?.latitude && editedCoupler.pit?.longitude) {
        try {
          const response = await pitService.getPitsNotManholeNotCoupler(editedCoupler.pit.latitude, editedCoupler.pit.longitude);
          setPits(response.data.data || []);
        } catch (error) {
          console.error('Error fetching pits:', error);
          setPits([]);
        }
      }
    };
    fetchPits();
  }, [editedCoupler.pit?.latitude, editedCoupler.pit?.longitude]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          {/* Select Pit */}
          <div>
            <SelectField
              label="Select Pit (not associated with any Manhole or Coupler)"
              name="pit"
              value={editedCoupler.pit?._id || ""}
              onChange={(e) => {
                const selectedPitId = e.target.value;
                const selectedPit = pits.find(p => p._id === selectedPitId);
                if (selectedPit) {
                  setEditedCoupler({...editedCoupler, pit: selectedPit});
                }
              }}
              options={[
                { label: "Select Pit", value: "" },
                ...pits.map((pit: any) => ({
                  label: pit.name,
                  value: pit._id
                }))
              ]}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Coupler Type
            </label>
            <input
              type="text"
              value={editedCoupler.couplerType || ''}
              onChange={(e) => setEditedCoupler({...editedCoupler, couplerType: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-600 focus:border-transparent"
            />
          </div>

          <div>
            <SelectField
              label="Roadside"
              name="roadside"
              value={editedCoupler.roadside || ""}
              onChange={(e) => setEditedCoupler({...editedCoupler, roadside: e.target.value})}
              options={[
                { label: "LHS", value: "LHS" },
                { label: "RHS", value: "RHS" }
              ]}
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Depth (m)
              </label>
              <input
                type="number"
                step="0.1"
                value={editedCoupler.depth || ''}
                onChange={(e) => setEditedCoupler({...editedCoupler, depth: parseFloat(e.target.value)})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-600 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Center Line Distance (m)
              </label>
              <input
                type="number"
                step="0.1"
                value={editedCoupler.centerLineDistance || ''}
                onChange={(e) => setEditedCoupler({...editedCoupler, centerLineDistance: parseFloat(e.target.value)})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-600 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Make & Size
            </label>
            <input
              type="text"
              value={editedCoupler.makeAndSize || ''}
              onChange={(e) => setEditedCoupler({...editedCoupler, makeAndSize: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-600 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nearest Landmark
            </label>
            <input
              type="text"
              value={editedCoupler.nearestLandmark || ''}
              onChange={(e) => setEditedCoupler({...editedCoupler, nearestLandmark: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-600 focus:border-transparent"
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
          className="flex-1 px-6 py-3 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg font-semibold hover:from-amber-700 hover:to-orange-700 transition-all shadow-lg hover:shadow-xl"
        >
          Save Changes
        </button>
      </div>
    </div>
  );
}

export default CouplerDetailModalEdit;