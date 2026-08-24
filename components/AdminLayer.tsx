"use client";
import { UserPlus } from "lucide-react";
import React, { useState } from "react";
import AddRegionPopup from "./AddRegionPopup";
import { LuMapPinPlus } from "react-icons/lu";
import UserManagementDashboard from "./UserManagementDashboard";

const AdminLayer = () => {
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [showAddLocation, setShowAddLocation] = useState(false);
  return (
    <div className="gap-6 p-4">
      <button
        onClick={() => setIsPopupOpen(true)}
        type="button"
        className="w-full inline-flex items-center gap-2 px-4 py-2.5 bg-gray-200 text-black text-sm font-medium rounded-lg transition-colors duration-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      >
        <UserPlus size={18} color="black" />
        <span>User Management</span>
      </button>
      <button
        onClick={() => setShowAddLocation(true)}
        type="button"
        className="w-full inline-flex items-center gap-2 px-4 py-2.5 mt-2 bg-gray-200 text-black text-sm font-medium rounded-lg transition-colors duration-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      >
        <LuMapPinPlus size={18} color="black" />
        <span>Add Region</span>
      </button>

      <UserManagementDashboard
        open={isPopupOpen}
        onClose={() => setIsPopupOpen(false)}
      />
      <AddRegionPopup
        open={showAddLocation}
        onClose={() => setShowAddLocation(false)}
      />
    </div>
  );
};

export default AdminLayer;
