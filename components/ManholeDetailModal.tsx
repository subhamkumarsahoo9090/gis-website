

import { useState, useEffect } from "react";
import { regionService } from "@/services/region.service";
import { pitService } from "@/services/pit.service";
import { manholeService } from "@/services/manhole.service";
import { ManholeDetailModalEdit } from "./ManholeDetailModalEdit";
import { ManholeDetailModalDetails } from "./ManholeDetailModalDetails";
import { DetailDrawer } from "./DetailDrawer";
import { useAuth } from "@/context/contextProvider";

interface ManholeDetailModalProps {
  manhole: any;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedManhole: any) => void;
}

export function ManholeDetailModal({ manhole, isOpen, onClose, onSave }: ManholeDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'edit'>('details');
  const [isEditing, setIsEditing] = useState(false);
  const [editedManhole, setEditedManhole] = useState(manhole);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [editBlockInfo, setEditBlockInfo] = useState<any>(null);
  const [isLoadingEditBlock, setIsLoadingEditBlock] = useState(false);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [newVideos, setNewVideos] = useState<File[]>([]);
const {manholeUpdateFlag,setManholeUpdateFlag}=useAuth();

  if (!isOpen) return null;

  const handleSave = async () => {
    try {
      const formData = new FormData();

      // Append manhole data
      formData.append('pit', editedManhole.pit?._id || '');
      formData.append('typeOfManhole', editedManhole.typeOfManhole || '');
      formData.append('sizeOfManhole', editedManhole.sizeOfManhole || '');
      formData.append('nearestLandmark', editedManhole.nearestLandmark || '');
      formData.append('centreLineDistance', editedManhole.centreLineDistance?.toString() || '');
      formData.append('depth', editedManhole.depth?.toString() || '');
      formData.append('roadside', editedManhole.roadside || '');

      // Do not send URL strings as images/videos — backend keeps existing and merges new files
      // Call the update API
      await manholeService.updateManhole(manhole._id, formData);
setManholeUpdateFlag(!manholeUpdateFlag);
      // Update the local state and close edit mode
      onSave(editedManhole);
      setIsEditing(false);
      setActiveTab('details');
    } catch (error) {
      console.error('Error updating manhole:', error);
      // You might want to show an error message to the user here
    }
  };

  const handleCancel = () => {
    setEditedManhole(manhole);
    setIsEditing(false);
    setActiveTab('details');
  };

  const handleBlockCodeChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedBlockId = e.target.value;
    setEditedManhole({...editedManhole, pit: {...editedManhole.pit, blockcode: selectedBlockId}});

    if (selectedBlockId) {
      setIsLoadingEditBlock(true);
      try {
        const response = await regionService.getAllInfoByBlockcode(selectedBlockId);
        console.log('Edit block info response:', response.data);
        setEditBlockInfo(response.data);
      } catch (error) {
        console.error('Error fetching edit block info:', error);
        setEditBlockInfo(null);
      } finally {
        setIsLoadingEditBlock(false);
      }
    } else {
      setEditBlockInfo(null);
    }
  };

 



  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setNewImages(files);
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setNewVideos(files);
  };

  const handleUploadMedia = async () => {
    console.log(manhole,"====>")
    if (newImages.length === 0 && newVideos.length === 0) return;

    const existingCount = manhole.images?.length || 0;
    if (existingCount + newImages.length < 5) {
      alert("Manhole must have at least 5 images in total (existing + new).");
      return;
    }

    try {
      const formData = new FormData();
      formData.append('pit', manhole.pit?._id || '');
      formData.append('depth', manhole.depth?.toString() || manhole.pit?.depth?.toString() || '');
      formData.append('roadside', manhole.roadside || manhole.pit?.roadside || '');

      formData.append('typeOfManhole', manhole.typeOfManhole?.toString() || '');
      formData.append('sizeOfManhole', manhole.sizeOfManhole?.toString() || '');
      formData.append('nearestLandmark', manhole.nearestLandmark?.toString() || '');
      formData.append('centreLineDistance', manhole.centreLineDistance?.toString() || '');

      // New files only — backend appends to existing media
      newImages.forEach((file) => {
        formData.append('images', file);
      });
      newVideos.forEach((file) => {
        formData.append('videos', file);
      });

      await manholeService.updateManhole(manhole._id, formData);
      setManholeUpdateFlag(!manholeUpdateFlag);
      onSave({ ...manhole, images: [...(manhole.images || []), ...newImages.map(f => URL.createObjectURL(f))], videos: [...(manhole.videos || []), ...newVideos.map(f => URL.createObjectURL(f))] });
      setNewImages([]);
      setNewVideos([]);
    } catch (error) {
      console.error('Error uploading media:', error);
    }
  };

  return (
    <DetailDrawer
      title={isEditing ? `Edit: ${manhole.pit?.name || "Manhole"}` : manhole.pit?.name || "Manhole"}
      tag="Manhole"
      subtitle={isEditing ? "Update manhole specifications" : "View manhole specifications, location and media"}
      onClose={onClose}
      record={manhole}
      fileName={`manhole-${manhole.pit?.name || manhole._id || "export"}`}
      onModify={activeTab === "details" ? () => { setActiveTab("edit"); setIsEditing(true); } : undefined}
    >
      {activeTab === "details" ? (
        <ManholeDetailModalDetails
          manhole={manhole}
          activeImageIndex={activeImageIndex}
          setActiveImageIndex={setActiveImageIndex}
          newImages={newImages}
          newVideos={newVideos}
          handleImageUpload={handleImageUpload}
          handleVideoUpload={handleVideoUpload}
          handleUploadMedia={handleUploadMedia}
        />
      ) : (
        <ManholeDetailModalEdit
          editedManhole={editedManhole}
          setEditedManhole={setEditedManhole}
          handleSave={handleSave}
          handleCancel={handleCancel}
        />
      )}
    </DetailDrawer>
  );
}