"use client";
import React, { useState, useEffect } from "react";
import {
  Search,
  Filter,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  ChevronUp,
  ChevronDown,
  UserPlus,
  User,
  Shield,
  ShieldCheck,
  X,
  Tag, 
  Plus, 
  XCircle,
  Check,
  ChevronsUpDown
} from "lucide-react";
import { authService } from "@/services/auth.service";
import { regionService } from "@/services/region.service";
import { showSuccessToast, showErrorToast, showLoadingToast, dismissToast } from "@/utils/toast";
import BlockCodesMultiSelect from "./BlockCodesMultiSelect";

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

interface CreateUserPopupProps {
  open: boolean;
  onClose: () => void;
  onUserCreate: (user: Omit<UserType, "_id" | "createdAt" | "__v">) => void;
  mode?: "create" | "edit";
  userData?: UserType | null;
  blockCodes: any[];
}

interface ManageUserPopupProps {
  open: boolean;
  onClose: () => void;
}

interface UserManagementDashboardProps {
  open: boolean;
  onClose: () => void;
}
// --- Styles for Animations ---
const GlobalStyles = () => (
  <style>{`
    @keyframes slide-up {
      from { transform: translateY(20px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }
    @keyframes fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    .animate-slide-up {
      animation: slide-up 0.3s ease-out forwards;
    }
    .animate-fade-in {
      animation: fade-in 0.3s ease-out forwards;
    }
  `}</style>
);

// --- Components ---

