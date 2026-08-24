"use client";

import { useState } from "react";
import { regionService } from "@/services/region.service";
import { pitService } from "@/services/pit.service";
import { couplerService } from "@/services/coupler.service";
import { CouplerDetailModalEdit } from "./CouplerDetailModalEdit";
import { CouplerDetailModalDetails } from "./CouplerDetailModalDetails";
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
    <div className="fixed inset-0 bg-black/50 z-[2000] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-600 to-orange-600 p-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-white">
                {isEditing ? `Edit: ${coupler.pit?.name || 'Coupler'}` : `${coupler.pit?.name || 'Coupler'}`}
              </h2>
              <p className="text-amber-100 opacity-90">
                Coupler Id: {coupler._id?.slice(-8) || 'N/A'}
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
              className={`px-4 py-2 font-semibold rounded-t-lg transition-colors ${activeTab === 'details' ? 'bg-white text-amber-600' : 'text-white/80 hover:text-white'}`}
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
              className={`px-4 py-2 font-semibold rounded-t-lg transition-colors ${activeTab === 'edit' ? 'bg-white text-amber-600' : 'text-white/80 hover:text-white'}`}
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
        </div>
      </div>
    </div>
  );
}

export default CouplerDetailModal;