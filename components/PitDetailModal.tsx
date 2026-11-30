import { useState, useEffect, useRef } from "react";
import { regionService } from "@/services/region.service";
import { pitService } from "@/services/pit.service";
import SelectField from "./SelectField";
import { PitDetailModalDetails } from "./PitDetailModalDetails";
import { PitDetailModalEdit } from "./PitDetailModalEdit";
import { showSuccessToast, showErrorToast, showLoadingToast, dismissToast } from "@/utils/toast";
import { useAuth } from "@/context/contextProvider";
import { refId } from "@/lib/refId";

interface PitDetailModalProps {
  pit: any;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedPit: any) => void;
}

export function PitDetailModal({ pit, isOpen, onClose, onSave }: PitDetailModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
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
    if (isOpen) panelRef.current?.focus({ preventScroll: true });
  }, [isOpen]);

  useEffect(() => {
    const fetchBlockInfo = async () => {
      const blockId = refId(pit.blockcode);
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
      formData.append('blockcode', refId(editedPit.blockcode));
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
      formData.append('blockcode', refId(pit.blockcode));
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
      formData.append('blockcode', refId(pit.blockcode));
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
    <div className="fixed inset-0 z-[2000]">
      <button
        type="button"
        aria-label="Close details"
        className="absolute inset-0 bg-slate-900/35 backdrop-blur-sm pit-backdrop"
        onClick={onClose}
      />
      <div
        className="absolute right-0 bottom-0 z-10 bg-white border-l border-[#e6e8ee] shadow-2xl flex flex-col pit-drawer outline-none"
        style={{ top: 0, width: "40vw" }}
        tabIndex={-1}
        ref={panelRef}
      >
        <style>{`
          @keyframes pit-drawer-in {
            from { transform: translateX(100%); }
            to { transform: translateX(0); }
          }
          .pit-drawer { animation: pit-drawer-in 0.28s ease-out; }
          @keyframes pit-backdrop-in {
            from { opacity: 0; }
            to { opacity: 1; }
          }
          .pit-backdrop { animation: pit-backdrop-in 0.28s ease-out; }
        `}</style>
        <div className="h-1 bg-gradient-to-r from-[#6B5FCF] via-indigo-500 to-sky-400" />
        <div className="px-4 py-3 border-b border-[#eef0f3] bg-gradient-to-b from-[#f5f3ff] to-white">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-gray-900 truncate">
                  {isEditing ? `Edit: ${pit.name}` : pit.name}
                </h2>
                <span className="shrink-0 px-2 py-0.5 rounded-[6px] text-[10px] font-semibold uppercase tracking-wide bg-[#6B5FCF]/10 text-[#6B5FCF]">
                  Pit
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5 truncate">
                {isEditing
                  ? "Update pit specifications, block assignment and features"
                  : "View pit specifications, location, features and media"}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 text-gray-500 hover:text-gray-800 p-1.5 rounded-[6px] hover:bg-white hover:shadow-sm hover:rotate-90 transition-all duration-200"
              aria-label="Close"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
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

        {activeTab === "details" && (
          <div className="px-4 py-2.5 border-t border-[#eef0f3] bg-[#f6f7f9] flex items-center justify-end">
            <button
              type="button"
              onClick={() => { setActiveTab("edit"); setIsEditing(true); }}
              className="h-9 px-4 text-sm font-semibold rounded-[6px] text-white bg-gradient-to-r from-[#6B5FCF] to-indigo-500 shadow-md shadow-indigo-200 hover:from-[#5a4fbf] hover:to-indigo-600 transition-all duration-200"
            >
              Modify Details
            </button>
          </div>
        )}
      </div>
    </div>
  );
}