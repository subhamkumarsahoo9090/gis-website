"use client";

import { useState } from "react";
import { regionService } from "@/services/region.service";
import { pitService } from "@/services/pit.service";
import { couplerService } from "@/services/coupler.service";
import { CouplerDetailModalEdit } from "./CouplerDetailModalEdit";
import { CouplerDetailModalDetails } from "./CouplerDetailModalDetails";
import { DetailDrawer } from "./DetailDrawer";
import { useAuth } from "@/context/contextProvider";
import { dismissToast, showErrorToast, showLoadingToast, showSuccessToast } from "@/utils/toast";

interface CouplerDetailModalProps {
  coupler: any;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedCoupler: any) => void;
}

export function CouplerDetailModal({ coupler, isOpen, onClose, onSave }: CouplerDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'edit'>('details');
  const [isEditing, setIsEditing] = useState(false);
  const [editedCoupler, setEditedCoupler] = useState(coupler);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [newVideos, setNewVideos] = useState<File[]>([]);
 const {couplerUpdateFlag,setCouplerUpdateFlag}=useAuth();
  if (!isOpen) return null;

  const handleSave = async () => {
    const loadingToastId = showLoadingToast('Updating coupler details...');
    try {
      const formData = new FormData();

      // Append coupler data
      formData.append('pit', editedCoupler.pit?._id || '');
      formData.append('couplerType', editedCoupler.couplerType || '');
      formData.append('makeAndSize', editedCoupler.makeAndSize || '');
      formData.append('nearestLandmark', editedCoupler.nearestLandmark || '');
      formData.append('centerLineDistance', editedCoupler.centerLineDistance?.toString() || '');
      formData.append('depth', editedCoupler.depth?.toString() || '');
      formData.append('roadside', editedCoupler.roadside || '');

      // Call the update API (keep existing media on server; don't send URL strings as file fields)
      await couplerService.updateCoupler(coupler._id, formData);

      // Update the local state
      onSave(editedCoupler);
      setIsEditing(false);
      setActiveTab('details');
      setCouplerUpdateFlag(!couplerUpdateFlag);
      dismissToast(loadingToastId);
      showSuccessToast('Coupler details updated successfully!');
    } catch (error) {
      dismissToast(loadingToastId);
      showErrorToast('Failed to update coupler details. Please try again.');
      console.error('Error updating coupler:', error);
    }
  };

  const handleCancel = () => {
    setEditedCoupler(coupler);
    setIsEditing(false);
    setActiveTab('details');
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
    const loadingToastId = showLoadingToast('Uploading coupler media...');
    if (newImages.length === 0 && newVideos.length === 0) {
      dismissToast(loadingToastId);
      return;
    }

    const existingCount = coupler.images?.length || 0;
    if (existingCount + newImages.length < 5) {
      dismissToast(loadingToastId);
      showErrorToast("Coupler must have at least 5 images in total (existing + new).");
      return;
    }

    try {
      const formData = new FormData();
      formData.append('pit', coupler.pit?._id || '');
      formData.append('depth', coupler.depth?.toString() || coupler.pit?.depth?.toString() || '');
      formData.append('roadside', coupler.roadside || coupler.pit?.roadside || '');
      formData.append('couplerType', coupler.couplerType?.toString() || '');
      formData.append('makeAndSize', coupler.makeAndSize?.toString() || '');
      formData.append('nearestLandmark', coupler.nearestLandmark?.toString() || '');
      formData.append('centerLineDistance', coupler.centerLineDistance?.toString() || '');

      // New files only — backend appends to existing media
      newImages.forEach((file) => {
        formData.append('images', file);
      });
      newVideos.forEach((file) => {
        formData.append('videos', file);
      });

      await couplerService.updateCoupler(coupler._id, formData);
      onSave({
        ...coupler,
        images: [...(coupler.images || []), ...newImages.map(f => URL.createObjectURL(f))],
        videos: [...(coupler.videos || []), ...newVideos.map(f => URL.createObjectURL(f))],
      });
      setNewImages([]);
      setNewVideos([]);
      setCouplerUpdateFlag(!couplerUpdateFlag);
      dismissToast(loadingToastId);
      showSuccessToast('Coupler media uploaded successfully!');
    } catch (error) {
      dismissToast(loadingToastId);
      showErrorToast('Failed to upload coupler media. Please try again.');
      console.error('Error uploading media:', error);
    }
  };

  return (
    <DetailDrawer
      title={isEditing ? `Edit: ${coupler.pit?.name || "Coupler"}` : coupler.pit?.name || "Coupler"}
      tag="Coupler"
      subtitle={isEditing ? "Update coupler specifications" : "View coupler specifications, location and media"}
      onClose={onClose}
      record={coupler}
      fileName={`coupler-${coupler.pit?.name || coupler._id || "export"}`}
      onModify={activeTab === "details" ? () => { setActiveTab("edit"); setIsEditing(true); } : undefined}
    >
      {activeTab === "details" ? (
        <CouplerDetailModalDetails
          coupler={coupler}
          activeImageIndex={activeImageIndex}
          setActiveImageIndex={setActiveImageIndex}
          newImages={newImages}
          newVideos={newVideos}
          handleImageUpload={handleImageUpload}
          handleVideoUpload={handleVideoUpload}
          handleUploadMedia={handleUploadMedia}
        />
      ) : (
        <CouplerDetailModalEdit
          editedCoupler={editedCoupler}
          setEditedCoupler={setEditedCoupler}
          handleSave={handleSave}
          handleCancel={handleCancel}
        />
      )}
    </DetailDrawer>
  );
}

export default CouplerDetailModal;