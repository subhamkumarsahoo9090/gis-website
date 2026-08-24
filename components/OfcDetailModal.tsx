import { useState, useEffect } from "react";
import { ofcService } from "@/services/ofc.service";
import { OfcDetailModalDetails } from "./OfcDetailModalDetails";
import { OfcDetailModalEdit } from "./OfcDetailModalEdit";
import { showSuccessToast, showErrorToast, showLoadingToast, dismissToast } from "@/utils/toast";
import { useAuth } from "@/context/contextProvider";

interface OfcDetailModalProps {
  ofc: any;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedOfc: any) => void;
  startEndIdentifer: "start" | "end";
}

export function OfcDetailModal({ ofc, isOpen, onClose, onSave,startEndIdentifer }: OfcDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'edit'>('details');
  const [isEditing, setIsEditing] = useState(false);
  const [editedOfc, setEditedOfc] = useState(ofc);
const {ofcUpdateFlag,setOfcUpdateFlag}=useAuth();
  useEffect(() => {
    setEditedOfc(ofc);
  }, [ofc]);

  if (!isOpen) return null;

  const handleSave = async () => {
    const loadingToastId = showLoadingToast('Updating OFC details...');
    try {
      const updateData = {
        startManholePit: editedOfc.startManholePit._id,
        endManholePit: editedOfc.endManholePit._id,
        makeAndSize: editedOfc.makeAndSize,
        typeOfOFC: editedOfc.typeOfOFC,
        drumId: editedOfc.drumId,
        startReading: editedOfc.startReading,
        endReading: editedOfc.endReading,
      };

      // Call the update API
      await ofcService.updateOFC(ofc._id, updateData);

      dismissToast(loadingToastId);
      showSuccessToast('OFC details updated successfully!');
       setOfcUpdateFlag(!ofcUpdateFlag);
      // Update the local state and close edit mode
      onSave(editedOfc);
      setIsEditing(false);
      setActiveTab('details');
    } catch (error: any) {
      dismissToast(loadingToastId);

      const errorMessage =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to update OFC details.';

      showErrorToast(errorMessage);

      console.error('Error updating OFC:', error);
    }
  };

  const handleCancel = () => {
    setEditedOfc(ofc);
    setIsEditing(false);
    setActiveTab('details');
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-[2000] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-white">
                {isEditing ? `Edit: OFC Details` : 'OFC Details'}
              </h2>
              <p className="text-blue-100 opacity-90">
                OFC Id: {ofc._id || 'N/A'}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-white/80 hover:text-white p-2 rounded-full hover:bg-white/10 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Tabs */}
          <div className="flex mt-4">
            <button
              onClick={() => { setActiveTab('details'); setIsEditing(false); }}
              className={`px-4 py-2 font-semibold rounded-t-lg transition-colors ${activeTab === 'details' ? 'bg-white text-blue-600' : 'text-white/80 hover:text-white'}`}
            >
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Details
              </div>
            </button>
            <button
              onClick={() => { setActiveTab('edit'); setIsEditing(true); }}
              className={`px-4 py-2 font-semibold rounded-t-lg transition-colors ${activeTab === 'edit' ? 'bg-white text-blue-600' : 'text-white/80 hover:text-white'}`}
            >
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Edit
              </div>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'details' && (
            <OfcDetailModalDetails ofc={ofc} />
          )}
          {activeTab === 'edit' && (
            <OfcDetailModalEdit
              editedOfc={editedOfc}
              setEditedOfc={setEditedOfc}
              handleSave={handleSave}
              handleCancel={handleCancel}
              startEndIdentifer={startEndIdentifer}
            />
          )}
        </div>
      </div>
    </div>
  );
}
