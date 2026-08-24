import React from "react";

interface CreateUserPopupProps {
  open: boolean;
  onClose: () => void;
}

const CreateUserPopup: React.FC<CreateUserPopupProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md relative animate-fade-in">
        <button
          className="absolute top-3 right-3 text-gray-400 hover:text-gray-700 text-2xl font-bold focus:outline-none"
          onClick={onClose}
          aria-label="Close"
        >
          &times;
        </button>
        <h2 className="text-2xl font-bold mb-6 text-center text-blue-700">Create User</h2>
        <form className="space-y-5">
          <div>
            <label className="block text-sm font-semibold mb-1 text-gray-700">Name</label>
            <input type="text" className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-400 outline-none" placeholder="Enter name" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-gray-700">Email</label>
            <input type="email" className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-400 outline-none" placeholder="Enter email" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-gray-700">Password</label>
            <input type="password" className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-400 outline-none" placeholder="Enter password" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-gray-700">Role</label>
            <select className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-400 outline-none">
              <option value="">Select role</option>
              <option value="user">User</option>
              <option value="admin">Admin</option>
              <option value="superadmin">Super Admin</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-bold py-2 rounded-lg shadow hover:from-blue-600 hover:to-indigo-700 transition-all"
          >
            Create User
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateUserPopup;
