import { useState, useEffect } from "react";
import { regionService } from "@/services/region.service";
import { pitService } from "@/services/pit.service";
import SelectField from "./SelectField";
import { PitDetailModalDetails } from "./PitDetailModalDetails";
import { PitDetailModalEdit } from "./PitDetailModalEdit";
import { showSuccessToast, showErrorToast, showLoadingToast, dismissToast } from "@/utils/toast";
import { useAuth } from "@/context/contextProvider";

interface PitDetailModalProps {
  pit: any;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedPit: any) => void;
}

export function PitDetailModal({ pit, isOpen, onClose, onSave }: PitDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'edit'>('details');
  const [isEditing, setIsEditing] = useState(false);
  const [editedPit, setEditedPit] = useState(pit);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [blockInfo, setBlockInfo] = useState<any>(null);
  const [isLoadingBlock, setIsLoadingBlock] = useState(false);
  const [allBlocks, setAllBlocks] = useState<any[]>([]);
  const [isLoadingBlocks, setIsLoadingBlocks] = useState(false);
  const [editBlockInfo, setEditBlockInfo] = useState<any>(null);
  const [isLoadingEditBlock, setIsLoadingEditBlock] = useState(false);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [newVideos, setNewVideos] = useState<File[]>([]);
const {pitUpdateFlag,setPitUpdateFlag}=useAuth();
  useEffect(() => {
    const fetchBlockInfo = async () => {
      if (pit.blockcode) {
        console.log('Calling API with blockcode:', pit.blockcode);
        setIsLoadingBlock(true);
        try {
          const response = await regionService.getAllInfoByBlockcode(pit.blockcode);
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
  }, [pit.blockcode]);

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
    const loadingToastId = showLoadingToast('Updating pit details...');
    try {
      const formData = new FormData();

      // Append pit data
      formData.append('name', editedPit.name);
      formData.append('depth', editedPit.depth.toString());
      formData.append('roadside', editedPit.roadside);
      formData.append('roadoffset', editedPit.roadoffset.toString());
      formData.append('latitude', editedPit.latitude.toString());
      formData.append('longitude', editedPit.longitude.toString());
      formData.append('blockcode', editedPit.blockcode);
      formData.append('chainageNumber', editedPit.chainageNumber.toString());

      // Append existing images and videos as existing* (backend keeps these)
      if (editedPit.images && editedPit.images.length > 0) {
        editedPit.images.forEach((image: string) => {
          formData.append('existingImages', image);
        });
      }

      if (editedPit.videos && editedPit.videos.length > 0) {
        editedPit.videos.forEach((video: string) => {
          formData.append('existingVideos', video);
        });
      }

      // Call the update API
      await pitService.updatePit(pit._id, formData);
      setPitUpdateFlag(!pitUpdateFlag);
      dismissToast(loadingToastId);
      showSuccessToast('Pit details updated successfully!');

      // Update the local state and close edit mode
      onSave(editedPit);
      setIsEditing(false);
      setActiveTab('details');
    } catch (error) {
      dismissToast(loadingToastId);
      showErrorToast('Failed to update pit details. Please try again.');
      console.error('Error updating pit:', error);
    }
  };

  const handleCancel = () => {
    setEditedPit(pit);
    setIsEditing(false);
    setActiveTab('details');
  };

  const handleBlockCodeChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedBlockId = e.target.value;
    setEditedPit({...editedPit, blockcode: selectedBlockId});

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

      formData.append('name', pit.name);
      formData.append('depth', pit.depth.toString());
      formData.append('roadside', pit.roadside);
      formData.append('roadoffset', pit.roadoffset.toString());
      formData.append('latitude', pit.latitude.toString());
      formData.append('longitude', pit.longitude.toString());
      formData.append('blockcode', pit.blockcode);
      formData.append('chainageNumber', pit.chainageNumber.toString());

      /* Existing image URLs (match mobile: existingImages) */
      if (pit.images && pit.images.length > 0) {
        pit.images.forEach((image: string) => formData.append('existingImages', image));
      }
      /* Existing video URLs (match mobile: existingVideos) */
      if (pit.videos && pit.videos.length > 0) {
        pit.videos.forEach((video: string) => formData.append('existingVideos', video));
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

      await pitService.updatePit(pit._id, formData);
      setPitUpdateFlag(!pitUpdateFlag);
      dismissToast(loadingToastId);
      showSuccessToast('Landmarks updated successfully!');
      onSave({ ...pit, landmarks });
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
      formData.append('name', pit.name);
      formData.append('depth', pit.depth.toString());
      formData.append('roadside', pit.roadside);
      formData.append('roadoffset', pit.roadoffset.toString());
      formData.append('latitude', pit.latitude.toString());
      formData.append('longitude', pit.longitude.toString());
      formData.append('blockcode', pit.blockcode);
      formData.append('chainageNumber', pit.chainageNumber.toString());

      // Keep existing URLs (backend field names)
      if (pit.images && pit.images.length > 0) {
        pit.images.forEach((image: string) => {
          formData.append('existingImages', image);
        });
      }
      if (pit.videos && pit.videos.length > 0) {
        pit.videos.forEach((video: string) => {
          formData.append('existingVideos', video);
        });
      }

      // New files only under images/videos (multer)
      newImages.forEach((file) => {
        formData.append('images', file);
      });
      newVideos.forEach((file) => {
        formData.append('videos', file);
      });

      await pitService.updatePit(pit._id, formData);
      setPitUpdateFlag(!pitUpdateFlag);
      dismissToast(loadingToastId);
      showSuccessToast('Media uploaded successfully!');
      onSave({
        ...pit,
        images: [...(pit.images || []), ...newImages.map(f => URL.createObjectURL(f))],
        videos: [...(pit.videos || []), ...newVideos.map(f => URL.createObjectURL(f))],
      });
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
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-white">
                {isEditing ? `Edit: ${pit.name}` : pit.name}
              </h2>
              <p className="text-purple-100 opacity-90">
                Pit ID: {pit._id?.slice(-8) || 'N/A'} • Block: {pit.blockcode || 'N/A'}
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
              className={`px-4 py-2 font-semibold rounded-t-lg transition-colors ${activeTab === 'details' ? 'bg-white text-purple-600' : 'text-white/80 hover:text-white'}`}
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
              className={`px-4 py-2 font-semibold rounded-t-lg transition-colors ${activeTab === 'edit' ? 'bg-white text-purple-600' : 'text-white/80 hover:text-white'}`}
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
            <PitDetailModalDetails
              pit={pit}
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
            <PitDetailModalEdit
              pit={pit}
              editedPit={editedPit}
              setEditedPit={setEditedPit}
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