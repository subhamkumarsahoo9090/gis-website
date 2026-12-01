import { useState, useEffect } from "react";
import { ofcService } from "@/services/ofc.service";
import { OfcDetailModalDetails } from "./OfcDetailModalDetails";
import { OfcDetailModalEdit } from "./OfcDetailModalEdit";
import { DetailDrawer } from "./DetailDrawer";
import { showSuccessToast, showErrorToast, showLoadingToast, dismissToast } from "@/utils/toast";
import { useAuth } from "@/context/contextProvider";

interface OfcDetailModalProps {
  ofc: any;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedOfc: any) => void;
  startEndIdentifer: "start" | "end";
}

export function OfcDetailModal({ ofc, isOpen, onClose, onSave,startEndIdentifer }: OfcDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'edit'>('details');
  const [isEditing, setIsEditing] = useState(false);
  const [editedOfc, setEditedOfc] = useState(ofc);
const {ofcUpdateFlag,setOfcUpdateFlag}=useAuth();
  useEffect(() => {
    setEditedOfc(ofc);
  }, [ofc]);

  if (!isOpen) return null;

  const handleSave = async () => {
    const loadingToastId = showLoadingToast('Updating OFC details...');
    try {
      const updateData = {
        startManholePit: editedOfc.startManholePit._id,
        endManholePit: editedOfc.endManholePit._id,
        makeAndSize: editedOfc.makeAndSize,
        typeOfOFC: editedOfc.typeOfOFC,
        drumId: editedOfc.drumId,
        startReading: editedOfc.startReading,
        endReading: editedOfc.endReading,
      };

      // Call the update API
      await ofcService.updateOFC(ofc._id, updateData);

      dismissToast(loadingToastId);
      showSuccessToast('OFC details updated successfully!');
       setOfcUpdateFlag(!ofcUpdateFlag);
      // Update the local state and close edit mode
      onSave(editedOfc);
      setIsEditing(false);
      setActiveTab('details');
    } catch (error: any) {
      dismissToast(loadingToastId);

      const errorMessage =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to update OFC details.';

      showErrorToast(errorMessage);

      console.error('Error updating OFC:', error);
    }
  };

  const handleCancel = () => {
    setEditedOfc(ofc);
    setIsEditing(false);
    setActiveTab('details');
  };

  return (
    <DetailDrawer
      title={isEditing ? "Edit: OFC Details" : "OFC Details"}
      tag="OFC"
      subtitle={isEditing ? "Update OFC specifications" : "View OFC specifications, readings and media"}
      onClose={onClose}
      record={ofc}
      fileName={`ofc-${ofc.name || ofc._id || "export"}`}
      onModify={activeTab === "details" ? () => { setActiveTab("edit"); setIsEditing(true); } : undefined}
    >
      {activeTab === "details" ? (
        <OfcDetailModalDetails ofc={ofc} />
      ) : (
        <OfcDetailModalEdit
          editedOfc={editedOfc}
          setEditedOfc={setEditedOfc}
          handleSave={handleSave}
          handleCancel={handleCancel}
          startEndIdentifer={startEndIdentifer}
        />
      )}
    </DetailDrawer>
  );
}
