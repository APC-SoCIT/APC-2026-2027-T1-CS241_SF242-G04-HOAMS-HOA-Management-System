import { useEffect, useMemo, useRef, useState } from "react";
import Sidebar from "#layouts/sidebar";
import DashboardHeader from "#layouts/dashboard-header"
import DashboardShell from "#layouts/dashboard-shell"
import {
    ADMIN_NAV,
  RESIDENT_NAV
} from "#features/dashboard"
import { usePageTitle } from "#hooks/use-page-title";
import { useAuth } from "#contexts/AuthContext";

// Stand-in pictures so the multi-image layout can be seen without real files.
// Delete this once your announcements come with real image URLs.
const mockImage = (label, from, to) =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='600' viewBox='0 0 1200 600'>` +
      `<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>` +
      `<stop offset='0' stop-color='${from}'/><stop offset='1' stop-color='${to}'/>` +
      `</linearGradient></defs><rect width='1200' height='600' fill='url(#g)'/>` +
      `<text x='600' y='320' font-size='56' text-anchor='middle' fill='white' font-family='sans-serif'>${label}</text></svg>`
  );

// Replace with data from your API when it's ready.
// `images` is an array (can be empty). The list shows only the first one;
// the announcement itself shows all of them. With no images, a gray block shows.
// `priority` is one of "High", "Medium", "Low".
const ANNOUNCEMENTS = [
  {
    id: 1,
    title: "Water interruption this Saturday",
    category: "Maintenance",
    priority: "High",
    date: "2026-11-24",
    images: [
      mockImage("Water works 1", "#4652A3", "#2E3192"),
      mockImage("Water works 2", "#0e7490", "#164e63"),
      mockImage("Water works 3", "#7c3aed", "#4c1d95"),
    ],
    views: 1456,
    body:
      "Water service will be off from 8:00 AM to 4:00 PM on Saturday, November 28, while the main line is repaired. Please store enough water ahead of time. Service will return gradually after 4:00 PM.\n\nThe repair covers the main pipe along the east entrance. Units near the clubhouse may notice low pressure or cloudy water for a short while afterwards. Letting the tap run for a few minutes clears it up.\n\nFor questions or special needs, such as households with infants or elderly members, please contact the admin office so we can arrange extra water supply.",
  },
  {
    id: 2,
    title: "Homeowners' general assembly",
    category: "Meeting",
    priority: "Medium",
    date: "2026-11-22",
    images: [
      mockImage("Assembly 1", "#be185d", "#831843"),
      mockImage("Assembly 2", "#b45309", "#78350f"),
    ],
    views: 892,
    body:
      "The year-end general assembly is on December 6 at 3:00 PM in the clubhouse. We'll cover the 2027 budget and the election of new officers. Please bring a valid ID.\n\nIf you can't attend, you may send a representative with a signed authorization letter. Copies of the draft budget are available at the admin office.",
  },
  {
    id: 3,
    title: "Christmas lights and decoration contest",
    category: "Event",
    priority: "Low",
    date: "2026-11-20",
    images: [mockImage("Christmas contest", "#15803d", "#14532d")],
    views: 640,
    body:
      "Register your house at the admin office by December 1. Judging happens on December 15, and winners are announced at the Christmas party.",
  },
  {
    id: 4,
    title: "Updated gate pass rules for visitors",
    category: "Policy",
    priority: "Medium",
    date: "2026-11-15",
    images: [mockImage("Grass")],
    views: 1203,
    body:
      "Starting December 1, visitors must be pre-registered through the resident portal or show a valid ID at the gate. Delivery riders will receive a one-time pass.",
  },
];

const PRIORITIES = [
  { value: "High", label: "High priority", dot: "bg-rose-500" },
  { value: "Medium", label: "Medium", dot: "bg-amber-500" },
  { value: "Low", label: "Low", dot: "bg-emerald-500" },
];

const PRIORITY_DOT = Object.fromEntries(PRIORITIES.map((p) => [p.value, p.dot]));

// Announcements per page. Raise this once you have more real data.
const PAGE_SIZE = 3;

// 1 … 4 5 6 … 12 style list for long page counts, all numbers when short.
function getPageList(total, current) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const keep = [...new Set([1, total, current - 1, current, current + 1])]
    .filter((n) => n >= 1 && n <= total)
    .sort((a, b) => a - b);
  const out = [];
  keep.forEach((n, i) => {
    if (i) {
      const prev = keep[i - 1];
      if (n - prev === 2) out.push(prev + 1);
      else if (n - prev > 2) out.push("…");
    }
    out.push(n);
  });
  return out;
}

const formatDate = (iso) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

/* ---------- small inline icons (no extra dependency) ---------- */
function Icon({ children, className = "h-5 w-5", fill = "none" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={fill}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const SortIcon = ({ flipped }) => (
  <Icon className={"h-5 w-5 transition-transform " + (flipped ? "rotate-180" : "")}>
    <path d="M3 6h9M3 12h6M3 18h3" />
    <path d="M17 19V5M13 9l4-4 4 4" />
  </Icon>
);
const SearchIcon = () => (
  <Icon className="h-4 w-4">
    <circle cx="11" cy="11" r="7" />
    <path d="m21 21-4.3-4.3" />
  </Icon>
);
const FilterIcon = () => (
  <Icon>
    <path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" />
  </Icon>
);
const ThumbIcon = ({ filled }) => (
  <Icon className="h-4 w-4" fill={filled ? "currentColor" : "none"}>
    <path d="M7 10v12" />
    <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
  </Icon>
);
const HeartIcon = ({ filled }) => (
  <Icon className="h-4 w-4" fill={filled ? "currentColor" : "none"}>
    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
  </Icon>
);
const ChevronLeftIcon = () => (
  <Icon className="h-4 w-4">
    <path d="m15 18-6-6 6-6" />
  </Icon>
);
const ChevronRightIcon = () => (
  <Icon className="h-4 w-4">
    <path d="m9 18 6-6-6-6" />
  </Icon>
);

const TriangleLeftIcon = () => (
  <Icon className="h-4 w-4" fill="currentColor">
    <path d="M15 6v12l-8-6z" />
  </Icon>
);
const EyeIcon = () => (
  <Icon>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
);

// Colored thumbs-up / heart reactions.
// readOnly (list view): shows the state but can't be clicked. You have to open
// the announcement to react to it.
function Reactions({ state, onToggle, readOnly = false }) {
  const base =
    "relative flex h-7 w-7 items-center justify-center rounded-full ring-2 ring-white transition-colors";
  const likeColor = state.like
    ? "bg-indigo-600 text-white"
    : "bg-indigo-100 text-indigo-600";
  const loveColor = state.love
    ? "bg-rose-500 text-white"
    : "bg-rose-100 text-rose-500";

  if (readOnly) {
    const mine = [state.like && "liked", state.love && "loved"].filter(Boolean);
    return (
      <div className="flex items-center" title="Open the announcement to react">
        <span className={`${base} ${likeColor}`} aria-hidden="true">
          <ThumbIcon filled={state.like} />
        </span>
        <span className={`${base} -ml-2 ${loveColor}`} aria-hidden="true">
          <HeartIcon filled={state.love} />
        </span>
        <span className="sr-only">
          {mine.length
            ? `You ${mine.join(" and ")} this announcement.`
            : "Open the announcement to react."}
        </span>
      </div>
    );
  }

  const focus =
    "focus:outline-none focus-visible:z-20 focus-visible:ring-indigo-500";
  return (
    <div className="flex items-center">
      <button
        type="button"
        onClick={() => onToggle("like")}
        aria-pressed={state.like}
        aria-label="Like"
        className={`${base} ${focus} ${likeColor} ${state.like ? "" : "hover:bg-indigo-200"}`}
      >
        <ThumbIcon filled={state.like} />
      </button>
      <button
        type="button"
        onClick={() => onToggle("love")}
        aria-pressed={state.love}
        aria-label="Love"
        className={`${base} -ml-2 ${focus} ${loveColor} ${state.love ? "" : "hover:bg-rose-200"}`}
      >
        <HeartIcon filled={state.love} />
      </button>
    </div>
  );
}

// Shared by the desktop card and the small-screen dropdown.
function PriorityList({ selected, onToggle }) {
  return (
    <ul className="space-y-1">
      {PRIORITIES.map((p) => (
        <li key={p.value}>
          <label className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm font-medium text-[#1A1A2E] hover:bg-gray-100">
            <input
              type="checkbox"
              checked={selected.includes(p.value)}
              onChange={() => onToggle(p.value)}
              className="h-4 w-4 cursor-pointer accent-indigo-600"
            />
            <span className={`h-2 w-2 rounded-full ${p.dot}`} aria-hidden="true" />
            {p.label}
          </label>
        </li>
      ))}
    </ul>
  );
}

// Detail-view banner. One image shows as a plain banner; several get arrows,
// a counter and a thumbnail strip. Remounts per announcement (keyed by the article).
function Gallery({ images, title }) {
  const [index, setIndex] = useState(0);
  const count = images.length;
  const go = (n) => setIndex((n + count) % count);

  if (count === 0) {
    return (
      <div
        className="mt-5 h-40 w-full rounded-3xl bg-gray-300 sm:h-52 lg:h-60"
        aria-hidden="true"
      />
    );
  }

  const arrow =
    "absolute top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-gray-800 shadow transition-colors hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500";

  return (
    <div
      className="mt-5"
      role="group"
      aria-roledescription="carousel"
      aria-label={`${title} photos`}
      onKeyDown={(e) => {
        if (count < 2) return;
        if (e.key === "ArrowLeft") go(index - 1);
        if (e.key === "ArrowRight") go(index + 1);
      }}
    >
      <div className="relative overflow-hidden rounded-3xl bg-gray-200">
        <img
          key={index}
          src={images[index]}
          alt={`${title}, photo ${index + 1} of ${count}`}
          className="announce-fade h-40 w-full object-cover sm:h-52 lg:h-60"
        />

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label="Previous photo"
              className={`${arrow} left-3`}
            >
              <ChevronLeftIcon />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label="Next photo"
              className={`${arrow} right-3`}
            >
              <ChevronRightIcon />
            </button>
            <span
              className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-0.5 text-xs text-white"
              aria-live="polite"
            >
              {index + 1} / {count}
            </span>
          </>
        )}
      </div>

      {count > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto p-1">
          {images.map((src, i) => (
            <li key={i} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                className={
                  "block h-14 w-20 overflow-hidden rounded-xl ring-2 transition focus:outline-none focus-visible:ring-indigo-500 " +
                  (i === index
                    ? "ring-indigo-600"
                    : "opacity-70 ring-transparent hover:opacity-100")
                }
              >
                <img
                  src={src}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function AdminAnnouncement() {
  usePageTitle("Resident");
  const { user } = useAuth();

  const [query, setQuery] = useState("");
  // All priorities start checked; unchecking one hides those announcements.
  const [priorities, setPriorities] = useState(PRIORITIES.map((p) => p.value));
  const [newestFirst, setNewestFirst] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);
  // Which announcement is open in the detail view (null = show the list)
  const [selectedId, setSelectedId] = useState(null);
  const backRef = useRef(null);
  const restoreFocusRef = useRef(null);
  const [page, setPage] = useState(1);
  // 1 = moved forward, -1 = moved back, 0 = no slide (first load / filters)
  const [direction, setDirection] = useState(0);
  const panelRef = useRef(null);
  // { [id]: { like: boolean, love: boolean } }
  const [reactions, setReactions] = useState({});

  const toggleReaction = (id, key) =>
    setReactions((prev) => ({
      ...prev,
      [id]: { like: false, love: false, ...prev[id], [key]: !prev[id]?.[key] },
    }));

  const togglePriority = (value) =>
    setPriorities((prev) =>
      prev.includes(value) ? prev.filter((p) => p !== value) : [...prev, value]
    );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ANNOUNCEMENTS.filter(
      (a) =>
        priorities.includes(a.priority) &&
        (!q ||
          a.title.toLowerCase().includes(q) ||
          a.body.toLowerCase().includes(q))
    ).sort((a, b) => {
      const byDate = new Date(a.date) - new Date(b.date);
      return newestFirst ? -byDate : byDate;
    });
  }, [query, priorities, newestFirst]);

  // Searching, filtering or re-sorting goes back to page 1.
  useEffect(() => {
    setPage(1);
    setDirection(0);
    setSelectedId(null);
  }, [query, priorities, newestFirst]);

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = visible.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const goToPage = (n) => {
    if (n < 1 || n > totalPages || n === currentPage) return;
    setDirection(n > currentPage ? 1 : -1);
    setPage(n);
    panelRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  const selected = ANNOUNCEMENTS.find((a) => a.id === selectedId) ?? null;

  const scrollToPanel = () =>
    panelRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });

  const openDetail = (id) => {
    setDirection(1);
    setSelectedId(id);
    scrollToPanel();
  };

  const closeDetail = () => {
    setDirection(-1);
    restoreFocusRef.current = selectedId;
    setSelectedId(null);
    scrollToPanel();
  };

  // Move focus into the detail view, and back to the card when returning.
  useEffect(() => {
    if (selectedId != null) {
      backRef.current?.focus({ preventScroll: true });
    } else if (restoreFocusRef.current != null) {
      document
        .getElementById(`ann-open-${restoreFocusRef.current}`)
        ?.focus({ preventScroll: true });
      restoreFocusRef.current = null;
    }
  }, [selectedId]);

  const toolbarBtn =
    "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-gray-800 transition-colors hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500";

  return (
    <DashboardShell sidebar={<Sidebar items={ADMIN_NAV} />}>
      <DashboardHeader name={user.firstName} defaultName="Resident" />

      {/* 3/4 announcements, 1/4 search + filters (stacks on small screens) */}
      <section className="grid w-full max-w-none grid-cols-1 items-start gap-4 sm:px-6 pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-20 lg:grid-cols-4">
        {/* Announcements (3/4) */}
        <div
          ref={panelRef}
          className="scroll-mt-4 overflow-hidden rounded-3xl bg-white p-5 shadow-sm sm:p-8 lg:col-span-3"
        >
          {selected ? (
            /* ---------- Detail view ---------- */
            <article
              key={selected.id}
              className="announce-enter-next"
              onKeyDown={(e) => e.key === "Escape" && closeDetail()}
            >
              <button
                ref={backRef}
                type="button"
                onClick={closeDetail}
                aria-label="Back to announcements"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-800 transition-colors hover:bg-gray-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <TriangleLeftIcon />
              </button>

              {/* Banner: all images */}
              <Gallery images={selected.images} title={selected.title} />

              {/* Title + meta */}
              <header className="mt-6 text-center">
                <h2 className="text-2xl font-bold text-[#1A1A2E]">
                  {selected.title}
                </h2>
                <div className="mt-1 flex flex-wrap items-center justify-center gap-2 text-xs text-gray-500">
                  <span>{selected.category}</span>
                  <span className="h-4 w-px bg-gray-400" aria-hidden="true" />
                  <time dateTime={selected.date}>{formatDate(selected.date)}</time>
                  <span className="h-4 w-px bg-gray-400" aria-hidden="true" />
                  <span className="flex items-center gap-1.5">
                    <span
                      className={`h-2 w-2 rounded-full ${PRIORITY_DOT[selected.priority]}`}
                      aria-hidden="true"
                    />
                    {selected.priority}
                  </span>
                </div>
              </header>

              {/* Body */}
              <div className="mx-auto mt-8 max-w-3xl space-y-5 leading-relaxed text-gray-700">
                {selected.body.split(/\n{2,}/).map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>

              {/* Views + reactions */}
              <footer className="mx-auto mt-8 flex max-w-3xl items-center justify-between text-xs text-gray-500">
                <span className="flex items-center gap-2">
                  <EyeIcon />
                  {selected.views.toLocaleString("en-US")} Views
                </span>
                <Reactions
                  state={reactions[selected.id] ?? { like: false, love: false }}
                  onToggle={(key) => toggleReaction(selected.id, key)}
                />
              </footer>
            </article>
          ) : (
            /* ---------- List view ---------- */
            <>
              <h2 className="text-lg font-bold text-[#1A1A2E]">
                Recent Announcements
              </h2>

              {/* key={currentPage} remounts the list so the slide-in plays on every page change */}
              <ul
                key={currentPage}
                className={
                  "mt-6 space-y-8 " +
                  (direction > 0
                    ? "announce-enter-next"
                    : direction < 0
                    ? "announce-enter-prev"
                    : "")
                }
              >
                {visible.length === 0 && (
                  <li className="py-10 text-center text-sm text-gray-600">
                    No announcements match your search or filter.
                  </li>
                )}

                {paged.map((a) => {
                  const r = reactions[a.id] ?? { like: false, love: false };
                  return (
                    <li
                      key={a.id}
                      // Clicking anywhere on the card opens it (buttons handle themselves).
                      onClick={(e) => {
                        if (!e.target.closest("button")) openDetail(a.id);
                      }}
                      className="flex cursor-pointer flex-col gap-4 sm:flex-row sm:gap-6"
                    >
                      {/* Image: only the first one is shown in the list */}
                      {a.images[0] ? (
                        <div className="relative h-48 w-full shrink-0 sm:h-44 sm:w-56">
                          <img
                            src={a.images[0]}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full rounded-3xl object-cover"
                          />
                          {a.images.length > 1 && (
                            <span
                              className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white"
                              title={`${a.images.length} photos`}
                            >
                              +{a.images.length - 1}
                              <span className="sr-only"> more photos</span>
                            </span>
                          )}
                        </div>
                      ) : (
                        <div
                          className="h-48 w-full shrink-0 rounded-3xl bg-gray-300 sm:h-44 sm:w-56"
                          aria-hidden="true"
                        />
                      )}

                      {/* Text */}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                          <span>{a.category}</span>
                          <span className="h-4 w-px bg-gray-400" aria-hidden="true" />
                          <time dateTime={a.date}>{formatDate(a.date)}</time>
                          <span className="h-4 w-px bg-gray-400" aria-hidden="true" />
                          <span className="flex items-center gap-1.5">
                            <span
                              className={`h-2 w-2 rounded-full ${PRIORITY_DOT[a.priority]}`}
                              aria-hidden="true"
                            />
                            {a.priority}
                          </span>
                        </div>

                        <h3 className="mt-1 text-sm font-medium text-[#1A1A2E]">
                          <button
                            id={`ann-open-${a.id}`}
                            type="button"
                            onClick={() => openDetail(a.id)}
                            className="rounded text-left text-[#1A1A2E] transition-colors hover:text-[#2E3192] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                          >
                            {a.title}
                          </button>
                        </h3>

                        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-gray-700">
                          {a.body.split(/\n{2,}/)[0]}
                        </p>

                        <div className="mt-3 flex items-center gap-3">
                          <Reactions state={r} readOnly />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {totalPages > 1 && (
                <nav
                  aria-label="Pagination"
                  className="mt-8 flex flex-wrap items-center justify-center gap-1"
                >
                  <button
                    type="button"
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="flex h-9 items-center gap-1 rounded-lg px-3 text-sm text-gray-800 transition-colors hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:text-gray-400 disabled:hover:bg-transparent"
                  >
                    <ChevronLeftIcon />
                    <span className="hidden sm:inline">Previous</span>
                    <span className="sr-only sm:hidden">Previous page</span>
                  </button>

                  {getPageList(totalPages, currentPage).map((item, i) =>
                    item === "…" ? (
                      <span key={`gap-${i}`} className="px-1 text-gray-500" aria-hidden="true">
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => goToPage(item)}
                        aria-label={`Page ${item}`}
                        aria-current={item === currentPage ? "page" : undefined}
                        className={
                          "h-9 min-w-9 rounded-lg px-2 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 " +
                          (item === currentPage
                            ? "bg-indigo-600 font-medium text-white"
                            : "text-gray-800 hover:bg-gray-100")
                        }
                      >
                        {item}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="flex h-9 items-center gap-1 rounded-lg px-3 text-sm text-gray-800 transition-colors hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:text-gray-400 disabled:hover:bg-transparent"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <span className="sr-only sm:hidden">Next page</span>
                    <ChevronRightIcon />
                  </button>
                </nav>
              )}
            </>
          )}
        </div>

        {/* Search + priority filter (1/4). Shows first on small screens. */}
        <aside className="order-first space-y-4 lg:sticky lg:top-6 lg:order-none lg:col-span-1">
          <div className="flex items-center gap-2">
            <label className="relative block min-w-0 flex-1">
              <span className="sr-only">Search announcements</span>
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                <SearchIcon />
              </span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search"
                className="h-10 w-full rounded-xl border border-gray-300 bg-white pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              />
            </label>

            <button
              type="button"
              onClick={() => setNewestFirst((v) => !v)}
              className={toolbarBtn}
              aria-label={
                newestFirst
                  ? "Sorted newest first. Switch to oldest first"
                  : "Sorted oldest first. Switch to newest first"
              }
              title={newestFirst ? "Newest first" : "Oldest first"}
            >
              <SortIcon flipped={!newestFirst} />
            </button>

            {/* Small screens: priority filter collapses into an icon + dropdown */}
            <div
              className="relative lg:hidden"
              onKeyDown={(e) => e.key === "Escape" && setFilterOpen(false)}
            >
              <button
                type="button"
                onClick={() => setFilterOpen((v) => !v)}
                className={toolbarBtn}
                aria-label="Filter by priority"
                aria-haspopup="true"
                aria-expanded={filterOpen}
                title="Filter by priority"
              >
                <FilterIcon />
                {priorities.length !== PRIORITIES.length && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-indigo-600" />
                )}
              </button>

              {filterOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setFilterOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    role="group"
                    aria-label="Filter by priority"
                    className="absolute right-0 z-20 mt-2 w-52 rounded-xl bg-white p-3 shadow-lg"
                  >
                    <h2 className="mb-2 px-2 text-sm font-bold text-[#1A1A2E]">
                      Priority
                    </h2>
                    <PriorityList selected={priorities} onToggle={togglePriority} />
                  </div>
                </>
              )}
            </div>
          </div>

          <fieldset className="hidden rounded-2xl bg-white p-4 shadow-sm lg:block">
            <legend className="sr-only">Filter by priority</legend>
            <h2 className="mb-3 text-lg font-bold text-[#1A1A2E]" aria-hidden="true">
              Priority
            </h2>

            <PriorityList selected={priorities} onToggle={togglePriority} />
          </fieldset>
        </aside>

        {/* Page-switch animation (skipped for people who prefer reduced motion) */}
        <style>{`
          @keyframes announceInNext {
            from { opacity: 0; transform: translateX(24px); }
            to   { opacity: 1; transform: none; }
          }
          @keyframes announceInPrev {
            from { opacity: 0; transform: translateX(-24px); }
            to   { opacity: 1; transform: none; }
          }
          .announce-enter-next { animation: announceInNext 300ms ease-out both; }
          .announce-enter-prev { animation: announceInPrev 300ms ease-out both; }
          @keyframes announceFade { from { opacity: 0; } to { opacity: 1; } }
          .announce-fade { animation: announceFade 200ms ease-out both; }
          @media (prefers-reduced-motion: reduce) {
            .announce-enter-next, .announce-enter-prev, .announce-fade { animation: none; }
          }
        `}</style>
      </section>
    </DashboardShell>
  );
}