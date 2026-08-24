import { useState, useEffect } from "react";
import SelectField from "./SelectField";
import { pitService } from "@/services/pit.service";

interface ManholeDetailModalEditProps {
  editedManhole: any;
  setEditedManhole: React.Dispatch<React.SetStateAction<any>>;
  // handleBlockCodeChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  handleSave: () => void;
  handleCancel: () => void;
}

export function ManholeDetailModalEdit({
  editedManhole,
  setEditedManhole,
  handleSave,
  handleCancel,
}: ManholeDetailModalEditProps) {
  const [pits, setPits] = useState<any[]>([]);

  useEffect(() => {
    const fetchPits = async () => {
      if (editedManhole.pit?.latitude && editedManhole.pit?.longitude) {
        try {
          const response = await pitService.getPitsNotManholeNotCoupler(editedManhole.pit.latitude, editedManhole.pit.longitude);
          setPits(response.data.data || []);
        } catch (error) {
          console.error('Error fetching pits:', error);
          setPits([]);
        }
      }
    };
    fetchPits();
  }, [editedManhole.pit?.latitude, editedManhole.pit?.longitude]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
{/* --------------------------------select pit ui------------- */}
          <div>
            <SelectField
              label="Select Pit  which is not associated with any Manhole or Coupler"
              name="pit"
              value={editedManhole.pit?._id || ""}
              onChange={(e) => {
                const selectedPitId = e.target.value;
                const selectedPit = pits.find(p => p._id === selectedPitId);
                if (selectedPit) {
                  setEditedManhole({...editedManhole, pit: selectedPit});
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
              Size of Manhole
            </label>
            <input
              type="text"
              value={editedManhole.sizeOfManhole || ''}
              onChange={(e) => setEditedManhole({...editedManhole, sizeOfManhole: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
            />
          </div>

          <div>
            <SelectField
              label="Roadside"
              name="roadside"
              value={editedManhole.roadside || ""}
              onChange={(e) => setEditedManhole({...editedManhole, roadside: e.target.value})}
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
                value={editedManhole.depth || ''}
                onChange={(e) => setEditedManhole({...editedManhole, depth: parseFloat(e.target.value)})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Centre Line Distance (m)
              </label>
              <input
                type="number"
                step="0.1"
                value={editedManhole.centreLineDistance || ''}
                onChange={(e) => setEditedManhole({...editedManhole, centreLineDistance: parseFloat(e.target.value)})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
              />
            </div>
          </div>

          

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Type of Manhole
            </label>
            <input
              type="text"
              value={editedManhole.typeOfManhole || ''}
              onChange={(e) => setEditedManhole({...editedManhole, typeOfManhole: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nearest Landmark
            </label>
            <input
              type="text"
              value={editedManhole.nearestLandmark || ''}
              onChange={(e) => setEditedManhole({...editedManhole, nearestLandmark: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-600 focus:border-transparent"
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
          className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl"
        >
          Save Changes
        </button>
      </div>
    </div>
  );
}
