import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Save,
  Sparkles,
  Upload,
  X,
} from "lucide-react";

import FieldError, {
  FIELD_ERROR_INPUT_CLASS,
  fieldErrorProps,
  hasErrors,
} from "#components/ui/field-error";
import { useFormErrors } from "#hooks/use-form-errors";
import { useToast } from "#contexts/ToastContext";
import { getTicket, updateTicket } from "./services/tickets-api";
import {
  CATEGORY_OPTIONS,
  PRIORITY_OPTIONS,
  PRIORITY_LABELS,
  STAFF_STATUS_OPTIONS,
  STATUS_LABELS,
  formatDate,
} from "./ticket-meta";
import { HighPriorityMarker } from "./ticket-status";

const CONCERNS_BASE = "/admin/concerns";
const MAX_REMARKS = 5000;
const MAX_ATTACHMENTS = 5; // files
const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024; // 5 MB each
const ACCEPTED_TYPES = ["image/jpeg", "image/png"];
const RESOLUTION_REMARKS_MSG = "Resolution remarks are required to mark a ticket as resolved.";
const FIELDS = ["remarks", "status", "category", "priority"];

const inputClass =
  "w-full rounded-xl border bg-white px-3 py-2 text-sm text-[#1A1A2E] outline-none transition focus:ring-2 focus:border-[#2E3192] focus:ring-[#2E3192]/10";

