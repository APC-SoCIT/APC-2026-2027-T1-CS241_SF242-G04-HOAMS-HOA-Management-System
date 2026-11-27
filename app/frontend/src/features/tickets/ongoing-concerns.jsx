import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Ban,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Clock,
  Loader2,
  MessageSquare,
} from "lucide-react";

import { useToast } from "#contexts/ToastContext";
import { listTickets } from "./services/tickets-api";
import TicketDetailsModal from "./ticket-details-modal";

// A ticket is ongoing while it is not resolved or closed. The tickets API has no
// server-side "ongoing" filter, so every page is fetched and filtered here.
const ONGOING_STATUSES = ["new", "pending"];
const PAGE_SIZE = 10;
const SERVER_PAGE_SIZE = 200; // the API maximum

const STATUS_LABELS = {
  new: "New",
  pending: "Pending",
  resolved: "Resolved",
  closed: "Closed",
};

// Large decorative icon in the bottom-right corner of each card (see wireframe).
const STATUS_ICONS = {
  new: CircleDot,
  pending: Clock,
  resolved: Check,
  closed: Ban,
};

// Priorities that get the "!" marker on the left of the card. The API has
// low / medium / high; priority is empty until staff triage the ticket.
const FLAGGED_PRIORITIES = ["high"];

function formatDate(value) {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function TicketCard({ ticket, onViewDetails }) {
  const StatusIcon = STATUS_ICONS[ticket.status] || Clock;
  const statusLabel = STATUS_LABELS[ticket.status] || ticket.status;
  const flagged = FLAGGED_PRIORITIES.includes(ticket.priority);

  return (
    <div className="relative overflow-hidden rounded-xl bg-gray-200 px-4 py-3">
      {/* Date | Current Status */}
      <div className="absolute right-4 top-3 text-[11px] text-gray-600">
        {formatDate(ticket.createdAt)} | {statusLabel}
      </div>

      <div className="flex items-start gap-2">
        {/* "!" marker for high priority tickets */}
        {flagged && (
          <span
            className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-500 text-sm font-bold text-white"
            title={`${ticket.priority} priority`}
            aria-label={`${ticket.priority} priority`}
          >
            !
          </span>
        )}

        <div className="min-w-0 max-w-[75%]">
          <h3 className="text-lg font-medium text-gray-900">
            {ticket.title || ticket.ticketCode}
          </h3>
          <p className="line-clamp-2 text-sm text-gray-900">{ticket.descriptionPreview}</p>
          <button
            type="button"
            onClick={() => onViewDetails(ticket)}
            className="mt-2 rounded bg-white px-2 py-1 text-xs text-gray-900 transition hover:bg-gray-50"
          >
            View Full Details
          </button>
        </div>
      </div>

      {/* Status icon, cropped by the card edge like the wireframe */}
      {/* <StatusIcon
        aria-hidden="true"
        size={64}
        strokeWidth={3}
        className="pointer-events-none absolute -bottom-2 -right-1 text-gray-500"
      /> */}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <MessageSquare className="text-gray-300 mb-4" size={48} />
      <h3 className="text-lg font-semibold text-gray-900 mb-1">No ongoing concerns</h3>
      <p className="text-gray-500 mb-6">New concerns and tickets in progress will appear here.</p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center py-16">
      <Loader2 className="animate-spin text-[#2E3192]" size={32} />
    </div>
  );
}

// Fetch every page (residents only see their own tickets) so we can filter locally.
async function fetchAllTickets() {
  const items = [];
  let page = 1;
  for (;;) {
    const data = await listTickets({ page, pageSize: SERVER_PAGE_SIZE });
    items.push(...data.items);
    if (!data.hasNext) return items;
    page += 1;
  }
}

export default function OngoingConcerns() {
  const toast = useToast();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null); // { id, ticketCode } of the open ticket

  const openDetails = useCallback(
    (ticket) => setSelected({ id: ticket.id, ticketCode: ticket.ticketCode }),
    []
  );
  const closeDetails = useCallback(() => setSelected(null), []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError(null);
      try {
        const all = await fetchAllTickets();
        if (cancelled) return;
        setTickets(all.filter((ticket) => ONGOING_STATUSES.includes(ticket.status)));
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to fetch tickets:", err);
        setError(err.message || "Failed to load tickets");
        toast.error("Couldn't load your tickets. Please try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [reloadToken, toast]);

  const totalPages = Math.max(1, Math.ceil(tickets.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleTickets = tickets.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages) return;
    setPage(newPage);
  };

  if (loading) return <LoadingState />;

  if (error) {
    return (
      <div className="p-6 text-center text-red-600">
        <AlertCircle size={24} className="mx-auto mb-2" />
        <p>{error}</p>
        <button
          onClick={() => setReloadToken((token) => token + 1)}
          className="mt-3 text-sm text-[#2E3192] hover:underline"
        >
          Try again
        </button>
      </div>
    );
  }

  if (tickets.length === 0) return <EmptyState />;

  return (
    <div>
      <div className="space-y-4">
        {visibleTickets.map((ticket) => (
          <TicketCard key={ticket.id} ticket={ticket} onViewDetails={openDetails} />
        ))}
      </div>

      {tickets.length > PAGE_SIZE && (
        <div className="mt-4 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Showing {(currentPage - 1) * PAGE_SIZE + 1} to{" "}
            {Math.min(currentPage * PAGE_SIZE, tickets.length)} of {tickets.length} tickets
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage <= 1}
              className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              <ChevronLeft size={16} className="inline" />
            </button>
            <span className="px-3 py-1.5 text-sm font-medium text-gray-700">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              <ChevronRight size={16} className="inline" />
            </button>
          </div>
        </div>
      )}

      {selected && (
        <TicketDetailsModal
          ticketId={selected.id}
          ticketCode={selected.ticketCode}
          onClose={closeDetails}
        />
      )}
    </div>
  );
}