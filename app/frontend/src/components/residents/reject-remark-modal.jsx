import { X, Loader2 } from "lucide-react";
import Modal from "../ui/modal.jsx";
import { getFullName } from "../../utils/person.js";

export default function RejectRemarkModal({
  open,
  resident,
  remark,
  error,
  isSubmitting,
  onRemarkChange,
  onClose,
  onConfirm,
}) {
  return (
    <Modal
      open={open && Boolean(resident)}
      label="Reject application"
      onClose={isSubmitting ? undefined : onClose}
      backdropClassName="z-[70] bg-black/50"
      className="max-w-md p-6"
    >
      {resident && (
        <>
          <div className="mb-5 flex items-start justify-between">
            <div>
              <h3 className="text-lg font-bold text-[#1A1A2E]">
                Reject Application
              </h3>

              <p className="mt-1 text-xs text-gray-500">
                Provide a reason for rejecting{" "}
                <span className="font-medium text-[#1A1A2E]">
                  {getFullName(resident)}
                </span>
                .
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 disabled:opacity-50"
            >
              <X size={18} />
            </button>
          </div>

          <label className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
            Remarks
          </label>

          <textarea
            value={remark}
            onChange={(e) => onRemarkChange(e.target.value)}
            disabled={isSubmitting}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onConfirm();
              }
            }}
            rows={4}
            maxLength={300}
            placeholder="e.g. The submitted ID is unclear or does not match the provided details."
            className={`mt-1 w-full resize-none rounded-xl border bg-[#F8F9FC] px-3 py-2.5 text-sm text-[#1A1A2E] outline-none transition focus:ring-2 disabled:opacity-50 ${
              error
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/10"
                : "border-[#D6D8E5] focus:border-[#2E3192] focus:ring-[#2E3192]/10"
            }`}
          />

          <div className="mt-1 flex items-center justify-between">
            <p className="text-[11px] text-rose-600">
              {error ? "Please enter a reason for rejection." : ""}
            </p>

            <p className="text-[10px] text-gray-400">
              {remark.length}/300
            </p>
          </div>

          <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-full bg-[#F1F2F6] px-5 py-2.5 text-xs font-medium text-gray-600 transition-colors hover:bg-[#E5E6EC] disabled:opacity-50"
            >
              Back
            </button>

            <button
              type="button"
              onClick={onConfirm}
              disabled={isSubmitting}
              className="flex items-center justify-center gap-1.5 rounded-full bg-rose-600 px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-rose-700 disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="animate-spin" size={14} />
              ) : (
                <X size={14} />
              )}
              {isSubmitting ? "Rejecting..." : "Confirm Reject"}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
