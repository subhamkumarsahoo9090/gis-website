"use client";
import { UserPlus } from "lucide-react";
import React from "react";
import { LuMapPinPlus } from "react-icons/lu";
import Link from "next/link";

const AdminLayer = () => {
  return (
    <div className="flex flex-col gap-1">
      <Link
        href="/users"
        className="w-full inline-flex items-center gap-2 px-2.5 py-1.5 bg-[#f6f7f9] hover:bg-[#eef0f4] text-gray-800 text-[13px] font-medium whitespace-nowrap rounded-[6px] transition-colors duration-200"
      >
        <UserPlus size={15} className="text-[#6B5FCF]" />
        <span>User Management</span>
      </Link>
      <Link
        href="/regions"
        className="w-full inline-flex items-center gap-2 px-2.5 py-1.5 bg-[#f6f7f9] hover:bg-[#eef0f4] text-gray-800 text-[13px] font-medium whitespace-nowrap rounded-[6px] transition-colors duration-200"
      >
        <LuMapPinPlus size={15} className="text-[#6B5FCF]" />
        <span>Add State</span>
      </Link>
    </div>
  );
};

export default AdminLayer;
