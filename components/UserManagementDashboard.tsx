"use client";
import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  Filter,
  Edit2,
  Trash2,
  ChevronUp,
  ChevronDown,
  UserPlus,
  User,
  Shield,
  ShieldCheck,
} from "lucide-react";
import { authService } from "@/services/auth.service";
import { regionService } from "@/services/region.service";
import { showErrorToast } from "@/utils/toast";

// --- Types & Interfaces ---
// Note: In a single-file React environment, we keep interfaces for clarity.
interface UserType {
  _id: string;
  name: string;
  email: string;
  password?: string; // Optional for display
  blockCodes: string[];
  role: "user" | "admin" | "superadmin";
  createdAt: string;
  __v: number;
}

interface BlockRow {
  _id: string;
  code?: string;
  name?: string;
}

function blockName(block: BlockRow | undefined, stored: string) {
  const name = String(block?.name || "").trim();
  if (name) return name;
  const code = String(block?.code || "").trim();
  if (code) return code;
  return stored.length > 12 ? `${stored.slice(0, 6)}…${stored.slice(-4)}` : stored;
}

function UserManagementDashboard() {
  const [users, setUsers] = useState<UserType[]>([]);
  const [blocks, setBlocks] = useState<BlockRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [sortConfig, setSortConfig] = useState<{
    key: keyof UserType;
    direction: "ascending" | "descending";
  } | null>({ key: "createdAt", direction: "descending" });

  useEffect(() => {
    fetchUsers();
    regionService
      .getAllBlocks()
      .then((response) => {
        const payload = response.data?.data ?? response.data;
        setBlocks(Array.isArray(payload) ? payload : []);
      })
      .catch(() => showErrorToast("Failed to load block names"));
  }, []);

  const blocksByKey = useMemo(() => {
    const map = new Map<string, BlockRow>();
    blocks.forEach((block) => {
      if (block?._id) map.set(String(block._id), block);
      if (block?.code) map.set(String(block.code), block);
    });
    return map;
  }, [blocks]);

  const labelForBlock = (stored: string) => blockName(blocksByKey.get(stored), stored);

  const fetchUsers = async () => {
    try {
      const response = await authService.getAllUsers();
      setUsers(response.data.users);
    } catch (error) {
      showErrorToast("Failed to fetch users");
    } finally {
      setLoading(false);
    }
  };
  const handleDeleteUser = (userId: string) => {
    setUsers(users.filter((user) => user._id !== userId));
  };

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.blockCodes.some((code) => {
        const label = labelForBlock(code);
        return (
          code.toLowerCase().includes(searchTerm.toLowerCase()) ||
          label.toLowerCase().includes(searchTerm.toLowerCase())
        );
      });

    const matchesRole = roleFilter === "all" || user.role === roleFilter;

    return matchesSearch && matchesRole;
  });

  const sortedUsers = [...filteredUsers].sort((a, b) => {
    if (!sortConfig) return 0;

    const { key, direction } = sortConfig;
    const aVal = a[key] ?? "";
    const bVal = b[key] ?? "";

    if (aVal < bVal) return direction === "ascending" ? -1 : 1;
    if (aVal > bVal) return direction === "ascending" ? 1 : -1;
    return 0;
  });

  const requestSort = (key: keyof UserType) => {
    let direction: "ascending" | "descending" = "ascending";
    if (
      sortConfig &&
      sortConfig.key === key &&
      sortConfig.direction === "ascending"
    ) {
      direction = "descending";
    }
    setSortConfig({ key, direction });
  };

  const getRoleBadge = (role: UserType["role"]) => {
    const config = {
      superadmin: {
        color: "bg-purple-100 text-purple-800 border border-purple-200",
        icon: <ShieldCheck className="w-4 h-4" />,
      },
      admin: {
        color: "bg-blue-100 text-blue-800 border border-blue-200",
        icon: <Shield className="w-4 h-4" />,
      },
      user: {
        color: "bg-green-100 text-green-800 border border-green-200",
        icon: <User className="w-4 h-4" />,
      },
    };

    return (
      <div
        className={`px-2 py-0.5 rounded-[6px] text-[11px] font-semibold inline-flex items-center gap-1 ${config[role].color}`}
      >
        {config[role].icon}
        {role.charAt(0).toUpperCase() + role.slice(1)}
      </div>
    );
  };

  return (
    <div className="px-4 py-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="min-w-0">
          <h1 className="text-lg font-semibold text-gray-900 leading-tight">
            User Management
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {sortedUsers.length} shown · {users.length} total
          </p>
        </div>
        <Link
          href="/users/new"
          className="shrink-0 bg-[#6B5FCF] text-white px-3 py-2 rounded-[6px] text-sm font-semibold hover:bg-[#5D4FBF] transition-colors duration-200 flex items-center gap-1.5"
        >
          <UserPlus className="w-4 h-4" />
          Add User
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">
        <StatCard label="Total" count={users.length} tone="text-[#6B5FCF]" />
        <StatCard
          label="Users"
          count={users.filter((u) => u.role === "user").length}
          tone="text-emerald-600"
        />
        <StatCard
          label="Admins"
          count={users.filter((u) => u.role === "admin").length}
          tone="text-blue-600"
        />
        <StatCard
          label="Super"
          count={users.filter((u) => u.role === "superadmin").length}
          tone="text-purple-600"
        />
      </div>

      <div className="bg-white border border-[#e6e8ee] rounded-[6px] overflow-hidden">
        <div className="flex flex-col sm:flex-row gap-2 p-3 border-b border-[#eef0f3] bg-white">
          <div className="flex-1 relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search name, email, or block"
              className="w-full h-9 pl-8 pr-3 text-sm border border-[#e6e8ee] rounded-[6px] focus:ring-2 focus:ring-[#6B5FCF]/30 focus:border-[#6B5FCF] outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="relative sm:w-40">
            <Filter className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <select
              className="w-full h-9 pl-8 pr-2 text-sm border border-[#e6e8ee] rounded-[6px] focus:ring-2 focus:ring-[#6B5FCF]/30 focus:border-[#6B5FCF] outline-none bg-white appearance-none"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="all">All roles</option>
              <option value="user">Users</option>
              <option value="admin">Admins</option>
              <option value="superadmin">Super admins</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className="bg-[#f7f8fa] border-b border-[#eef0f3]">
                <th className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500 w-14">
                  SR No
                </th>
                {[
                  { key: "name" as keyof UserType, label: "User" },
                  { key: "blockCodes" as keyof UserType, label: "Blocks" },
                  { key: "role" as keyof UserType, label: "Role" },
                ].map((column) => (
                  <th
                    key={column.key}
                    className="py-2.5 px-3 text-left text-xs font-semibold text-gray-500 cursor-pointer"
                    onClick={() => requestSort(column.key)}
                  >
                    <span className="inline-flex items-center gap-1">
                      {column.label}
                      {sortConfig?.key === column.key &&
                        (sortConfig.direction === "ascending" ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ))}
                    </span>
                  </th>
                ))}
                <th className="py-2.5 px-3 text-right text-xs font-semibold text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedUsers.map((user, index) => (
                <tr
                  key={user._id}
                  className="border-b border-[#f1f2f4] last:border-0 hover:bg-[#fafafa]"
                >
                  <td className="py-2.5 px-3 text-sm text-gray-500">{index + 1}</td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 shrink-0 rounded-[6px] bg-[#6B5FCF] text-white text-xs font-semibold flex items-center justify-center">
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-gray-900 truncate">
                          {user.name}
                        </div>
                        <div className="text-xs text-gray-500 truncate">
                          {user.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    {user.blockCodes.length > 0 ? (
                      <div className="flex flex-wrap gap-1 max-w-[360px]">
                        {user.blockCodes.map((code, idx) => {
                          const label = labelForBlock(code);
                          return (
                            <span
                              key={idx}
                              title={code}
                              className="inline-block px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded-[6px] text-[11px] font-medium border border-emerald-100"
                            >
                              {label}
                            </span>
                          );
                        })}
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">None</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3">{getRoleBadge(user.role)}</td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`/users/${user._id}/edit`}
                        className="p-1.5 text-[#6B5FCF] hover:bg-[#f3f1fb] rounded-[6px] transition-colors"
                        title="Edit user"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => handleDeleteUser(user._id)}
                        className={`p-1.5 rounded-[6px] transition-colors ${
                          user.role === "superadmin"
                            ? "text-gray-300 cursor-not-allowed"
                            : "text-red-600 hover:bg-red-50"
                        }`}
                        title={
                          user.role === "superadmin"
                            ? "Cannot delete superadmin"
                            : "Delete user"
                        }
                        disabled={user.role === "superadmin"}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {sortedUsers.length === 0 && (
          <div className="text-center py-10">
            <p className="text-sm text-gray-500">
              {loading ? "Loading users..." : "No users match this search"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

function StatCard({
  label,
  count,
  tone,
}: {
  label: string;
  count: number;
  tone: string;
}) {
  return (
    <div className="bg-white border border-[#e6e8ee] rounded-[6px] px-3 py-2">
      <p className="text-[11px] font-medium text-gray-500">{label}</p>
      <p className={`text-lg font-semibold leading-tight ${tone}`}>{count}</p>
    </div>
  );
}

export default UserManagementDashboard;
