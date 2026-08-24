

import { useState, useEffect } from "react";
import { regionService } from "@/services/region.service";
import { pitService } from "@/services/pit.service";
import { manholeService } from "@/services/manhole.service";
import { ManholeDetailModalEdit } from "./ManholeDetailModalEdit";
import { ManholeDetailModalDetails } from "./ManholeDetailModalDetails";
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
    <div className="fixed inset-0 bg-black/50 z-[2000] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-white">
                {isEditing ? `Edit: ${manhole.pit.name}` : manhole.pit.name}
              </h2>
              <p className="text-purple-100 opacity-90">
                Manhole Id: {manhole._id || 'N/A'}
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
        </div>
      </div>
    </div>
  );
}