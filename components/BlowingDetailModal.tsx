import { useState, useEffect } from "react";
import { regionService } from "@/services/region.service";
import { blowingManholesService } from "@/services/blowingManholes.service";
import SelectField from "./SelectField";
import { BlowingDetailModalDetails } from "./BlowingDetailModalDetails";
import { BlowingDetailModalEdit } from "./BlowingDetailModalEdit";
import { showSuccessToast, showErrorToast, showLoadingToast, dismissToast } from "@/utils/toast";
import { useAuth } from "@/context/contextProvider";

interface BlowingDetailModalProps {
  blowingManhole: any;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedBlowingManhole: any) => void;
}

export function BlowingDetailModal({ blowingManhole, isOpen, onClose, onSave }: BlowingDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'edit'>('details');
  const [isEditing, setIsEditing] = useState(false);
  const [editedBlowingManhole, setEditedBlowingManhole] = useState(blowingManhole);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [blockInfo, setBlockInfo] = useState<any>(null);
  const [isLoadingBlock, setIsLoadingBlock] = useState(false);
  const [allBlocks, setAllBlocks] = useState<any[]>([]);
  const [isLoadingBlocks, setIsLoadingBlocks] = useState(false);
  const [editBlockInfo, setEditBlockInfo] = useState<any>(null);
  const [isLoadingEditBlock, setIsLoadingEditBlock] = useState(false);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [newVideos, setNewVideos] = useState<File[]>([]);
  const {blowingManholesUpdateFlag,setBlowingManholesUpdateFlag}=useAuth();

  useEffect(() => {
    const fetchBlockInfo = async () => {
      if (blowingManhole.blockcode) {
        console.log('Calling API with blockcode:', blowingManhole.blockcode);
        setIsLoadingBlock(true);
        try {
          const response = await regionService.getAllInfoByBlockcode(blowingManhole.blockcode);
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
  }, [blowingManhole.blockcode]);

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

  const handleSave = async () => {
    const loadingToastId = showLoadingToast('Updating blowing manhole details...');
    try {
      const formData = new FormData();

      // Append blowing manhole data
      formData.append('name', editedBlowingManhole.name);
      formData.append('depth', editedBlowingManhole.depth.toString());
      formData.append('roadside', editedBlowingManhole.roadside);
      formData.append('roadoffset', editedBlowingManhole.roadoffset.toString());
      formData.append('latitude', editedBlowingManhole.latitude.toString());
      formData.append('longitude', editedBlowingManhole.longitude.toString());
      formData.append('blockcode', editedBlowingManhole.blockcode);
      formData.append('chainageNumber', editedBlowingManhole.chainageNumber.toString());
      formData.append('centreLineDistance', editedBlowingManhole.centreLineDistance.toString());
      formData.append('sizeOfManhole', editedBlowingManhole.sizeOfManhole);
      formData.append('typeOfManhole', editedBlowingManhole.typeOfManhole);

      // Call the update API (existing media stays on server unless new files are sent)
      await blowingManholesService.updateBlowingManhole(blowingManhole._id, formData);
      setBlowingManholesUpdateFlag(!blowingManholesUpdateFlag);
      dismissToast(loadingToastId);
      showSuccessToast('Blowing manhole details updated successfully!');

      // Update the local state and close edit mode
      onSave(editedBlowingManhole);
      setIsEditing(false);
      setActiveTab('details');
    } catch (error) {
      dismissToast(loadingToastId);
      showErrorToast('Failed to update blowing manhole details. Please try again.');
      console.error('Error updating blowing manhole:', error);
    }
  };

  const handleCancel = () => {
    setEditedBlowingManhole(blowingManhole);
    setIsEditing(false);
    setActiveTab('details');
  };

  const handleBlockCodeChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedBlockId = e.target.value;
    setEditedBlowingManhole({...editedBlowingManhole, blockcode: selectedBlockId});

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

  const handleLandmarkUpdate = async (
    landmarks: { name?: string; image?: string; latitude?: number; longitude?: number; _id?: string }[],
    landmarkImageFiles?: { index: number; file: File }[]
  ) => {
    const loadingToastId = showLoadingToast('Updating landmarks...');
    try {
      const formData = new FormData();

      formData.append('name', blowingManhole.name);
      formData.append('depth', blowingManhole.depth.toString());
      formData.append('roadside', blowingManhole.roadside);
      formData.append('roadoffset', blowingManhole.roadoffset.toString());
      formData.append('latitude', blowingManhole.latitude.toString());
      formData.append('longitude', blowingManhole.longitude.toString());
      formData.append('blockcode', blowingManhole.blockcode);
      formData.append('chainageNumber', blowingManhole.chainageNumber.toString());
      formData.append('centreLineDistance', blowingManhole.centreLineDistance.toString());
      formData.append('sizeOfManhole', blowingManhole.sizeOfManhole);
      formData.append('typeOfManhole', blowingManhole.typeOfManhole);

      /* Existing image URLs (match mobile: existingImages) */
      if (blowingManhole.images && blowingManhole.images.length > 0) {
        blowingManhole.images.forEach((image: string) => formData.append('existingImages', image));
      }
      /* Existing video URLs (match mobile: existingVideos) */
      if (blowingManhole.videos && blowingManhole.videos.length > 0) {
        blowingManhole.videos.forEach((video: string) => formData.append('existingVideos', video));
      }

      /* Landmarks JSON: name, latitude, longitude only (no image - match mobile) */
      const validLandmarks = landmarks.filter(
        (lm, i) => lm.name && (lm.image || landmarkImageFiles?.some((f) => f.index === i))
      );
      formData.append(
        'landmarks',
        JSON.stringify(
          validLandmarks.map((lm) => ({
            name: lm.name,
            latitude: lm.latitude,
            longitude: lm.longitude,
          }))
        )
      );

      /* Landmark images: use key "landmark" for all, one per landmark in order (match mobile) */
      const landmarkFilesByIndex = new Map(landmarkImageFiles?.map(({ index, file }) => [index, file]) ?? []);
      for (let i = 0; i < landmarks.length; i++) {
        const lm = landmarks[i];
        if (!lm.name) continue;
        let file = landmarkFilesByIndex.get(i);
        if (!file && lm.image && lm.image.startsWith('http')) {
          try {
            const res = await fetch(lm.image);
            const blob = await res.blob();
            file = new File([blob], `landmark_${i}.jpg`, { type: blob.type || 'image/jpeg' });
          } catch {
            showErrorToast(`Could not use existing image for ${lm.name}. Please select a new image.`);
            dismissToast(loadingToastId);
            return;
          }
        }
        if (file) {
          formData.append('landmark', file);
        }
      }

      await blowingManholesService.updateBlowingManhole(blowingManhole._id, formData);
      setBlowingManholesUpdateFlag(!blowingManholesUpdateFlag);
      dismissToast(loadingToastId);
      showSuccessToast('Landmarks updated successfully!');
      onSave({ ...blowingManhole, landmarks });
    } catch (error) {
      dismissToast(loadingToastId);
      showErrorToast('Failed to update landmarks. Please try again.');
      console.error('Error updating landmarks:', error);
    }
  };

  const handleUploadMedia = async () => {
    if (newImages.length === 0 && newVideos.length === 0) return;

    const loadingToastId = showLoadingToast('Uploading media...');
    try {
      const formData = new FormData();
      formData.append('name', blowingManhole.name);
      formData.append('depth', blowingManhole.depth.toString());
      formData.append('roadside', blowingManhole.roadside);
      formData.append('roadoffset', blowingManhole.roadoffset.toString());
      formData.append('latitude', blowingManhole.latitude.toString());
      formData.append('longitude', blowingManhole.longitude.toString());
      formData.append('blockcode', blowingManhole.blockcode);
      formData.append('chainageNumber', blowingManhole.chainageNumber.toString());
      formData.append('centreLineDistance', blowingManhole.centreLineDistance.toString());
      formData.append('sizeOfManhole', blowingManhole.sizeOfManhole);
      formData.append('typeOfManhole', blowingManhole.typeOfManhole);

      // New files only — backend appends to existing media
      newImages.forEach((file) => {
        formData.append('images', file);
      });
      newVideos.forEach((file) => {
        formData.append('videos', file);
      });

      await blowingManholesService.updateBlowingManhole(blowingManhole._id, formData);
      setBlowingManholesUpdateFlag(!blowingManholesUpdateFlag);
      dismissToast(loadingToastId);
      showSuccessToast('Media uploaded successfully!');
      onSave({ ...blowingManhole, images: [...(blowingManhole.images || []), ...newImages.map(f => URL.createObjectURL(f))], videos: [...(blowingManhole.videos || []), ...newVideos.map(f => URL.createObjectURL(f))] });
      setNewImages([]);
      setNewVideos([]);
    } catch (error) {
      dismissToast(loadingToastId);
      showErrorToast('Failed to upload media. Please try again.');
      console.error('Error uploading media:', error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-[2000] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-orange-600 to-red-600 p-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-white">
                {isEditing ? `Edit: ${blowingManhole.name}` : blowingManhole.name}
              </h2>
              <p className="text-orange-100 opacity-90">
                Blowing Manhole ID: {blowingManhole._id?.slice(-8) || 'N/A'} • Block: {blowingManhole.blockcode || 'N/A'}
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
            <BlowingDetailModalDetails
              blowingManhole={blowingManhole}
              activeImageIndex={activeImageIndex}
              setActiveImageIndex={setActiveImageIndex}
              blockInfo={blockInfo}
              isLoadingBlock={isLoadingBlock}
              newImages={newImages}
              newVideos={newVideos}
              handleImageUpload={handleImageUpload}
              handleVideoUpload={handleVideoUpload}
              handleUploadMedia={handleUploadMedia}
              onLandmarkUpdate={handleLandmarkUpdate}
            />
          ) : (
            <BlowingDetailModalEdit
              blowingManhole={blowingManhole}
              editedBlowingManhole={editedBlowingManhole}
              setEditedBlowingManhole={setEditedBlowingManhole}
              allBlocks={allBlocks}
              isLoadingBlocks={isLoadingBlocks}
              editBlockInfo={editBlockInfo}
              isLoadingEditBlock={isLoadingEditBlock}
              handleBlockCodeChange={handleBlockCodeChange}
              handleSave={handleSave}
              handleCancel={handleCancel}
            />
          )}
        </div>
      </div>
    </div>
  );
}
