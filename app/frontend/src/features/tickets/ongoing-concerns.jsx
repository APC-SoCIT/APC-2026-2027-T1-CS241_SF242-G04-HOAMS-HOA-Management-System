import { useEffect, useState } from "react";
import { AlertCircle, ChevronLeft, ChevronRight, Loader2, MessageSquare } from "lucide-react";

import { useToast } from "#contexts/ToastContext";
import { ONGOING_STATUSES, fetchAllTickets, formatSubmitted } from "./ticket-meta";
import { PriorityBadge, StatusBadge } from "./ticket-status";

const PAGE_SIZE = 10;

function TicketRow({ ticket }) {
  return (
    <tr>
      <td className="px-4 py-3">
        <div className="font-mono text-sm text-[#2E3192]">{ticket.ticketCode}</div>
        <div className="text-sm text-gray-500 line-clamp-1 mt-0.5">{ticket.descriptionPreview}</div>
      </td>
      <td className="px-4 py-3">
        <StatusBadge status={ticket.status} />
      </td>
      <td className="px-4 py-3">
        <PriorityBadge priority={ticket.priority} />
      </td>
      <td className="px-4 py-3 text-sm text-gray-600">
        {formatSubmitted(ticket.createdAt)}
      </td>
    </tr>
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

export default function OngoingConcerns() {
  const toast = useToast();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [page, setPage] = useState(1);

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

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {loading ? (
        <LoadingState />
      ) : error ? (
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
      ) : tickets.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Ticket
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Priority
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Submitted
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {visibleTickets.map((ticket) => (
                  <TicketRow key={ticket.id} ticket={ticket} />
                ))}
              </tbody>
            </table>
          </div>

          {tickets.length > PAGE_SIZE && (
            <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
              <div className="text-sm text-gray-600">
                Showing {((currentPage - 1) * PAGE_SIZE) + 1} to{" "}
                {Math.min(currentPage * PAGE_SIZE, tickets.length)} of{" "}
                {tickets.length} tickets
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
        </>
      )}
    </div>
  );
}
