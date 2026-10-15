import { useState } from "react";
import { X } from "lucide-react";
import Modal from "../ui/modal.jsx";

// User-admin version (self-contained form state, native <form>). Not the same
// UI as components/residents/edit-resident-modal.jsx.
export default function EditResidentModal({ resident, onClose, onSave }) {
  const [form, setForm] = useState({
    fname: resident.fname || "",
    mi: resident.mi || "",
    lname: resident.lname || "",
    email: resident.email || "",
    phone: resident.phone || "",
  });

  const handleChange = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...resident,
      ...form,
    });
  };

  return (
    <Modal
      onBackdropMouseDown={onClose}
      backdropClassName="z-[100] bg-black/40"
      className="max-w-lg overflow-hidden"
      offsetY={20}
      scale={0.97}
      transition={{ duration: 0.2, ease: "easeOut" }}
    >
      <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
        <div>
          <h3 className="text-lg font-bold text-[#1A1A2E]">Edit Resident</h3>
          <p className="mt-1 text-xs text-gray-500">
            Update the resident's account information.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
        >
          <X size={18} />
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="space-y-5 px-6 py-6">
          <div>
            <label className="mb-2 block text-xs font-semibold text-[#1A1A2E]">
              Resident Name
            </label>
            <div className="grid grid-cols-[1fr_90px_1fr] gap-2">
              <div>
                <input
                  type="text"
                  value={form.fname}
                  onChange={(e) => handleChange("fname", e.target.value)}
                  placeholder="First name"
                  required
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-[#1A1A2E] outline-none transition focus:border-[#2E3192] focus:bg-white focus:ring-2 focus:ring-[#2E3192]/10"
                />
                <p className="mt-1.5 px-1 text-[10px] text-gray-400">First Name</p>
              </div>
              <div>
                <input
                  type="text"
                  value={form.mi}
                  onChange={(e) => handleChange("mi", e.target.value)}
                  placeholder="M.I."
                  maxLength={3}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-[#1A1A2E] outline-none transition focus:border-[#2E3192] focus:bg-white focus:ring-2 focus:ring-[#2E3192]/10"
                />
                <p className="mt-1.5 px-1 text-[10px] text-gray-400">M.I.</p>
              </div>
              <div>
                <input
                  type="text"
                  value={form.lname}
                  onChange={(e) => handleChange("lname", e.target.value)}
                  placeholder="Last name"
                  required
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-[#1A1A2E] outline-none transition focus:border-[#2E3192] focus:bg-white focus:ring-2 focus:ring-[#2E3192]/10"
                />
                <p className="mt-1.5 px-1 text-[10px] text-gray-400">Last Name</p>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#1A1A2E]">
              Email Address
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => handleChange("email", e.target.value)}
              placeholder="resident@email.com"
              required
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-[#1A1A2E] outline-none transition focus:border-[#2E3192] focus:bg-white focus:ring-2 focus:ring-[#2E3192]/10"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#1A1A2E]">
              Phone Number
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => handleChange("phone", e.target.value)}
              placeholder="+63 917 000 0000"
              required
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-[#1A1A2E] outline-none transition focus:border-[#2E3192] focus:bg-white focus:ring-2 focus:ring-[#2E3192]/10"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-gray-100 bg-gray-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white px-4 py-2.5 text-xs font-medium text-gray-600 shadow-sm transition-colors hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-full bg-[#2E3192] px-5 py-2.5 text-xs font-medium text-white shadow-sm transition-colors hover:bg-[#252879]"
          >
            Save Changes
          </button>
        </div>
      </form>
    </Modal>
  );
}
