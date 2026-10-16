import { X } from "lucide-react";
import { getApplicationIdImage } from "../../api/registrations.js";
import { getFullName } from "../../utils/person.js";

export default function ImageViewerModal({ resident, onClose }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="relative flex min-h-[300px] min-w-[300px] max-h-[90vh] w-full max-w-4xl items-center justify-center rounded-3xl bg-[#111] p-3 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80"
        >
          <X size={18} />
        </button>

        <img
          src={getApplicationIdImage(resident.id)}
          crossOrigin="use-credentials"
          alt={`Submitted document of ${getFullName(resident)}`}
          className="max-h-[82vh] max-w-full rounded-2xl object-contain"
        />
      </div>
    </div>
  );
}
