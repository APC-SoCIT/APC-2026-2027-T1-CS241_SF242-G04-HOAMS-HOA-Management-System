
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const EMPTY_FORM = {
  address: "",
  ownerId: "",
  occupancyStatus: "",
};

export default function PropertyFormModal({
  property,
  onClose,
  onSave,
  isSubmitting,
}) {
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    if (property) {
      setForm({
        address: property.address || "",
        ownerId: property.ownerId || "",
        occupancyStatus: property.occupancyStatus || "",
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [property]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const success = await onSave({
      address: form.address.trim(),
      ownerId: form.ownerId.trim() || undefined,
      occupancyStatus: form.occupancyStatus.trim(),
    });

    if (success) onClose();
  };

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs text-[#1A1A2E] outline-none transition focus:border-[#2E3192] focus:ring-2 focus:ring-[#2E3192]/10";

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
        <motion.div
          initial={{ opacity: 0, y: 15, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 15, scale: 0.98 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl"
        >
          <div className="mb-6 flex items-start justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#1A1A2E]">
                {property ? "Edit Property" : "Add Property"}
              </h2>

              <p className="mt-1 text-xs text-gray-400">
                {property
                  ? "Update the property information."
                  : "Enter the details of the new property."}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* PROPERTY ADDRESS */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1A1A2E]">
                Property Address
              </label>

              <input
                name="address"
                value={form.address}
                onChange={handleChange}
                placeholder="House number and street name"
                className={inputClass}
                required
              />
            </div>

            {/* OWNER */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1A1A2E]">
                Owner ID
              </label>

              <input
                name="ownerId"
                value={form.ownerId}
                onChange={handleChange}
                placeholder="Resident ID (optional)"
                className={inputClass}
              />

              <p className="mt-1 text-[10px] text-gray-400">
                Enter the Resident ID to assign an owner.
              </p>
            </div>

            {/* OCCUPANCY STATUS */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1A1A2E]">
                Occupancy Status
              </label>

              <input
                name="occupancyStatus"
                value={form.occupancyStatus}
                onChange={handleChange}
                placeholder="Enter occupancy status"
                className={inputClass}
                required
              />
            </div>

            {/* ACTIONS */}
            <div className="flex justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="rounded-full bg-gray-100 px-5 py-2.5 text-xs font-semibold text-gray-600 transition hover:bg-gray-200"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-full bg-[#2E3192] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#242675] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting
                  ? "Saving..."
                  : property
                    ? "Save Changes"
                    : "Add Property"}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
