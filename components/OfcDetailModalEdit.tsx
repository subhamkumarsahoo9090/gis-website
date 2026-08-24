import { useState, useEffect } from "react";
import SelectField from "./SelectField";
import { pitService } from "@/services/pit.service";

interface OfcDetailModalEditProps {
  editedOfc: any;
  setEditedOfc: React.Dispatch<React.SetStateAction<any>>;
  handleSave: () => void;
  handleCancel: () => void;
  startEndIdentifer: "start" | "end";
}

export function OfcDetailModalEdit({
  editedOfc,
  setEditedOfc,
  handleSave,
  handleCancel,
  startEndIdentifer
}: OfcDetailModalEditProps) {
  const [pits, setPits] = useState<any[]>([]);

  useEffect(() => {
    const fetchPits = async () => {
      let latLog={ latitude: 0, longitude: 0 };
      if(startEndIdentifer==="start"){
        latLog={ latitude: editedOfc.startManholePit?.latitude || 0, longitude: editedOfc.startManholePit?.longitude || 0 };
      }else{
        latLog={ latitude: editedOfc.endManholePit?.latitude || 0, longitude: editedOfc.endManholePit?.longitude || 0 };
      }
      try {
        const response = await pitService.getNearbyManhole(latLog.latitude, latLog.longitude);
        setPits(response.data.data || []);
      } catch (error) {
        console.error('Error fetching pits:', error);
        setPits([]);
      }
    };
    fetchPits();
  }, [startEndIdentifer, editedOfc]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Make & Size *
            </label>
            <input
              type="text"
              value={editedOfc.makeAndSize || ''}
              onChange={(e) => setEditedOfc({...editedOfc, makeAndSize: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Type of OFC *
            </label>
            <input
              type="text"
              value={editedOfc.typeOfOFC || ''}
              onChange={(e) => setEditedOfc({...editedOfc, typeOfOFC: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Drum ID
            </label>
            <input
              type="text"
              value={editedOfc.drumId || ''}
              onChange={(e) => setEditedOfc({...editedOfc, drumId: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
            />
          </div>

          <div>
            <SelectField
              label="Start Manhole/Pit"
              name="startManholePit"
              value={editedOfc.startManholePit?._id || ""}
              onChange={(e) => {
                const selectedPitId = e.target.value;
                const selectedPit = pits.find(p => p._id === selectedPitId);
                if (selectedPit) {
                  setEditedOfc({...editedOfc, startManholePit: selectedPit});
                }
              }}
              options={[
                { label: "Select Start Point", value: "" },
                ...pits.map((pit: any) => ({
                  label: pit.name,
                  value: pit._id
                }))
              ]}
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Start Reading
              </label>
              <input
                type="number"
                step="0.1"
                value={editedOfc.startReading || ''}
                onChange={(e) => setEditedOfc({...editedOfc, startReading: parseFloat(e.target.value)})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                End Reading
              </label>
              <input
                type="number"
                step="0.1"
                value={editedOfc.endReading || ''}
                onChange={(e) => setEditedOfc({...editedOfc, endReading: parseFloat(e.target.value)})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Length of OFC Used (m)
            </label>
            <input
              type="number"
              step="0.1"
              value={editedOfc.lengthOfOfcUsed || ''}
              onChange={(e) => setEditedOfc({...editedOfc, lengthOfOfcUsed: parseFloat(e.target.value)})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
            />
          </div>

          <div>
            <SelectField
              label="End Manhole/Pit"
              name="endManholePit"
              value={editedOfc.endManholePit?._id || ""}
              onChange={(e) => {
                const selectedPitId = e.target.value;
                const selectedPit = pits.find(p => p._id === selectedPitId);
                if (selectedPit) {
                  setEditedOfc({...editedOfc, endManholePit: selectedPit});
                }
              }}
              options={[
                { label: "Select End Point", value: "" },
                ...pits.map((pit: any) => ({
                  label: pit.name,
                  value: pit._id
                }))
              ]}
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
          className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl"
        >
          Save Changes
        </button>
      </div>
    </div>
  );
}
