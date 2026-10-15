import { X, Trash2 } from "lucide-react";
import Modal from "../ui/modal.jsx";
import Avatar from "../ui/avatar.jsx";
import { getFullName } from "../../utils/person.js";

// Admin-list version (avatar summary card). Not the same UI as the user-admin one.
export default function DeleteResidentModal({ resident, onClose, onConfirm }) {
  return (
    <Modal
      open={Boolean(resident)}
      className="max-w-md p-6"
    >
      {resident && (
        <>
          <div className="mb-5 flex items-start justify-between">
            <div>
              <h3 className="text-lg font-bold text-[#1A1A2E]">
                Delete Account
              </h3>

              <p className="mt-1 text-xs text-gray-500">
                This action will permanently remove the account.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
            >
              <X size={18} />
            </button>
          </div>

          <div className="rounded-2xl bg-[#F5F6FA] p-4">
            <div className="flex items-center gap-3">
              <Avatar person={resident} colorIndex={resident.id} size="lg" />

              <div className="min-w-0">
                <p className="truncate font-semibold text-[#1A1A2E]">
                  {getFullName(resident)}
                </p>

                <p className="truncate text-xs text-gray-500">
                  {resident.email}
                </p>
              </div>
            </div>
          </div>

          <p className="mt-4 text-xs leading-5 text-gray-500">
            Are you sure you want to delete this account? The resident will
            be removed from the registered residents list.
          </p>

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-[#F1F2F6] px-5 py-2.5 text-xs font-medium text-gray-600 transition-colors hover:bg-[#E5E6EC]"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={onConfirm}
              className="flex items-center justify-center gap-1.5 rounded-full bg-rose-600 px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-rose-700"
            >
              <Trash2 size={14} />
              Delete Account
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
