import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ListFilter,
  Loader2,
  Search,
  X,
} from "lucide-react";

import { useToast } from "#contexts/ToastContext";
import {
  CATEGORY_OPTIONS,
  PRIORITY_LABELS,
  PRIORITY_OPTIONS,
  STATUS_FILTER_OPTIONS,
  STATUS_LABELS,
  fetchAllTickets,
  formatDate,
  ticketTitle,
} from "./ticket-meta";
import { HighPriorityMarker, StatusIcon } from "./ticket-status";

const PAGE_SIZE = 10;
const CONCERNS_BASE = "/admin/concerns";

const selectClass =
  "w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm text-[#1A1A2E] outline-none transition focus:border-[#2E3192] focus:ring-2 focus:ring-[#2E3192]/10";

const EMPTY_FILTERS = { status: "all", priority: "all", category: "all" };

function matchesQuery(ticket, query) {
  const haystack = [
    ticket.ticketCode,
    ticket.descriptionPreview,
    ticket.categoryLabel,
    ticket.resident?.name,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

export default function AdminTicketList() {
  const navigate = useNavigate();
  const toast = useToast();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError(null);
      try {
        const all = await fetchAllTickets();
        if (!cancelled) setTickets(all);
      } catch (err) {
        if (cancelled) return;
        console.error("Failed to fetch tickets:", err);
        setError(err.message || "Failed to load concerns");
        toast.error("Couldn't load concerns. Please try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [reloadToken, toast]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets.filter((ticket) => {
      if (filters.status !== "all" && ticket.status !== filters.status) return false;
      if (filters.priority !== "all" && ticket.priority !== filters.priority) return false;
      if (filters.category !== "all" && ticket.category !== filters.category) return false;
      if (q && !matchesQuery(ticket, q)) return false;
      return true;
    });
  }, [tickets, filters, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const resetToFirstPage = () => setPage(1);

  const setFilter = (name, value) => {
    setFilters((prev) => ({ ...prev, [name]: value }));
    resetToFirstPage();
  };

  const clearFilters = () => {
    setFilters(EMPTY_FILTERS);
    resetToFirstPage();
  };

  const handleQueryChange = (value) => {
    setQuery(value);
    resetToFirstPage();
  };

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages) return;
    setPage(newPage);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar, aligned right */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {/* Filter icon button + dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-label="Filters"
            aria-expanded={filtersOpen}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-gray-200 text-[#1A1A2E] transition hover:bg-gray-300"
          >
            <ListFilter size={16} />
          </button>

          {filtersOpen && (
            <div className="absolute right-0 z-20 mt-2 w-60 rounded-xl border border-gray-200 bg-white p-3 shadow-lg">
              <div className="space-y-3">
                <div>
                  <label htmlFor="filter-status" className="mb-1 block text-xs font-semibold text-gray-600">
                    Status
                  </label>
                  <select
                    id="filter-status"
                    value={filters.status}
                    onChange={(e) => setFilter("status", e.target.value)}
                    className={selectClass}
                  >
                    <option value="all">All</option>
                    {STATUS_FILTER_OPTIONS.map((value) => (
                      <option key={value} value={value}>{STATUS_LABELS[value]}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="filter-priority" className="mb-1 block text-xs font-semibold text-gray-600">
                    Priority
                  </label>
                  <select
                    id="filter-priority"
                    value={filters.priority}
                    onChange={(e) => setFilter("priority", e.target.value)}
                    className={selectClass}
                  >
                    <option value="all">All</option>
                    {PRIORITY_OPTIONS.map((value) => (
                      <option key={value} value={value}>{PRIORITY_LABELS[value]}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="filter-category" className="mb-1 block text-xs font-semibold text-gray-600">
                    Category
                  </label>
                  <select
                    id="filter-category"
                    value={filters.category}
                    onChange={(e) => setFilter("category", e.target.value)}
                    className={selectClass}
                  >
                    <option value="all">All</option>
                    {CATEGORY_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-semibold text-[#2E3192] hover:underline"
                >
                  Clear filters
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Search */}
        <div className="relative w-56 max-w-full">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Search"
            aria-label="Search concerns"
            className="w-full rounded-full border border-gray-200 bg-white py-2 pl-9 pr-8 text-sm text-[#1A1A2E] outline-none transition focus:border-[#2E3192] focus:ring-2 focus:ring-[#2E3192]/10"
          />
          {query && (
            <button
              type="button"
              onClick={() => handleQueryChange("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center rounded-xl bg-gray-200 py-16">
          <Loader2 className="animate-spin text-[#2E3192]" size={32} />
        </div>
      ) : error ? (
        <div className="rounded-xl bg-gray-200 p-6 text-center text-red-600">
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
      ) : filtered.length === 0 ? (
        <div className="rounded-xl bg-gray-200 py-16 text-center">
          <p className="text-sm text-gray-500">No concerns match.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-4">
            {visible.map((ticket) => (
              <ConcernCard key={ticket.id} ticket={ticket} onOpen={() => navigate(`${CONCERNS_BASE}/${ticket.id}`)} />
            ))}
          </div>

          {filtered.length > PAGE_SIZE && (
            <div className="flex items-center justify-between rounded-xl bg-gray-200 px-4 py-3">
              <div className="text-sm text-gray-600">
                Showing {((currentPage - 1) * PAGE_SIZE) + 1} to{" "}
                {Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length} concerns
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage <= 1}
                  aria-label="Previous page"
                  className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft size={16} className="inline" />
                </button>
                <span className="px-3 py-1.5 text-sm font-medium text-gray-700">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  aria-label="Next page"
                  className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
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

function ConcernCard({ ticket, onOpen }) {
  const high = ticket.priority === "high";

  return (
    <article className="relative overflow-hidden rounded-xl bg-gray-200 p-4">
      {/* top-left: high marker + ticket code */}
      <div className="flex items-center gap-2 pr-24">
        {high && <HighPriorityMarker />}
        <span className="truncate font-mono text-xs text-[#1A1A2E]">{ticket.ticketCode}</span>
      </div>

      {/* top-right meta */}
      <div className="absolute right-4 top-4 text-right text-xs text-gray-500">
        {formatDate(ticket.createdAt)} | {ticket.statusLabel || STATUS_LABELS[ticket.status] || ticket.status} |{" "}
        {ticket.priorityLabel || "No priority"}
      </div>

      {/* title */}
      <h3 className="mt-3 max-w-[75%] text-base font-semibold text-[#1A1A2E]">
        {ticketTitle(ticket)}
      </h3>

      {/* preview, 2 lines, constrained so it never overlaps the corner icon */}
      <p className="mt-1 line-clamp-2 max-w-[75%] text-sm text-gray-600">
        {ticket.descriptionPreview}
      </p>

      <button
        type="button"
        onClick={onOpen}
        className="mt-3 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold text-[#1A1A2E] transition hover:bg-gray-50"
      >
        View Full Details
      </button>

      {/* large status icon, cropped by the card edge */}
      <span className="pointer-events-none absolute -bottom-3 -right-3 text-gray-300">
        <StatusIcon status={ticket.status} size={64} />
      </span>
    </article>
  );
}