const CreateUserPopup: React.FC<CreateUserPopupProps> = ({
  open,
  onClose,
  onUserCreate,
  mode = "create",
  userData,
  blockCodes,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    blockCodes: [] as string[],
    role: "user" as UserType["role"],
  });

  useEffect(() => {
    if (mode === "edit" && userData) {
      setFormData({
        name: userData.name,
        email: userData.email,
        password: userData.password || "",
        blockCodes: userData.blockCodes,
        role: userData.role,
      });
    } else {
      setFormData({
        name: "",
        email: "",
        password: "",
        blockCodes: [],
        role: "user",
      });
    }
  }, [mode, userData, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUserCreate(formData);
    onClose();
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleBlockCodesChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedOptions = Array.from(e.target.selectedOptions, option => option.value);
    setFormData((prev) => ({
      ...prev,
      blockCodes: selectedOptions,
    }));
  };

  const getRoleIcon = (role: UserType["role"]) => {
    switch (role) {
      case "superadmin":
        return <ShieldCheck className="w-5 h-5 text-purple-600" />;
      case "admin":
        return <Shield className="w-5 h-5 text-blue-600" />;
      default:
        return <User className="w-5 h-5 text-gray-600" />;
    }
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="bg-gradient-to-br from-white to-gray-50 rounded-2xl shadow-2xl p-8 w-full max-w-md relative animate-slide-up z-10" onClick={(e) => e.stopPropagation()}>
        <button
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full p-1 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
          onClick={onClose}
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center justify-center mb-6">
          <div className="bg-gradient-to-r from-blue-500 to-indigo-600 p-3 rounded-full">
            <UserPlus className="w-6 h-6 text-white" />
          </div>
        </div>

        <h2 className="text-2xl font-bold mb-2 text-center bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
          {mode === "create" ? "Create New User" : "Edit User"}
        </h2>
        <p className="text-gray-500 text-center mb-6">
          {mode === "create"
            ? "Add a new user to the system"
            : "Update user information"}
        </p>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-semibold mb-2 text-gray-700 flex items-center">
              <User className="w-4 h-4 mr-2" />
              Full Name
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none transition-all bg-white shadow-sm"
              placeholder="Enter full name"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-gray-700">
              Email Address
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none transition-all bg-white shadow-sm"
              placeholder="Enter email address"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-2 text-gray-700 flex items-center justify-between">
              <span>Password</span>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-gray-400 hover:text-gray-600"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </label>
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none transition-all bg-white shadow-sm"
              placeholder="Enter password"
              required
              minLength={6}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-gray-700">
              Role
            </label>
            <div className="relative">
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none transition-all bg-white shadow-sm appearance-none"
              >
                <option value="user">User</option>
                <option value="admin">Admin</option>
                <option value="superadmin">Super Admin</option>
              </select>
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
                {getRoleIcon(formData.role as UserType["role"])}
              </div>
            </div>
          </div>

  <div className="animate-fade-in">
    <BlockCodesMultiSelect
      label="Block Codes"
      placeholder="Search and select block codes..."
      options={blockCodes}
      value={formData.blockCodes}
      onChange={(selectedIds) =>
        setFormData(prev => ({ ...prev, blockCodes: selectedIds }))
      }
      required
      showCount
      maxSelections={10}

    />
  </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-gray-300 text-gray-700 font-semibold py-3 rounded-xl hover:bg-gray-50 transition-all duration-200 shadow-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold py-3 rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              {mode === "create" ? "Create User" : "Update User"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

function UserManagementDashboard({
  open,
  onClose,
}: UserManagementDashboardProps) {
  const [users, setUsers] = useState<UserType[]>([]);
  const [loading, setLoading] = useState(true);

  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [sortConfig, setSortConfig] = useState<{
    key: keyof UserType;
    direction: "ascending" | "descending";
  } | null>({ key: "createdAt", direction: "descending" });
  const [popupMode, setPopupMode] = useState<"create" | "edit">("create");
  const [editingUser, setEditingUser] = useState<UserType | null>(null);
  const [getAllBlockCodes, setGetAllBlockCodes] = useState<any>([]);

  useEffect(() => {
    if (open) {
      fetchUsers();
      fetchAllBlockCodes();
    }
  }, [open]);

  if (!open) return null;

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
  const fetchAllBlockCodes = async () => {
    try {
      const response = await regionService.getAllBlocks();
      setGetAllBlockCodes(response.data.data);
    } catch (error) {
      showErrorToast("Failed to fetch block codes");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (userData: Omit<UserType, "_id" | "createdAt" | "__v">) => {
    if (popupMode === "edit" && editingUser) {
      try {
        const loadingToast = showLoadingToast("Updating user...");
        await authService.updateUserProfile(editingUser._id, userData);
        dismissToast(loadingToast);
        showSuccessToast("User updated successfully");
        fetchUsers(); // Refresh the list
      } catch (error) {
        showErrorToast("Failed to update user");
      }
    } else if (popupMode === "create") {
      try {
        const loadingToast = showLoadingToast("Creating user...");
        await authService.createUser(userData);
        dismissToast(loadingToast);
        showSuccessToast("User created successfully");
        fetchUsers(); // Refresh the list
      } catch (error) {
        showErrorToast("Failed to create user");
      }
    }
  };

  const handleEditUser = (user: UserType) => {
    setEditingUser(user);
    setPopupMode("edit");
    setIsPopupOpen(true);
  };

  const handleDeleteUser = (userId: string) => {
    setUsers(users.filter((user) => user._id !== userId));
  };

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.blockCodes.join(" ").toLowerCase().includes(searchTerm.toLowerCase());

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
        className={`px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 ${config[role].color}`}
      >
        {config[role].icon}
        {role.charAt(0).toUpperCase() + role.slice(1)}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {!isPopupOpen && (
        <div
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        />
      )}
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-6xl relative z-10 max-h-[90vh] overflow-y-auto">
        <GlobalStyles />
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                User Management
              </h1>
              <p className="text-gray-600">
                Manage all users, roles, and permissions
              </p>
            </div>
            <button
              onClick={() => {
                setPopupMode("create");
                setEditingUser(null);
                setIsPopupOpen(true);
              }}
              className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-6 py-3 rounded-xl font-semibold hover:from-blue-600 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
            >
              <UserPlus className="w-5 h-5" />
              Add User
            </button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatCard
              label="Total Users"
              count={users.length}
              icon={<User className="w-6 h-6 text-blue-600" />}
              color="bg-blue-100"
            />
            <StatCard
              label="Regular Users"
              count={users.filter((u) => u.role === "user").length}
              icon={<User className="w-6 h-6 text-green-600" />}
              color="bg-green-100"
            />
            <StatCard
              label="Admins"
              count={users.filter((u) => u.role === "admin").length}
              icon={<Shield className="w-6 h-6 text-blue-600" />}
              color="bg-blue-100"
            />
            <StatCard
              label="Super Admins"
              count={users.filter((u) => u.role === "superadmin").length}
              icon={<ShieldCheck className="w-6 h-6 text-purple-600" />}
              color="bg-purple-100"
            />
          </div>

          {/* Controls */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 mb-6">
            <div className="flex flex-col lg:flex-row gap-4 items-center">
              <div className="flex-1 w-full relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search users by name, email, or block codes..."
                  className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none transition-all"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="relative w-full lg:w-48">
                <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <select
                  className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-400 focus:border-blue-400 outline-none transition-all bg-white appearance-none"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                >
                  <option value="all">All Roles</option>
                  <option value="user">Users</option>
                  <option value="admin">Admins</option>
                  <option value="superadmin">Super Admins</option>
                </select>
              </div>
            </div>
          </div>

          {/* Users Table */}
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px]">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    {[
                      { key: "name" as keyof UserType, label: "Name" },
                      { key: "email" as keyof UserType, label: "Email" },
                      {
                        key: "blockCodes" as keyof UserType,
                        label: "Block Codes",
                      },
                      { key: "role" as keyof UserType, label: "Role" },
                    ].map((column) => (
                      <th
                        key={column.key}
                        className="py-4 px-6 text-left text-sm font-semibold text-gray-700 cursor-pointer hover:bg-gray-100 transition-colors"
                        onClick={() => requestSort(column.key)}
                      >
                        <div className="flex items-center gap-2">
                          {column.label}
                          {sortConfig?.key === column.key &&
                            (sortConfig.direction === "ascending" ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            ))}
                        </div>
                      </th>
                    ))}
                    <th className="py-4 px-6 text-left text-sm font-semibold text-gray-700">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedUsers.map((user, index) => (
                    <tr
                      key={user._id}
                      className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                        index % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                      }`}
                    >
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="bg-gradient-to-r from-blue-400 to-indigo-500 w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                            {user.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="font-medium text-gray-900">
                            {user.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-gray-700">{user.email}</span>
                      </td>
                  
                      <td className="py-4 px-6">
                        {user.blockCodes.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {user.blockCodes.map((code, idx) => (
                              <span key={idx} className="inline-block px-3 py-1 bg-gradient-to-r from-green-50 to-emerald-50 text-green-700 rounded-full text-xs font-medium border border-green-100">
                                {code}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-gray-400 italic text-sm">
                            N/A
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-6">{getRoleBadge(user.role)}</td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleEditUser(user)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit user"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteUser(user._id)}
                            className={`p-2 rounded-lg transition-colors ${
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
                          {/* <button
                            className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                            title="View details"
                          >
                            <Eye className="w-4 h-4" />
                          </button> */}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {sortedUsers.length === 0 && (
              <div className="text-center py-12">
                <div className="bg-gradient-to-r from-gray-100 to-gray-200 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <User className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-gray-500 text-lg">No users found</p>
                <p className="text-gray-400">
                  Try adjusting your search or filter
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Popup */}
        <CreateUserPopup
          open={isPopupOpen}
          onClose={() => {
            setIsPopupOpen(false);
            setEditingUser(null);
          }}
          onUserCreate={handleCreateUser}
          mode={popupMode}
          userData={editingUser}
          blockCodes={getAllBlockCodes}
        />
      </div>
    </div>
  );
};

function StatCard({
  label,
  count,
  icon,
  color,
}: {
  label: string;
  count: number;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100 transition-transform hover:scale-[1.02]">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-500 text-sm font-medium">{label}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{count}</p>
        </div>
        <div className={`${color} p-3 rounded-full`}>{icon}</div>
      </div>
    </div>
  );
}

export default UserManagementDashboard;
