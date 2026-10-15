import { Eye, Check, X, Loader2 } from "lucide-react";
import Avatar from "../ui/avatar.jsx";
import { getNormalizedDate } from "../../utils/date.js";
import { getFullName } from "../../utils/person.js";

export default function ReviewApplicationModal({
  resident,
  isSubmitting,
  onClose,
  onViewImage,
  onReject,
  onAccept,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold text-[#1A1A2E]">
              Review Account
            </h3>

            <p className="mt-1 text-xs text-gray-500">
              Review the applicant's information before making a decision.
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

        <div className="mb-5 flex items-center gap-3 rounded-2xl bg-[#F5F6FA] p-4">
          <Avatar person={resident} colorIndex={resident.id} size="lg" />

          <div>
            <p className="font-semibold text-[#1A1A2E]">
              {getFullName(resident)}
            </p>

            <p className="text-xs text-gray-500">Account application</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
              First Name
            </p>

            <p className="mt-1 text-sm font-medium text-[#1A1A2E]">
              {resident.first_name}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
              Middle Initial
            </p>

            <p className="mt-1 text-sm font-medium text-[#1A1A2E]">
              {resident.middle_initial}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
              Last Name
            </p>

            <p className="mt-1 text-sm font-medium text-[#1A1A2E]">
              {resident.last_name}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
              Unit No.
            </p>

            <p className="mt-1 text-sm font-medium text-[#1A1A2E]">
              {resident.unit?.block_and_lot}
            </p>
          </div>

          <div className="sm:col-span-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
              Email Address
            </p>

            <p className="mt-1 break-all text-sm font-medium text-[#1A1A2E]">
              {resident.email}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
              Date Registered
            </p>

            <p className="mt-1 text-sm font-medium text-[#1A1A2E]">
              {getNormalizedDate(resident.submitted_at)}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
              Phone
            </p>

            <p className="mt-1 text-sm font-medium text-[#1A1A2E]">
              {resident.phone}
            </p>
          </div>

          <div className="sm:col-span-2">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
              Address
            </p>

            <p className="mt-1 text-sm font-medium text-[#1A1A2E]">
              {resident.unit?.address}
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-[#D6D8E5] bg-[#F8F9FC] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#1A1A2E]">
                Submitted Document
              </p>

              <p className="mt-1 text-[11px] text-gray-500">
                Review the applicant's submitted identification document.
              </p>
            </div>

            <button
              type="button"
              onClick={onViewImage}
              className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-medium text-[#2E3192] shadow-sm transition-colors hover:bg-[#EEF0F7]"
            >
              <Eye size={14} />
              View Image
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-full bg-[#F1F2F6] px-5 py-2.5 text-xs font-medium text-gray-600 transition-colors hover:bg-[#E5E6EC] disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onReject}
            disabled={isSubmitting}
            className="flex items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-5 py-2.5 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-100 disabled:opacity-50"
          >
            <X size={14} />
            Reject
          </button>

          <button
            type="button"
            onClick={onAccept}
            disabled={isSubmitting}
            className="flex items-center justify-center gap-1.5 rounded-full bg-[#2E3192] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#252878] disabled:opacity-50"
          >
            {isSubmitting ? (
              <Loader2 className="animate-spin" size={14} />
            ) : (
              <Check size={14} />
            )}
            {isSubmitting ? "Accepting..." : "Accept"}
          </button>
        </div>
      </div>
    </div>
  );
}
