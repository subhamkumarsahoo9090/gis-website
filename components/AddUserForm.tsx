"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Shield, ShieldCheck, User, UserPlus } from "lucide-react";
import { authService } from "@/services/auth.service";
import { regionService } from "@/services/region.service";
import { showSuccessToast, showErrorToast, showLoadingToast, dismissToast } from "@/utils/toast";
import BlockCodesMultiSelect from "./BlockCodesMultiSelect";

const roles = [
  { value: "user", label: "User", hint: "Standard map access", icon: User },
  { value: "admin", label: "Admin", hint: "Manage assigned blocks", icon: Shield },
  { value: "superadmin", label: "Super Admin", hint: "Full system access", icon: ShieldCheck },
] as const;

const fieldClass =
  "h-10 w-full px-3 text-sm border border-[#e6e8ee] rounded-[6px] bg-white outline-none focus:ring-2 focus:ring-[#6B5FCF]/25 focus:border-[#6B5FCF]";

export default function AddUserForm({ userId }: { userId?: string }) {
  const router = useRouter();
  const isEdit = Boolean(userId);
  const [showPassword, setShowPassword] = useState(false);
  const [blockCodes, setBlockCodes] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    blockCodes: [] as string[],
    role: "user" as (typeof roles)[number]["value"],
  });

  useEffect(() => {
    regionService
      .getAllBlocks()
      .then((response) => setBlockCodes(response.data.data || []))
      .catch(() => showErrorToast("Failed to load block codes"));
  }, []);

  useEffect(() => {
    if (!userId) return;
    authService
      .getAllUsers()
      .then((response) => {
        const user = response.data.users?.find((item: { _id: string }) => item._id === userId);
        if (!user) {
          showErrorToast("User not found");
          return;
        }
        setFormData({
          name: user.name || "",
          email: user.email || "",
          password: "",
          blockCodes: user.blockCodes || [],
          role: user.role || "user",
        });
      })
      .catch(() => showErrorToast("Failed to load user"));
  }, [userId]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const loadingToast = showLoadingToast(isEdit ? "Updating user..." : "Creating user...");
    try {
      if (isEdit && userId) {
        const payload: Record<string, unknown> = { ...formData };
        if (!formData.password) delete payload.password;
        await authService.updateUserProfile(userId, payload);
        showSuccessToast("User updated successfully");
      } else {
        await authService.createUser(formData);
        showSuccessToast("User created successfully");
      }
      dismissToast(loadingToast);
      router.push("/users");
    } catch {
      dismissToast(loadingToast);
      showErrorToast(isEdit ? "Failed to update user" : "Failed to create user");
      setSaving(false);
    }
  };

  return (
    <div className="px-4 py-4">
      <div className="w-full">
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#e6e8ee] rounded-[6px]"
        >
          <div className="px-4 py-3 border-b border-[#eef0f3]">
            <h2 className="text-sm font-semibold text-gray-900">{isEdit ? "Edit User" : "Add User"}</h2>
            <p className="text-xs text-gray-500">Name, email, password, and block access.</p>
          </div>

          <div className="p-4 grid grid-cols-4 gap-3">
            <label className="block">
              <span className="block text-xs font-medium text-gray-600 mb-1">Full name</span>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className={fieldClass}
                placeholder="Enter full name"
                required
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-gray-600 mb-1">Email</span>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className={fieldClass}
                placeholder="name@company.com"
                required
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-gray-600 mb-1">Password</span>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className={`${fieldClass} pr-10`}
                  placeholder={isEdit ? "Leave blank to keep current" : "At least 6 characters"}
                  required={!isEdit}
                  minLength={isEdit ? undefined : 6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((show) => !show)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>
            <BlockCodesMultiSelect
              embedded
              label="Block codes"
              placeholder="Search and select block codes..."
              options={blockCodes}
              value={formData.blockCodes}
              onChange={(selectedIds) =>
                setFormData((prev) => ({ ...prev, blockCodes: selectedIds }))
              }
              required
              showCount
              maxSelections={10}
            />
          </div>

          <div className="px-4 py-3 border-y border-[#eef0f3] bg-[#fafafa]">
            <h2 className="text-sm font-semibold text-gray-900">Access</h2>
            <p className="text-xs text-gray-500">Choose the role for this account.</p>
          </div>

          <div className="p-4 space-y-4">
            <div>
              <span className="block text-xs font-medium text-gray-600 mb-1.5">Role</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {roles.map((role) => {
                  const Icon = role.icon;
                  const selected = formData.role === role.value;
                  return (
                    <button
                      key={role.value}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, role: role.value }))}
                      className={`text-left px-3 py-2.5 rounded-[6px] border transition-colors ${
                        selected
                          ? "border-[#6B5FCF] bg-[#f4f2fc]"
                          : "border-[#e6e8ee] bg-white hover:bg-[#fafafa]"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 text-sm font-medium text-gray-900">
                        <Icon className={`w-4 h-4 ${selected ? "text-[#6B5FCF]" : "text-gray-400"}`} />
                        {role.label}
                      </span>
                      <span className="block text-[11px] text-gray-500 mt-0.5">{role.hint}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="px-4 py-3 border-t border-[#eef0f3] flex items-center justify-end gap-2 bg-white">
            <Link
              href="/users"
              className="h-9 px-3 inline-flex items-center text-sm font-medium text-gray-700 border border-[#e6e8ee] rounded-[6px] hover:bg-[#f6f7f9]"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving}
              className="h-9 px-3 inline-flex items-center gap-1.5 text-sm font-semibold text-white bg-[#6B5FCF] rounded-[6px] hover:bg-[#5D4FBF] disabled:opacity-60"
            >
              <UserPlus className="w-4 h-4" />
              {saving ? "Saving..." : isEdit ? "Save changes" : "Create user"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
