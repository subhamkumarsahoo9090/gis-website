"use client";
import { useState, useEffect } from "react";
import { showSuccessToast, showErrorToast, showLoadingToast, dismissToast } from "@/utils/toast";
import { useAuth } from "@/context/contextProvider";
import { regionService } from "@/services/region.service";
import { PitCoordinateDetailModalDetails } from "./PitCoordinateDetailModalDetails";
import { PitCoordinateDetailModalEdit } from "./PitCoordinateDetailModalEdit";
import { pitCoordinatesService } from "@/services/pitCoordinates.service";
import { trenchService } from "@/services/trench.service";
import { DetailDrawer } from "./DetailDrawer";

interface PitCoordinateDetailModalProps {
  pitCoordinate: any;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedPitCoordinate: any) => void;
}

export function PitCoordinateDetailModal({ 
  pitCoordinate, 
  isOpen, 
  onClose, 
  onSave 
}: PitCoordinateDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'edit'>('details');
  const [isEditing, setIsEditing] = useState(false);
  const [editedPitCoordinate, setEditedPitCoordinate] = useState(pitCoordinate);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [trenchInfo, setTrenchInfo] = useState<any>(null);
  const [isLoadingTrench, setIsLoadingTrench] = useState(false);
  const [allTrenches, setAllTrenches] = useState<any[]>([]);
  const [isLoadingTrenches, setIsLoadingTrenches] = useState(false);
  const [editTrenchInfo, setEditTrenchInfo] = useState<any>(null);
  const [isLoadingEditTrench, setIsLoadingEditTrench] = useState(false);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [newVideos, setNewVideos] = useState<File[]>([]);
  const { pitCoordinateUpdateFlag, setPitCoordinateUpdateFlag } = useAuth();

  useEffect(() => {
    if (pitCoordinate.trenchPicked?._id) {
      setTrenchInfo(pitCoordinate.trenchPicked);
    }
  }, [pitCoordinate.trenchPicked]);

  useEffect(() => {
    const fetchAllTrenches = async () => {
      setIsLoadingTrenches(true);
      try {
        const response = await trenchService.getAllTrenches();
        setAllTrenches(response.data?.data || []);
      } catch (error) {
        console.error('Error fetching all trenches:', error);
        setAllTrenches([]);
      } finally {
        setIsLoadingTrenches(false);
      }
    };
    fetchAllTrenches();
  }, []);

  if (!isOpen) return null;

  const handleSave = async () => {
    const loadingToastId = showLoadingToast('Updating pit coordinate details...');
    try {
      const formData = new FormData();

      // Append pit coordinate data
      formData.append('name', editedPitCoordinate.name);
      formData.append('depth', editedPitCoordinate.depth.toString());
      formData.append('roadside', editedPitCoordinate.roadside);
      formData.append('roadoffset', editedPitCoordinate.roadoffset.toString());
      formData.append('latitude', editedPitCoordinate.latitude.toString());
      formData.append('longitude', editedPitCoordinate.longitude.toString());
      
      if (editedPitCoordinate.trenchPicked?._id) {
        formData.append('trenchPicked', editedPitCoordinate.trenchPicked._id);
      }

      // Call the update API (existing media stays on server)
      await pitCoordinatesService.updatePitCoordinate(pitCoordinate._id, formData);
      setPitCoordinateUpdateFlag(!pitCoordinateUpdateFlag);
      dismissToast(loadingToastId);
      showSuccessToast('Pit coordinate details updated successfully!');

      // Update the local state and close edit mode
      onSave(editedPitCoordinate);
      setIsEditing(false);
      setActiveTab('details');
    } catch (error) {
      dismissToast(loadingToastId);
      showErrorToast('Failed to update pit coordinate details. Please try again.');
      console.error('Error updating pit coordinate:', error);
    }
  };

  const handleCancel = () => {
    setEditedPitCoordinate(pitCoordinate);
    setIsEditing(false);
    setActiveTab('details');
  };

  const handleTrenchChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedTrenchId = e.target.value;
    const selectedTrench = allTrenches.find(t => t._id === selectedTrenchId);
    
    setEditedPitCoordinate({
      ...editedPitCoordinate, 
      trenchPicked: selectedTrench || null
    });

    if (selectedTrenchId) {
      setIsLoadingEditTrench(true);
      try {
        // Fetch detailed trench info if needed
        const response = await trenchService.getTrenchById(selectedTrenchId);
        console.log("Fetched Trench Info for Edit---->:", response.data);
        setEditTrenchInfo(response.data);
      } catch (error) {
        console.error('Error fetching trench info:', error);
        setEditTrenchInfo(null);
      } finally {
        setIsLoadingEditTrench(false);
      }
    } else {
      setEditTrenchInfo(null);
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
    if (newImages.length === 0 && newVideos.length === 0) return;

    const loadingToastId = showLoadingToast('Uploading media...');
    try {
      const formData = new FormData();
      
      // Append all existing data
      formData.append('name', pitCoordinate.name);
      formData.append('depth', pitCoordinate.depth.toString());
      formData.append('roadside', pitCoordinate.roadside);
      formData.append('roadoffset', pitCoordinate.roadoffset.toString());
      formData.append('latitude', pitCoordinate.latitude.toString());
      formData.append('longitude', pitCoordinate.longitude.toString());
      
      if (pitCoordinate.trenchPicked?._id) {
        formData.append('trenchPicked', pitCoordinate.trenchPicked._id);
      }

      // New files only — backend appends to existing media
      newImages.forEach((file) => {
        formData.append('images', file);
      });
      newVideos.forEach((file) => {
        formData.append('videos', file);
      });

      await pitCoordinatesService.updatePitCoordinate(pitCoordinate._id, formData);
      dismissToast(loadingToastId);
      showSuccessToast('Media uploaded successfully!');
      
      // Create blob URLs for preview
      const newImageUrls = newImages.map(f => URL.createObjectURL(f));
      const newVideoUrls = newVideos.map(f => URL.createObjectURL(f));
      
      onSave({ 
        ...pitCoordinate, 
        images: [...(pitCoordinate.images || []), ...newImageUrls], 
        videos: [...(pitCoordinate.videos || []), ...newVideoUrls] 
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
    <DetailDrawer
      title={isEditing ? `Edit: ${pitCoordinate.name}` : pitCoordinate.name}
      tag="Depth"
      subtitle={
        isEditing
          ? "Update depth specifications and trench"
          : "View depth specifications, location, trench and media"
      }
      onClose={onClose}
      record={pitCoordinate}
      fileName={`depth-${pitCoordinate.name || pitCoordinate._id || "export"}`}
      onModify={
        activeTab === "details"
          ? () => {
              setActiveTab("edit");
              setIsEditing(true);
            }
          : undefined
      }
    >
      {activeTab === "details" ? (
        <PitCoordinateDetailModalDetails
          pitCoordinate={pitCoordinate}
          activeImageIndex={activeImageIndex}
          setActiveImageIndex={setActiveImageIndex}
          trenchInfo={trenchInfo}
          isLoadingTrench={isLoadingTrench}
          newImages={newImages}
          newVideos={newVideos}
          handleImageUpload={handleImageUpload}
          handleVideoUpload={handleVideoUpload}
          handleUploadMedia={handleUploadMedia}
        />
      ) : (
        <PitCoordinateDetailModalEdit
          pitCoordinate={pitCoordinate}
          editedPitCoordinate={editedPitCoordinate}
          setEditedPitCoordinate={setEditedPitCoordinate}
          allTrenches={allTrenches}
          isLoadingTrenches={isLoadingTrenches}
          editTrenchInfo={editTrenchInfo}
          isLoadingEditTrench={isLoadingEditTrench}
          handleTrenchChange={handleTrenchChange}
          handleSave={handleSave}
          handleCancel={handleCancel}
        />
      )}
    </DetailDrawer>
  );
}