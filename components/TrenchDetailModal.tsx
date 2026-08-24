import { useState, useEffect } from "react";
import { regionService } from "@/services/region.service";
import { trenchService } from "@/services/trench.service";
import SelectField from "./SelectField";
import { TrenchDetailModalDetails } from "./TrenchDetailModalDetails";
import { TrenchDetailModalEdit } from "./TrenchDetailModalEdit";
import { showSuccessToast, showErrorToast, showLoadingToast, dismissToast } from "@/utils/toast";
import { useAuth } from "@/context/contextProvider";

interface TrenchDetailModalProps {
  trench: any;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedTrench: any) => void;
}

export function TrenchDetailModal({ trench, isOpen, onClose, onSave }: TrenchDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'edit'>('details');
  const [isEditing, setIsEditing] = useState(false);
  const [editedTrench, setEditedTrench] = useState(trench);
  const [blockInfo, setBlockInfo] = useState<any>(null);
  const [isLoadingBlock, setIsLoadingBlock] = useState(false);
  const [allBlocks, setAllBlocks] = useState<any[]>([]);
  const [isLoadingBlocks, setIsLoadingBlocks] = useState(false);
  const [editBlockInfo, setEditBlockInfo] = useState<any>(null);
  const [isLoadingEditBlock, setIsLoadingEditBlock] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [newVideos, setNewVideos] = useState<File[]>([]);
const {trenchUpdateFlag,setTrenchUpdateFlag}=useAuth();

  useEffect(() => {
    setEditedTrench(trench);
  }, [trench]);

  useEffect(() => {
    const fetchBlockInfo = async () => {
      if (trench.blockcode) {
        console.log('Calling API with blockcode:', trench.blockcode);
        setIsLoadingBlock(true);
        try {
          const response = await regionService.getAllInfoByBlockcode(trench.blockcode);
          setBlockInfo(response.data);
        } catch (error) {
          console.error('Error fetching block info:', error);
          setBlockInfo(null);
        } finally {
          setIsLoadingBlock(false);
        }
      } else {
        console.log('No blockcode found');
        setBlockInfo(null);
      }
    };
    fetchBlockInfo();
  }, [trench.blockcode]);

  useEffect(() => {
    const fetchAllBlocks = async () => {
      setIsLoadingBlocks(true);
      try {
        const response = await regionService.getAllBlocks();
        console.log('All blocks response:', response.data);
        setAllBlocks(response.data.data || []);
      } catch (error) {
        console.error('Error fetching all blocks:', error);
        setAllBlocks([]);
      } finally {
        setIsLoadingBlocks(false);
      }
    };
    fetchAllBlocks();
  }, []);

  if (!isOpen) return null;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setNewImages(files);
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setNewVideos(files);
  };

  const handleUploadMedia = async () => {
    // Trench media upload logic would go here
    console.log('Trench media upload not implemented yet');
  };

  const handleSave = async () => {
    const loadingToastId = showLoadingToast('Updating trench details...');
    try {
      const updateData = {
        name: editedTrench.name,
        trenchType: editedTrench.trenchType,
        trenchServiceType: editedTrench.trenchServiceType,
        strataType: editedTrench.strataType,
        trenchHeight: editedTrench.trenchHeight,
        trenchWidth: editedTrench.trenchWidth,
        trenchLength: editedTrench.trenchLength,
        numberOfDucts: editedTrench.numberOfDucts,
        locationA: editedTrench.locationA,
        locationB: editedTrench.locationB,
        pincode: editedTrench.pincode,
        ownershipType: editedTrench.ownershipType,
        isAcquire: editedTrench.isAcquire,
        startPit: editedTrench.startPit?._id,
        endPit: editedTrench.endPit?._id,
        acquireFrom: editedTrench.isAcquire ? editedTrench.acquireFrom : undefined,
        remarks: editedTrench.remarks,
      };

      // Call the update API
      await trenchService.updateTrench(trench._id, updateData);
     setTrenchUpdateFlag(!trenchUpdateFlag);
      dismissToast(loadingToastId);
      showSuccessToast('Trench details updated successfully!');

      // Update the local state and close edit mode
      onSave(editedTrench);
      setIsEditing(false);
      setActiveTab('details');
    } catch (error) {
      dismissToast(loadingToastId);
      showErrorToast('Failed to update trench details. Please try again.');
      console.error('Error updating trench:', error);
    }
  };

  const handleCancel = () => {
    setEditedTrench(trench);
    setIsEditing(false);
    setActiveTab('details');
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-[2000] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-600 to-red-600 p-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-white">
                {isEditing ? `Edit: ${trench.name}` : trench.name}
              </h2>
              <p className="text-orange-100 opacity-90">
                Trench ID: {trench._id?.slice(-8) || 'N/A'} • Block: {trench.block?.code || 'N/A'}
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
              className={`px-4 py-2 font-semibold rounded-t-lg transition-colors ${activeTab === 'details' ? 'bg-white text-orange-600' : 'text-white/80 hover:text-white'}`}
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
              className={`px-4 py-2 font-semibold rounded-t-lg transition-colors ${activeTab === 'edit' ? 'bg-white text-orange-600' : 'text-white/80 hover:text-white'}`}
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
          {activeTab === 'details' ? (
            <TrenchDetailModalDetails
              trench={trench}
              activeImageIndex={activeImageIndex}
              setActiveImageIndex={setActiveImageIndex}
              newImages={newImages}
              newVideos={newVideos}
              handleImageUpload={handleImageUpload}
              handleVideoUpload={handleVideoUpload}
              handleUploadMedia={handleUploadMedia}
            />
          ) : (
            <TrenchDetailModalEdit
              trench={trench}
              editedTrench={editedTrench}
              setEditedTrench={setEditedTrench}
              handleSave={handleSave}
              handleCancel={handleCancel}
            />
          )}
        </div>
      </div>
    </div>
  );
}
