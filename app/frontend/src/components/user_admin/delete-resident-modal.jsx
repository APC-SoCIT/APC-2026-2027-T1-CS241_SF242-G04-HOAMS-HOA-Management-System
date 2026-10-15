import { Trash2 } from "lucide-react";
import Modal from "../ui/modal.jsx";
import { getFullName } from "../../utils/person.js";

// User-admin version (centered icon dialog). Not the same UI as
// components/residents/delete-resident-modal.jsx.
export default function DeleteResidentModal({ resident, onClose, onDelete }) {
  return (
    <Modal
      onBackdropMouseDown={onClose}
      backdropClassName="z-[100] bg-black/40"
      className="max-w-sm overflow-hidden"
      offsetY={20}
      scale={0.97}
      transition={{ duration: 0.2, ease: "easeOut" }}
    >
      <div className="p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <Trash2 size={21} strokeWidth={1.8} />
        </div>

        <h3 className="mt-4 text-lg font-bold text-[#1A1A2E]">
          Delete Resident?
        </h3>

        <p className="mt-2 text-sm leading-6 text-gray-500">
          Are you sure you want to delete{" "}
          <span className="font-semibold text-[#1A1A2E]">
            {getFullName(resident)}
          </span>
          ? This action cannot be undone.
        </p>
      </div>

      <div className="flex gap-2 border-t border-gray-100 bg-gray-50 px-6 py-4">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 rounded-full bg-white px-4 py-2.5 text-xs font-medium text-gray-600 shadow-sm transition-colors hover:bg-gray-100"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="flex-1 rounded-full bg-rose-600 px-4 py-2.5 text-xs font-medium text-white shadow-sm transition-colors hover:bg-rose-700"
        >
          Delete
        </button>
      </div>
    </Modal>
  );
}
