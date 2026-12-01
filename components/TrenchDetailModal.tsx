import { useState, useEffect } from "react";
import { regionService } from "@/services/region.service";
import { trenchService } from "@/services/trench.service";
import SelectField from "./SelectField";
import { TrenchDetailModalDetails } from "./TrenchDetailModalDetails";
import { TrenchDetailModalEdit } from "./TrenchDetailModalEdit";
import { DetailDrawer } from "./DetailDrawer";
import { showSuccessToast, showErrorToast, showLoadingToast, dismissToast } from "@/utils/toast";
import { useAuth } from "@/context/contextProvider";
import { refId } from "@/lib/refId";

interface TrenchDetailModalProps {
  trench: any;
  pitCoordinates?: any[];
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedTrench: any) => void;
}

export function TrenchDetailModal({ trench, pitCoordinates = [], isOpen, onClose, onSave }: TrenchDetailModalProps) {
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
      const blockId = refId(trench.blockcode);
      if (blockId) {
        setIsLoadingBlock(true);
        try {
          const response = await regionService.getAllInfoByBlockcode(blockId);
          setBlockInfo(response.data);
        } catch (error) {
          console.error('Error fetching block info:', error);
          setBlockInfo(null);
        } finally {
          setIsLoadingBlock(false);
        }
      } else {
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
    <DetailDrawer
      title={isEditing ? `Edit: ${trench.name}` : trench.name}
      tag="Trench"
      subtitle={isEditing ? "Update trench specifications" : "View trench specifications, depth profile, pits and media"}
      onClose={onClose}
      record={trench}
      fileName={`trench-${trench.name || trench._id || "export"}`}
      onModify={activeTab === "details" ? () => { setActiveTab("edit"); setIsEditing(true); } : undefined}
    >
      {activeTab === "details" ? (
        <TrenchDetailModalDetails
          trench={trench}
          pitCoordinates={pitCoordinates}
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
    </DetailDrawer>
  );
}
