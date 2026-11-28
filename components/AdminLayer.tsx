"use client";
import { UserPlus } from "lucide-react";
import React from "react";
import { LuMapPinPlus } from "react-icons/lu";
import Link from "next/link";

const AdminLayer = () => {
  return (
    <div className="flex flex-col gap-2">
      <Link
        href="/users"
        className="w-full inline-flex items-center gap-2 px-3 py-2.5 bg-[#f3f4f6] hover:bg-[#e8eaee] text-gray-900 text-sm font-medium rounded-[6px] transition-colors duration-200"
      >
        <UserPlus size={18} color="black" />
        <span>User Management</span>
      </Link>
      <Link
        href="/regions"
        className="w-full inline-flex items-center gap-2 px-3 py-2.5 bg-[#f3f4f6] hover:bg-[#e8eaee] text-gray-900 text-sm font-medium rounded-[6px] transition-colors duration-200"
      >
        <LuMapPinPlus size={18} color="black" />
        <span>Add Region</span>
      </Link>
    </div>
  );
};

export default AdminLayer;