const cardClass = "rounded-xl bg-gray-200 p-4 sm:p-5";
const labelClass = "mb-1.5 block text-sm font-semibold text-[#1A1A2E]";
const smallButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-[#1A1A2E] transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60";

// Images the resident attached when submitting; prev/next, dots, click opens full size.
function AttachmentCarousel({ attachments }) {
  const [index, setIndex] = useState(0);
  const current = attachments[Math.min(index, attachments.length - 1)];
  const many = attachments.length > 1;

  const previous = () => setIndex((i) => (i === 0 ? attachments.length - 1 : i - 1));
  const next = () => setIndex((i) => (i === attachments.length - 1 ? 0 : i + 1));

  if (attachments.length === 0) {
    return (
      <div className="mx-auto flex min-h-[130px] w-[115px] min-w-[115px] items-center justify-center rounded-2xl bg-white p-3 text-center text-xs text-gray-400">
        No images attached
      </div>
    );
  }

  return (
    <div className="relative mx-auto min-h-[130px] w-full max-w-xs overflow-hidden rounded-2xl bg-white">
      <a href={current.url} target="_blank" rel="noreferrer" title="Open full size">
        <img
          src={current.url}
          alt={`Attachment ${index + 1} of ${attachments.length}`}
          className="mx-auto max-h-56 w-full object-contain"
        />
      </a>

      {many && (
        <>
          <button
            type="button"
            onClick={previous}
            aria-label="Previous image"
            className="absolute left-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow-md transition hover:bg-white hover:text-[#2E3192]"
          >
            <ChevronLeft size={16} strokeWidth={2.5} />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next image"
            className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow-md transition hover:bg-white hover:text-[#2E3192]"
          >
            <ChevronRight size={16} strokeWidth={2.5} />
          </button>
          <div className="absolute bottom-1 left-1/2 flex -translate-x-1/2 gap-1.5">
            {attachments.map((attachment, i) => (
              <button
                key={attachment.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Go to image ${i + 1}`}
                aria-current={i === index ? "true" : "false"}
                className={`h-2 w-2 rounded-full transition ${i === index ? "bg-[#2E3192]" : "bg-gray-300 hover:bg-gray-400"}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function AdminTicketDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { errors, clearError, clearErrors, setFieldErrors, handleError } = useFormErrors(FIELDS);

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  // Editable fields
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [category, setCategory] = useState("");
  const [remarks, setRemarks] = useState("");
  const [proofFiles, setProofFiles] = useState([]);

  const [submitting, setSubmitting] = useState(false);
  const [resolved, setResolved] = useState(false); // SCREEN 3
  const fileInputRef = useRef(null);

  const proofUrls = useMemo(() => proofFiles.map((file) => URL.createObjectURL(file)), [proofFiles]);
  useEffect(() => () => proofUrls.forEach((url) => URL.revokeObjectURL(url)), [proofUrls]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError(null);
      setNotFound(false);
      try {
        const data = await getTicket(id);
        if (cancelled) return;
        applyTicket(data);
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to fetch ticket:", err);
        if (err?.status === 404) {
          setNotFound(true);
        } else {
          setError(err.message || "Failed to load this concern");
          toast.error("Couldn't load the concern details. Please try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, reloadToken, toast]);

  function applyTicket(data) {
    setTicket(data);
    setStatus(data.status || "new");
    setPriority(data.priority || "");
    setCategory(data.category || "");
  }

  const clearProof = () => {
    setProofFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleProofChange = (event) => {
    const incoming = Array.from(event.target.files ?? []);
    event.target.value = ""; // allow re-selecting the same file
    if (incoming.length === 0) return;

    const valid = [];
    for (const file of incoming) {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        toast.error(`"${file.name}" isn't a JPG or PNG.`);
        continue;
      }
      if (file.size > MAX_ATTACHMENT_BYTES) {
        toast.error(`"${file.name}" is over 5 MB.`);
        continue;
      }
      valid.push(file);
    }

    setProofFiles((prev) => {
      const combined = [...prev, ...valid];
      if (combined.length > MAX_ATTACHMENTS) {
        toast.error(`You can attach up to ${MAX_ATTACHMENTS} images.`);
        return combined.slice(0, MAX_ATTACHMENTS);
      }
      return combined;
    });
  };

  const removeProof = (index) => setProofFiles((prev) => prev.filter((_, i) => i !== index));

  const goBack = () => navigate(CONCERNS_BASE);

  // ---- Save Updates: only the fields that changed ----
  const handleSaveUpdates = async () => {
    if (!ticket || submitting) return;
    clearErrors();

    const changes = {};
    const remarksTrimmed = remarks.trim();
    if (remarksTrimmed) changes.remarks = remarksTrimmed;
    if (status !== ticket.status && status !== "new") changes.status = status;
    if (category !== ticket.category && category !== "") changes.category = category;
    if (priority !== ticket.priority && priority !== "") changes.priority = priority;
    if (proofFiles.length > 0) changes.attachments = proofFiles;

    if (Object.keys(changes).length === 0) {
      toast.info("No changes to save");
      return;
    }

    setSubmitting(true);
    try {
      const updated = await updateTicket(ticket.id, changes);
      applyTicket(updated);
      setRemarks("");
      clearProof();
      clearErrors();
      toast.success("Ticket updated.");
    } catch (err) {
      handleError(err, { fallback: "Couldn't save updates. Try again." });
    } finally {
      setSubmitting(false);
    }
  };

  // ---- Mark As Resolved ----
  const handleMarkResolved = async () => {
    if (!ticket || submitting) return;
    clearErrors();

    if (remarks.trim() === "") {
      setFieldErrors({ remarks: [RESOLUTION_REMARKS_MSG] });
      return;
    }

    setSubmitting(true);
    try {
      const updated = await updateTicket(ticket.id, {
        status: "resolved",
        remarks: remarks.trim(),
        category,
        priority,
        attachments: proofFiles,
      });
      applyTicket(updated);
      setRemarks("");
      clearProof();
      clearErrors();
      setResolved(true); // SCREEN 3
    } catch (err) {
      handleError(err, { fallback: "Couldn't mark as resolved. Try again." });
    } finally {
      setSubmitting(false);
    }
  };

  const canResolve = !!ticket && ticket.status !== "resolved" && ticket.status !== "closed";

  return (
    <div className="flex flex-col gap-4">
      {/* Back button */}
      <button
        type="button"
        onClick={goBack}
        aria-label="Back to concerns"
        className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-200 text-[#1A1A2E] transition hover:bg-gray-300"
      >
        <ArrowLeft size={18} />
      </button>

      {loading ? (
        <div className="flex items-center justify-center rounded-xl bg-gray-200 py-16">
          <Loader2 className="animate-spin text-[#2E3192]" size={32} />
        </div>
      ) : notFound ? (
        <div className="rounded-xl bg-gray-200 p-6 text-center">
          <AlertCircle size={24} className="mx-auto mb-2 text-red-600" />
          <p className="text-[#1A1A2E]">This concern ticket couldn't be found.</p>
          <button type="button" onClick={goBack} className={`${smallButtonClass} mt-3`}>
            Back to concerns
          </button>
        </div>
      ) : error ? (
        <div className="rounded-xl bg-gray-200 p-6 text-center text-red-600">
          <AlertCircle size={24} className="mx-auto mb-2" />
          <p>{error}</p>
          <button type="button" onClick={() => setReloadToken((t) => t + 1)} className={`${smallButtonClass} mt-3`}>
            Try again
          </button>
        </div>
      ) : ticket && resolved ? (
        <ResolutionSuccess ticket={ticket} />
      ) : ticket ? (
        <>
          {/* CARD A */}
          <section className={cardClass} aria-label="Ticket">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                {ticket.priority === "high" && <HighPriorityMarker />}
                {/* TODO: the API has no student/user number; resident.id is a temporary stand-in. */}
                <p className="text-sm text-[#1A1A2E]">
                  Report ID: {ticket.ticketCode} | User ID: {ticket.resident?.id ?? "—"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-gray-500">{formatDate(ticket.createdAt)}</span>

                <div className="min-w-[7rem]">
                  <label htmlFor="current-status" className="mb-1 block text-xs font-semibold text-gray-600">Current Status</label>
                  <select
                    id="current-status"
                    value={status}
                    onChange={(e) => { setStatus(e.target.value); clearError("status"); }}
                    aria-label="Current Status"
                    className={`${inputClass} py-1.5`}
                  >
                    {status === "new" && (
                      <option value="new" disabled>{STATUS_LABELS.new}</option>
                    )}
                    {STAFF_STATUS_OPTIONS.map((value) => (
                      <option key={value} value={value}>{STATUS_LABELS[value]}</option>
                    ))}
                  </select>
                  <FieldError id="current-status-error" errors={errors.status} />
                </div>

                <div className="min-w-[8rem]">
                  <label htmlFor="priority-level" className="mb-1 block text-xs font-semibold text-gray-600">Priority Level</label>
                  <select
                    id="priority-level"
                    value={priority}
                    onChange={(e) => { setPriority(e.target.value); clearError("priority"); }}
                    aria-label="Priority Level"
                    className={`${inputClass} py-1.5`}
                  >
                    <option value="">Priority Level</option>
                    {PRIORITY_OPTIONS.map((value) => (
                      <option key={value} value={value}>{PRIORITY_LABELS[value]}</option>
                    ))}
                  </select>
                  <FieldError id="priority-level-error" errors={errors.priority} />
                </div>
              </div>
            </div>

            <h2 className="mt-3 text-base font-bold text-[#1A1A2E]">
              {ticket.categoryLabel || "Awaiting review"}
            </h2>

            <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">{ticket.description}</p>

            <div className="mt-4">
              <AttachmentCarousel attachments={ticket.attachments ?? []} />
            </div>
          </section>

          {/* CARD B: Concerns Analysis */}
          <section className={cardClass} aria-label="Concerns Analysis">
            <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-[#1A1A2E]">
              <Sparkles size={18} className="text-[#2E3192]" />
              Concerns Analysis
            </h3>

            <div className="mb-4">
              <label htmlFor="category" className={labelClass}>Category:</label>
              <select
                id="category"
                value={category}
                onChange={(e) => { setCategory(e.target.value); clearError("category"); }}
                className={inputClass}
              >
                {/* empty placeholder when unset */}
                <option value=""></option>
                {CATEGORY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <FieldError id="category-error" errors={errors.category} />
            </div>

            <div>
              <label htmlFor="associated-bylaw" className={labelClass}>Associated HOA Bylaw:</label>
              {/* TODO: the API does not provide bylaw references yet. Left empty; not aiAnalysisSummary. */}
              <textarea
                id="associated-bylaw"
                rows={4}
                value=""
                readOnly
                disabled
                placeholder="No bylaw reference available yet"
                className={`${inputClass} resize-none bg-gray-100 text-gray-400`}
              />
            </div>
          </section>

          {/* CARD C: Case Resolution */}
          <section className={cardClass} aria-label="Case Resolution">
            <h3 className="mb-3 text-base font-bold text-[#1A1A2E]">Case Resolution</h3>

            <div className="mb-4">
              <label htmlFor="remarks" className={labelClass}>Remarks:</label>
              <textarea
                id="remarks"
                rows={8}
                maxLength={MAX_REMARKS}
                value={remarks}
                onChange={(e) => { setRemarks(e.target.value); clearError("remarks"); }}
                {...fieldErrorProps("remarks-error", errors.remarks)}
                className={`${inputClass} resize-y ${hasErrors(errors.remarks) ? FIELD_ERROR_INPUT_CLASS : "border-gray-300"}`}
              />
              <FieldError id="remarks-error" errors={errors.remarks} />
              <p className="mt-1 text-right text-xs text-gray-400">{remarks.length} / {MAX_REMARKS}</p>
            </div>

            <div>
              <label className={labelClass}>Resolution Proof:</label>
              <button type="button" onClick={() => fileInputRef.current?.click()} className={smallButtonClass}>
                <Upload size={15} />
                Upload Image
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png"
                onChange={handleProofChange}
                className="hidden"
              />

              {proofFiles.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {proofFiles.map((file, index) => (
                    <div key={`${file.name}-${index}`} className="relative">
                      <img
                        src={proofUrls[index]}
                        alt={file.name}
                        className="h-20 w-20 rounded-lg border border-gray-300 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeProof(index)}
                        aria-label={`Remove ${file.name}`}
                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-white text-gray-600 shadow transition hover:text-red-500"
                      >
                        <X size={12} strokeWidth={2.5} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Actions, right-aligned */}
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button type="button" onClick={handleSaveUpdates} disabled={submitting} className={smallButtonClass}>
              {submitting ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              Save Updates
            </button>

            {canResolve && (
              <button type="button" onClick={handleMarkResolved} disabled={submitting} className={smallButtonClass}>
                {submitting ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
                Mark As Resolved
              </button>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}

// SCREEN 3: shown in place of the three cards after Mark As Resolved.
function ResolutionSuccess({ ticket }) {
  return (
    <section className="flex min-h-[24rem] items-center justify-center rounded-xl bg-gray-200 p-8">
      <div className="text-center">
        <CheckCircle2 size={64} className="mx-auto text-[#1A1A2E]" />
        <p className="mt-4 text-lg font-bold text-[#1A1A2E]">Success !</p>
        <p className="mt-1 text-xs text-[#1A1A2E] underline">
          {/* TODO: the API has no student/user number; resident.id is a temporary stand-in. */}
          Report ID: {ticket.ticketCode} | User ID: {ticket.resident?.id ?? "—"}
        </p>
        <p className="mt-1 text-xs text-gray-600">Successfully marked as resolved !</p>
      </div>
    </section>
  );
}
