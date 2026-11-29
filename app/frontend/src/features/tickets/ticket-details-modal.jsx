import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, ChevronLeft, ChevronRight, Loader2, X } from "lucide-react";

import { useToast } from "#contexts/ToastContext";
import { getTicket } from "./services/tickets-api";

const STATUS_STYLES = {
  new: "bg-gray-100 text-gray-700",
  pending: "bg-yellow-100 text-yellow-800",
  resolved: "bg-green-100 text-green-800",
  closed: "bg-blue-100 text-blue-800",
};

function formatDateTime(value) {
  if (!value) return "";
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function StatusBadge({ status, label }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.new;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${style}`}>
      {label || status}
    </span>
  );
}

function MetaItem({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-gray-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-[#1A1A2E]">{children}</dd>
    </div>
  );
}

// Images the resident attached when submitting the concern.
function AttachmentCarousel({ attachments }) {
  const [index, setIndex] = useState(0);
  const current = attachments[Math.min(index, attachments.length - 1)];
  const many = attachments.length > 1;

  const previous = () => setIndex((i) => (i === 0 ? attachments.length - 1 : i - 1));
  const next = () => setIndex((i) => (i === attachments.length - 1 ? 0 : i + 1));

  return (
    <div className="relative h-64 overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
      <a href={current.url} target="_blank" rel="noreferrer" title="Open full size">
        <img
          src={current.url}
          alt={`Attachment ${index + 1} of ${attachments.length}`}
          className="h-64 w-full object-contain"
        />
      </a>

      {many && (
        <>
          <button
            type="button"
            onClick={previous}
            aria-label="Previous image"
            className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow-md transition hover:bg-white hover:text-[#2E3192]"
          >
            <ChevronLeft size={18} strokeWidth={2.5} />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next image"
            className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow-md transition hover:bg-white hover:text-[#2E3192]"
          >
            <ChevronRight size={18} strokeWidth={2.5} />
          </button>
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5">
            {attachments.map((attachment, i) => (
              <button
                key={attachment.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Go to image ${i + 1}`}
                aria-current={i === index ? "true" : "false"}
                className={`h-2 w-2 rounded-full transition ${
                  i === index ? "bg-[#2E3192]" : "bg-gray-300 hover:bg-gray-400"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// One entry in the staff timeline.
function UpdateEntry({ update }) {
  return (
    <li className="relative border-l-2 border-gray-200 pb-5 pl-4 last:pb-0">
      <span className="absolute -left-[5px] top-1.5 h-2 w-2 rounded-full bg-[#2E3192]" />
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="text-sm font-semibold text-[#1A1A2E]">{update.authorName}</span>
        <StatusBadge status={update.status} label={update.statusLabel} />
        <span className="text-xs text-gray-500">{formatDateTime(update.createdAt)}</span>
      </div>

      {update.remarks && (
        <p className="mt-1.5 whitespace-pre-wrap text-sm text-gray-700">{update.remarks}</p>
      )}

      {update.attachments.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {update.attachments.map((attachment) => (
            <a key={attachment.id} href={attachment.url} target="_blank" rel="noreferrer">
              <img
                src={attachment.url}
                alt="Update attachment"
                className="h-20 w-20 rounded-lg border border-gray-200 object-cover"
              />
            </a>
          ))}
        </div>
      )}
    </li>
  );
}

function TicketBody({ ticket }) {
  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <MetaItem label="Status">
          <StatusBadge status={ticket.status} label={ticket.statusLabel} />
        </MetaItem>
        <MetaItem label="Priority">{ticket.priorityLabel || "Not set yet"}</MetaItem>
        <MetaItem label="Category">{ticket.categoryLabel || "Not set yet"}</MetaItem>
        <MetaItem label="Submitted">{formatDateTime(ticket.createdAt)}</MetaItem>
        {ticket.resolvedAt && (
          <MetaItem label="Resolved">{formatDateTime(ticket.resolvedAt)}</MetaItem>
        )}
      </dl>

      <section>
        <h3 className="mb-1.5 text-sm font-semibold text-[#1A1A2E]">Your concern</h3>
        <p className="whitespace-pre-wrap text-sm text-gray-700">{ticket.description}</p>
      </section>

      {ticket.attachments.length > 0 && (
        <section>
          <h3 className="mb-1.5 text-sm font-semibold text-[#1A1A2E]">
            Attached images ({ticket.attachments.length})
          </h3>
          <AttachmentCarousel attachments={ticket.attachments} />
        </section>
      )}

      <section>
        <h3 className="mb-3 text-sm font-semibold text-[#1A1A2E]">Updates from staff</h3>
        {ticket.updates.length === 0 ? (
          <p className="text-sm text-gray-500">
            No updates yet. Staff replies will show up here once they review your concern.
          </p>
        ) : (
          <ol>
            {ticket.updates.map((update) => (
              <UpdateEntry key={update.id} update={update} />
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

// ticketCode is only used for the title while the full ticket loads.
export default function TicketDetailsModal({ ticketId, ticketCode, onClose }) {
  const toast = useToast();

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  // Fetched on open (not taken from the list) so the signed image URLs are fresh.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getTicket(ticketId);
        if (!cancelled) setTicket(data);
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to fetch ticket:", err);
        setError(err.message || "Failed to load this concern");
        toast.error("Couldn't load the concern details. Please try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ticketId, reloadToken, toast]);

  // Close on Escape and keep the page behind from scrolling.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-details-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs text-gray-500">Concern ticket</p>
            <h2
              id="ticket-details-title"
              className="truncate font-mono text-base font-semibold text-[#2E3192]"
            >
              {ticket?.ticketCode || ticketCode}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
          >
            <X size={18} strokeWidth={2.5} />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-5">
          {loading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="animate-spin text-[#2E3192]" size={32} />
            </div>
          ) : error ? (
            <div className="py-10 text-center text-red-600">
              <AlertCircle size={24} className="mx-auto mb-2" />
              <p>{error}</p>
              <button
                type="button"
                onClick={() => setReloadToken((token) => token + 1)}
                className="mt-3 text-sm text-[#2E3192] hover:underline"
              >
                Try again
              </button>
            </div>
          ) : (
            <TicketBody ticket={ticket} />
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}