import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Sidebar from "#layouts/sidebar";
import DashboardHeader from "#layouts/dashboard-header"
import DashboardShell from "#layouts/dashboard-shell"
import {
  ADMIN_NAV
} from "#features/dashboard"
import { usePageTitle } from "#hooks/use-page-title";
import { useAuth } from "#contexts/AuthContext";

// Stand-in pictures so the multi-image layout can be seen without real files.
// Delete this once your announcements come with real image URLs.
const mockImage = (label, from = "#4652A3", to = "#2E3192") =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='600' viewBox='0 0 1200 600'>` +
      `<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>` +
      `<stop offset='0' stop-color='${from}'/><stop offset='1' stop-color='${to}'/>` +
      `</linearGradient></defs><rect width='1200' height='600' fill='url(#g)'/>` +
      `<text x='600' y='320' font-size='56' text-anchor='middle' fill='white' font-family='sans-serif'>${label}</text></svg>`
  );

// How creating / editing opens:
//   "popup" - a dialog on top of the list
//   "page"  - replaces the list, laid out like the announcement reading view
const FORM_STYLE = "popup";

// Same limits as the announcements API.
const MAX_IMAGES = 10;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png"];

// Same values the announcements API accepts for each field.
const CATEGORIES = [
  { value: "info", label: "Info" },
  { value: "reminder", label: "Reminder" },
];

const PRIORITIES = [
  { value: "high", label: "High priority", dot: "bg-rose-500" },
  { value: "medium", label: "Medium", dot: "bg-amber-500" },
  { value: "low", label: "Low", dot: "bg-emerald-500" },
];

const ACCESS_LEVELS = [
  { value: "community", label: "Community", hint: "Residents, staff and board members can see it." },
  { value: "public", label: "Public", hint: "Everyone can see it, including signed-out visitors." },
];

const PRIORITY_DOT = Object.fromEntries(PRIORITIES.map((p) => [p.value, p.dot]));

const capitalize = (v) => (v ? v.charAt(0).toUpperCase() + v.slice(1) : "");

// Replace with data from your API when it's ready. Field names match the API:
// title, content, category, priority, accessLevel, images (an array, can be empty).
// The list shows only the first image; the announcement itself shows all of them.
const ANNOUNCEMENTS = [
  {
    id: 1,
    title: "Water interruption this Saturday",
    category: "reminder",
    priority: "high",
    accessLevel: "community",
    date: "2026-11-24",
    images: [
      mockImage("Water works 1", "#4652A3", "#2E3192"),
      mockImage("Water works 2", "#0e7490", "#164e63"),
      mockImage("Water works 3", "#7c3aed", "#4c1d95"),
    ],
    views: 1456,
    content:
      "Water service will be off from 8:00 AM to 4:00 PM on Saturday, November 28, while the main line is repaired. Please store enough water ahead of time. Service will return gradually after 4:00 PM.\n\nThe repair covers the main pipe along the east entrance. Units near the clubhouse may notice low pressure or cloudy water for a short while afterwards. Letting the tap run for a few minutes clears it up.\n\nFor questions or special needs, such as households with infants or elderly members, please contact the admin office so we can arrange extra water supply.",
  },
  {
    id: 2,
    title: "Homeowners' general assembly",
    category: "info",
    priority: "medium",
    accessLevel: "community",
    date: "2026-11-22",
    images: [
      mockImage("Assembly 1", "#be185d", "#831843"),
      mockImage("Assembly 2", "#b45309", "#78350f"),
    ],
    views: 892,
    content:
      "The year-end general assembly is on December 6 at 3:00 PM in the clubhouse. We'll cover the 2027 budget and the election of new officers. Please bring a valid ID.\n\nIf you can't attend, you may send a representative with a signed authorization letter. Copies of the draft budget are available at the admin office.",
  },
  {
    id: 3,
    title: "Christmas lights and decoration contest",
    category: "info",
    priority: "low",
    accessLevel: "public",
    date: "2026-11-20",
    images: [mockImage("Christmas contest", "#15803d", "#14532d")],
    views: 640,
    content:
      "Register your house at the admin office by December 1. Judging happens on December 15, and winners are announced at the Christmas party.",
  },
  {
    id: 4,
    title: "Updated gate pass rules for visitors",
    category: "info",
    priority: "medium",
    accessLevel: "community",
    date: "2026-11-15",
    images: [mockImage("Grass", "#15803d", "#166534")],
    views: 1203,
    content:
      "Starting December 1, visitors must be pre-registered through the resident portal or show a valid ID at the gate. Delivery riders will receive a one-time pass.",
  },
  {
    id: 5,
    title: "Board meeting: security vendor renewal",
    category: "reminder",
    priority: "medium",
    accessLevel: "internal",
    date: "2026-11-12",
    images: [],
    views: 37,
    content:
      "The security vendor contract ends on December 31. Please review the three proposals before the next board meeting so we can vote on the renewal.",
  },
];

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

const PlusIcon = () => (
  <Icon className="h-4 w-4">
    <path d="M12 5v14M5 12h14" />
  </Icon>
);
const PencilIcon = () => (
  <Icon className="h-4 w-4">
    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
    <path d="m15 5 4 4" />
  </Icon>
);
const TrashIcon = () => (
  <Icon className="h-4 w-4">
    <path d="M3 6h18" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    <path d="M10 11v6M14 11v6" />
  </Icon>
);
const XIcon = () => (
  <Icon className="h-4 w-4">
    <path d="M18 6 6 18M6 6l12 12" />
  </Icon>
);
const ImageIcon = () => (
  <Icon>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <circle cx="9" cy="9" r="2" />
    <path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" />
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

/* ---------- Admin pieces: dialog, form, image picker ---------- */

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Dialog on top of the page. Escape closes it, Tab stays inside, focus returns
// to whatever opened it. Put data-autofocus on the element that should get focus first.
function Modal({ title, onClose, children, size = "max-w-2xl", closeOnBackdrop = true }) {
  const panelRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const panel = panelRef.current;
    (panel?.querySelector("[data-autofocus]") ?? panel?.querySelector(FOCUSABLE) ?? panel)?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      opener?.focus?.();
    };
  }, []);

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const nodes = [...panelRef.current.querySelectorAll(FOCUSABLE)].filter(
      (n) => n.offsetParent !== null
    );
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4"
      onKeyDown={onKeyDown}
    >
      <div
        className="announce-fade absolute inset-0 bg-black/50"
        onClick={closeOnBackdrop ? onClose : undefined}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`announce-pop relative flex max-h-[92dvh] w-full ${size} flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl focus:outline-none sm:rounded-3xl`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-gray-200 px-5 py-4 sm:px-6">
          <h2 id={titleId} className="text-lg font-bold text-[#1A1A2E]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <XIcon />
          </button>
        </div>
        <div className="overflow-y-auto px-5 pt-5 sm:px-6">{children}</div>
      </div>
    </div>,
    document.body
  );
}

// State + validation for the create / edit form. The values use the API's field
// names, so onSubmit receives exactly what createAnnouncement / updateAnnouncement expect:
//   { title, content, category, priority, accessLevel, images: File[], clearImages? }
const EMPTY_VALUES = {
  title: "",
  content: "",
  category: "info",
  priority: "medium",
  accessLevel: "community",
};

function useAnnouncementForm({ initial, onSubmit }) {
  const editing = Boolean(initial);
  const [values, setValues] = useState(() =>
    initial
      ? {
          title: initial.title,
          content: initial.content,
          category: initial.category,
          priority: initial.priority,
          accessLevel: initial.accessLevel,
        }
      : EMPTY_VALUES
  );
  const [files, setFiles] = useState([]); // newly chosen images
  const [clearImages, setClearImages] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [saving, setSaving] = useState(false);
  const formRef = useRef(null);

  const initialImageCount = editing ? initial.images.length : 0;
  const existing = editing && !clearImages ? initial.images : [];

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const addFiles = (list) => {
    const problems = [];
    const accepted = [];
    for (const f of Array.from(list)) {
      if (!IMAGE_TYPES.includes(f.type)) problems.push(`${f.name} isn't a JPG or PNG.`);
      else if (f.size > MAX_IMAGE_BYTES) problems.push(`${f.name} is over 5 MB.`);
      else accepted.push(f);
    }
    const room = Math.max(MAX_IMAGES - existing.length - files.length, 0);
    if (accepted.length > room) {
      problems.push(`An announcement can have ${MAX_IMAGES} images at most.`);
    }
    setFiles((prev) => [...prev, ...accepted.slice(0, room)]);
    setErrors((er) => ({ ...er, images: problems.join(" ") || undefined }));
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setErrors((er) => ({ ...er, images: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const next = {};
    if (!values.title.trim()) next.title = "Add a title.";
    if (!values.content.trim()) next.content = "Add the announcement text.";
    if (existing.length + files.length > MAX_IMAGES) {
      next.images = `An announcement can have ${MAX_IMAGES} images at most.`;
    }
    setErrors(next);
    const firstInvalid = Object.keys(next)[0];
    if (firstInvalid) {
      formRef.current?.querySelector(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setSaving(true);
    setSubmitError("");
    try {
      await onSubmit({
        title: values.title.trim(),
        content: values.content.trim(),
        category: values.category,
        priority: values.priority,
        accessLevel: values.accessLevel,
        images: files,
        ...(editing ? { clearImages } : {}),
      });
    } catch {
      setSubmitError("We couldn't save the announcement. Please try again.");
      setSaving(false);
    }
  };

  return {
    editing,
    values,
    handleChange,
    files,
    previews,
    existing,
    initialImageCount,
    clearImages,
    setClearImages,
    addFiles,
    removeFile,
    errors,
    submitError,
    saving,
    submit,
    formRef,
  };
}

const inputCls = (invalid) =>
  "w-full rounded-xl border bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 " +
  (invalid ? "border-rose-400" : "border-gray-300");

const describedBy = (id, error, hint) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

function Field({ id, label, error, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-[#1A1A2E]">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-rose-700">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1 text-xs text-gray-500">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

// Choose up to 10 JPG / PNG files. Existing images can now be removed individually.
function ImagePicker({ form, variant = "compact" }) {
  const {
    existing,
    previews,
    files,
    editing,
    initialImageCount,
    clearImages,
    setClearImages,
    addFiles,
    removeFile,
    removeExisting,
    errors,
  } = form;
  const inputRef = useRef(null);
  const banner = variant === "banner";

  const all = [
    ...existing.map((src, i) => ({ src, current: true, index: i })),
    ...previews.map((src, i) => ({ src, current: false, index: i, name: files[i]?.name ?? "image" })),
  ];
  const full = all.length >= MAX_IMAGES;
  const openPicker = () => inputRef.current?.click();

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
        <span
          id="ann-images-label"
          className={banner ? "sr-only" : "text-sm font-medium text-[#1A1A2E]"}
        >
          Images
        </span>
        <span className="ml-auto text-xs text-gray-500">
          {all.length} of {MAX_IMAGES} added. JPG or PNG, 5 MB max each.
        </span>
      </div>

      <input
        ref={inputRef}
        id="ann-images"
        name="images"
        type="file"
        accept="image/jpeg,image/png"
        multiple
        tabIndex={-1}
        aria-labelledby="ann-images-label"
        className="sr-only"
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = ""; // so the same file can be picked again
        }}
      />

      {banner && all.length === 0 ? (
        <button
          type="button"
          onClick={openPicker}
          className="flex h-40 w-full flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-gray-300 bg-gray-50 text-sm text-gray-600 transition-colors hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:h-52 lg:h-60"
        >
          <ImageIcon />
          Add images
        </button>
      ) : (
        <>
          {banner && (
            <img
              src={all[0].src}
              alt=""
              className="h-40 w-full rounded-3xl object-cover sm:h-52 lg:h-60"
            />
          )}

          {all.length > 0 && (
            <ul className={"flex flex-wrap gap-2 " + (banner ? "mt-3" : "")}>
              {all.map((item, i) => (
                <li
                  key={`${item.current ? "current" : "new"}-${item.index}`}
                  className="relative h-16 w-24 overflow-hidden rounded-xl bg-gray-200 ring-1 ring-gray-200"
                >
                  <img src={item.src} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => item.current ? removeExisting(item.index) : removeFile(item.index)}
                    aria-label={`Remove ${item.current ? "existing image" : item.name}`}
                    className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <XIcon />
                  </button>
                  {item.current && (
                    <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 text-[10px] text-white">
                      Current
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            onClick={openPicker}
            disabled={full}
            className="mt-3 inline-flex items-center gap-2 rounded-full border border-gray-300 px-4 py-1.5 text-sm font-medium text-[#1A1A2E] transition-colors hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ImageIcon />
            {all.length ? "Add more" : "Add images"}
          </button>
        </>
      )}

      {editing && initialImageCount > 0 && (
        <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-[#1A1A2E]">
          <input
            type="checkbox"
            name="clearImages"
            checked={clearImages}
            onChange={(e) => setClearImages(e.target.checked)}
            className="h-4 w-4 cursor-pointer accent-indigo-600"
          />
          Remove all current images
        </label>
      )}

      {errors.images && (
        <p role="alert" className="mt-2 text-xs text-rose-700">
          {errors.images}
        </p>
      )}
    </div>
  );
}

function FormActions({ saving, editing, onCancel, sticky = false }) {
  return (
    <div
      className={
        "flex items-center justify-end gap-3 " +
        (sticky
          ? "sticky bottom-0 -mx-5 border-t border-gray-200 bg-white px-5 py-4 sm:-mx-6 sm:px-6"
          : "")
      }
    >
      <button
        type="button"
        onClick={onCancel}
        disabled={saving}
        className="rounded-full border border-gray-300 px-5 py-2 text-sm font-medium text-[#1A1A2E] transition-colors hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
      >
        Cancel
      </button>
      <button
        type="submit"
        disabled={saving}
        className="rounded-full bg-indigo-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:opacity-60"
      >
        {saving ? "Saving…" : editing ? "Save changes" : "Publish"}
      </button>
    </div>
  );
}

// Version 1: the form inside a dialog.
function EditorPopup({ initial, onSubmit, onCancel }) {
  const form = useAnnouncementForm({ initial, onSubmit });
  const { values, handleChange, errors, formRef, submit, saving, submitError, editing } = form;
  const accessHint = ACCESS_LEVELS.find((o) => o.value === values.accessLevel)?.hint;

  return (
    <Modal
      title={editing ? "Edit announcement" : "New announcement"}
      onClose={saving ? () => {} : onCancel}
      closeOnBackdrop={false}
    >
      <form ref={formRef} onSubmit={submit} noValidate>
        <div className="space-y-5 pb-6">
          <Field id="ann-title" label="Title" error={errors.title}>
            <input
              id="ann-title"
              name="title"
              type="text"
              value={values.title}
              onChange={handleChange}
              data-autofocus
              aria-required="true"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={describedBy("ann-title", errors.title)}
              placeholder="What is the announcement about?"
              className={inputCls(errors.title)}
            />
          </Field>

          <Field
            id="ann-content"
            label="Content"
            error={errors.content}
            hint="Leave a blank line between paragraphs."
          >
            <textarea
              id="ann-content"
              name="content"
              rows={7}
              value={values.content}
              onChange={handleChange}
              aria-required="true"
              aria-invalid={Boolean(errors.content)}
              aria-describedby={describedBy("ann-content", errors.content, true)}
              placeholder="Write the announcement"
              className={inputCls(errors.content) + " leading-relaxed"}
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="ann-category" label="Category">
              <select
                id="ann-category"
                name="category"
                value={values.category}
                onChange={handleChange}
                className={inputCls(false)}
              >
                {CATEGORIES.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field id="ann-priority" label="Priority">
              <select
                id="ann-priority"
                name="priority"
                value={values.priority}
                onChange={handleChange}
                className={inputCls(false)}
              >
                {[...PRIORITIES].reverse().map((o) => (
                  <option key={o.value} value={o.value}>
                    {capitalize(o.value)}
                  </option>
                ))}
              </select>
            </Field>

            <Field id="ann-accessLevel" label="Who can see it" hint={accessHint}>
              <select
                id="ann-accessLevel"
                name="accessLevel"
                value={values.accessLevel}
                onChange={handleChange}
                aria-describedby="ann-accessLevel-hint"
                className={inputCls(false)}
              >
                {ACCESS_LEVELS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <ImagePicker form={form} />

          {submitError && (
            <p role="alert" className="rounded-xl bg-rose-50 px-4 py-2 text-sm text-rose-800">
              {submitError}
            </p>
          )}
        </div>

        <FormActions saving={saving} editing={editing} onCancel={onCancel} sticky />
      </form>
    </Modal>
  );
}

// Version 2: laid out like the announcement reading view (banner, centered title,
// meta line, body), but with inputs. Replaces the list while it's open.
function EditorPage({ initial, onSubmit, onCancel }) {
  const form = useAnnouncementForm({ initial, onSubmit });
  const { values, handleChange, errors, formRef, submit, saving, submitError, editing } = form;
  const accessHint = ACCESS_LEVELS.find((o) => o.value === values.accessLevel)?.hint;
  const pill =
    "rounded-full border border-gray-300 bg-white px-3 py-1 text-xs text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500";

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      noValidate
      className="announce-enter-next"
      onKeyDown={(e) => e.key === "Escape" && !saving && onCancel()}
    >
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          aria-label="Cancel and go back"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-800 transition-colors hover:bg-gray-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
        >
          <TriangleLeftIcon />
        </button>
        <p className="text-xs text-gray-500">
          {editing ? "Editing announcement" : "New announcement"}
        </p>
      </div>

      {/* Banner */}
      <div className="mt-5">
        <ImagePicker form={form} variant="banner" />
      </div>

      {/* Title + meta */}
      <div className="mt-6 text-center">
        <label htmlFor="ann-title" className="sr-only">
          Title
        </label>
        <input
          id="ann-title"
          name="title"
          type="text"
          value={values.title}
          onChange={handleChange}
          data-autofocus
          aria-required="true"
          aria-invalid={Boolean(errors.title)}
          aria-describedby={describedBy("ann-title", errors.title)}
          placeholder="Announcement title"
          className={
            "mx-auto block w-full max-w-2xl border-0 border-b-2 bg-transparent px-2 py-1 text-center text-2xl font-bold text-[#1A1A2E] placeholder:text-gray-400 focus:outline-none " +
            (errors.title ? "border-rose-400" : "border-gray-200 focus:border-indigo-500")
          }
        />
        {errors.title && (
          <p id="ann-title-error" role="alert" className="mt-1 text-xs text-rose-700">
            {errors.title}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <label htmlFor="ann-category" className="sr-only">
            Category
          </label>
          <select
            id="ann-category"
            name="category"
            value={values.category}
            onChange={handleChange}
            className={pill}
          >
            {CATEGORIES.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          <span className="h-4 w-px bg-gray-400" aria-hidden="true" />

          <label htmlFor="ann-priority" className="sr-only">
            Priority
          </label>
          <select
            id="ann-priority"
            name="priority"
            value={values.priority}
            onChange={handleChange}
            className={pill}
          >
            {[...PRIORITIES].reverse().map((o) => (
              <option key={o.value} value={o.value}>
                {capitalize(o.value)} priority
              </option>
            ))}
          </select>

          <span className="h-4 w-px bg-gray-400" aria-hidden="true" />

          <label htmlFor="ann-accessLevel" className="sr-only">
            Who can see it
          </label>
          <select
            id="ann-accessLevel"
            name="accessLevel"
            value={values.accessLevel}
            onChange={handleChange}
            aria-describedby="ann-accessLevel-hint"
            className={pill}
          >
            {ACCESS_LEVELS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <p id="ann-accessLevel-hint" className="mt-2 text-xs text-gray-500">
          {accessHint}
        </p>
      </div>

      {/* Body */}
      <div className="mx-auto mt-8 max-w-3xl">
        <label htmlFor="ann-content" className="sr-only">
          Content
        </label>
        <textarea
          id="ann-content"
          name="content"
          rows={12}
          value={values.content}
          onChange={handleChange}
          aria-required="true"
          aria-invalid={Boolean(errors.content)}
          aria-describedby={errors.content ? "ann-content-error" : undefined}
          placeholder="Write the announcement. Leave a blank line between paragraphs."
          className={inputCls(errors.content) + " rounded-2xl p-4 leading-relaxed text-gray-700"}
        />
        {errors.content && (
          <p id="ann-content-error" role="alert" className="mt-1 text-xs text-rose-700">
            {errors.content}
          </p>
        )}
      </div>

      {submitError && (
        <p
          role="alert"
          className="mx-auto mt-4 max-w-3xl rounded-xl bg-rose-50 px-4 py-2 text-sm text-rose-800"
        >
          {submitError}
        </p>
      )}

      <div className="mx-auto mt-8 max-w-3xl">
        <FormActions saving={saving} editing={editing} onCancel={onCancel} />
      </div>
    </form>
  );
}

// Asks before deleting, since the API removes the version history and image files too.
function ConfirmDelete({ announcement, onCancel, onConfirm }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    setBusy(true);
    setError("");
    try {
      await onConfirm();
    } catch {
      setError("We couldn't delete the announcement. Please try again.");
      setBusy(false);
    }
  };

  return (
    <Modal
      title="Delete this announcement?"
      onClose={busy ? () => {} : onCancel}
      size="max-w-md"
    >
      <div className="pb-5">
        <p className="text-sm leading-relaxed text-gray-700">
          <span className="font-medium text-[#1A1A2E]">{announcement.title}</span> will be
          deleted for good, along with its version history and image files. This can't be undone.
        </p>

        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-4 py-2 text-sm text-rose-800">
            {error}
          </p>
        )}

        <div className="mt-5 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            data-autofocus
            className="rounded-full border border-gray-300 px-5 py-2 text-sm font-medium text-[#1A1A2E] transition-colors hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={busy}
            className="rounded-full bg-rose-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 disabled:opacity-60"
          >
            {busy ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

const ACCESS_STYLE = {
  internal: "bg-amber-100 text-amber-800",
  community: "bg-indigo-50 text-indigo-700",
  public: "bg-emerald-50 text-emerald-700",
};

// Who can see an announcement (admins see all three kinds).
function AccessBadge({ level }) {
  const info = ACCESS_LEVELS.find((o) => o.value === level);
  if (!info) return null;
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs ${ACCESS_STYLE[level] ?? "bg-gray-100 text-gray-700"}`}
      title={info.hint}
    >
      {info.label}
      <span className="sr-only"> access</span>
    </span>
  );
}

function RowActions({ title, onEdit, onDelete }) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit ${title}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-gray-300 px-3 py-1.5 text-xs font-medium text-[#1A1A2E] transition-colors hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <PencilIcon />
        Edit
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Delete ${title}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
      >
        <TrashIcon />
        Delete
      </button>
    </div>
  );
}

export default function AdminAnnouncement() {
  usePageTitle("Admin");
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

  // Local copy of the announcements (stand-in for the API until it's connected)
  const [items, setItems] = useState(ANNOUNCEMENTS);
  // null, { mode: "create" } or { mode: "edit", id }
  const [editor, setEditor] = useState(null);
  // The announcement waiting for delete confirmation
  const [deleting, setDeleting] = useState(null);
  // "Saved" / "Deleted" message
  const [notice, setNotice] = useState("");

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
    return items.filter(
      (a) =>
        priorities.includes(a.priority) &&
        (!q ||
          a.title.toLowerCase().includes(q) ||
          a.content.toLowerCase().includes(q))
    ).sort((a, b) => {
      const byDate = new Date(a.date) - new Date(b.date);
      return newestFirst ? -byDate : byDate;
    });
  }, [items, query, priorities, newestFirst]);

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

  const selected = items.find((a) => a.id === selectedId) ?? null;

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

  // Clear the "saved" message after a few seconds.
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const editorItem =
    editor?.mode === "edit" ? items.find((a) => a.id === editor.id) : undefined;

  const startCreate = () => {
    setEditor({ mode: "create" });
    if (FORM_STYLE === "page") scrollToPanel();
  };
  const startEdit = (id) => {
    setEditor({ mode: "edit", id });
    if (FORM_STYLE === "page") scrollToPanel();
  };
  const closeEditor = () => setEditor(null);

  // ----- Create / update / delete -----
  // These change local state for now. To use the API, call it where marked and use
  // what it returns. The form already hands over exactly what the API expects:
  // { title, content, category, priority, accessLevel, images: File[], clearImages }.
  // Throw an error to show "couldn't save" in the form.
  const createItem = async (values) => {
    // const created = await createAnnouncement(values);
    const { images, ...fields } = values;
    const created = {
      id: Date.now(),
      ...fields,
      date: new Date().toLocaleDateString("en-CA"), // yyyy-mm-dd
      views: 0,
      images: images.map((f) => URL.createObjectURL(f)), // stand-in for uploaded image URLs
    };
    setItems((prev) => [created, ...prev]);
    setEditor(null);
    setSelectedId(null);
    setPage(1);
    setDirection(0);
    setNotice("Announcement published.");
  };

  const updateItem = async (id, changes) => {
    // const updated = await updateAnnouncement(id, changes);
    const { images: newFiles = [], clearImages, ...fields } = changes;
    setItems((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              ...fields,
              images: [
                ...(clearImages ? [] : a.images),
                ...newFiles.map((f) => URL.createObjectURL(f)),
              ],
            }
          : a
      )
    );
    setEditor(null);
    setNotice("Changes saved.");
  };

  const deleteItem = async (id) => {
    // await deleteAnnouncement(id);
    setItems((prev) => prev.filter((a) => a.id !== id));
    if (selectedId === id) setSelectedId(null);
    setDeleting(null);
    setNotice("Announcement deleted.");
  };

  const submitEditor = (values) =>
    editor.mode === "edit" ? updateItem(editor.id, values) : createItem(values);

  const toolbarBtn =
    "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-gray-800 transition-colors hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500";

  return (
    <DashboardShell sidebar={<Sidebar items={ADMIN_NAV} />}>
      <DashboardHeader name={user.firstName} defaultName="Admin" />

      {/* 3/4 announcements, 1/4 search + filters (stacks on small screens) */}
      <section className="grid w-full max-w-none grid-cols-1 items-start gap-4 sm:px-6 pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-20 lg:grid-cols-4">
        {/* Announcements (3/4) */}
        <div
          ref={panelRef}
          className="scroll-mt-4 overflow-hidden rounded-3xl bg-white p-5 shadow-sm sm:p-8 lg:col-span-3"
        >
          {notice && (
            <p
              role="status"
              className="mb-4 rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-800"
            >
              {notice}
            </p>
          )}

          {editor && FORM_STYLE === "page" ? (
            /* ---------- Create / edit (reading-view version) ---------- */
            <EditorPage
              key={editor.id ?? "new"}
              initial={editorItem}
              onSubmit={submitEditor}
              onCancel={closeEditor}
            />
          ) : selected ? (
            /* ---------- Detail view ---------- */
            <article
              key={selected.id}
              className="announce-enter-next"
              onKeyDown={(e) => e.key === "Escape" && closeDetail()}
            >
              <div className="flex items-center justify-between gap-3">
                <button
                  ref={backRef}
                  type="button"
                  onClick={closeDetail}
                  aria-label="Back to announcements"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-800 transition-colors hover:bg-gray-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  <TriangleLeftIcon />
                </button>

                <RowActions
                  title={selected.title}
                  onEdit={() => startEdit(selected.id)}
                  onDelete={() => setDeleting(selected)}
                />
              </div>

              {/* Banner: all images */}
              <Gallery images={selected.images} title={selected.title} />

              {/* Title + meta */}
              <header className="mt-6 text-center">
                <h2 className="text-2xl font-bold text-[#1A1A2E]">
                  {selected.title}
                </h2>
                <div className="mt-1 flex flex-wrap items-center justify-center gap-2 text-xs text-gray-500">
                  <span>{capitalize(selected.category)}</span>
                  <span className="h-4 w-px bg-gray-400" aria-hidden="true" />
                  <time dateTime={selected.date}>{formatDate(selected.date)}</time>
                  <span className="h-4 w-px bg-gray-400" aria-hidden="true" />
                  <span className="flex items-center gap-1.5">
                    <span
                      className={`h-2 w-2 rounded-full ${PRIORITY_DOT[selected.priority]}`}
                      aria-hidden="true"
                    />
                    {capitalize(selected.priority)}
                  </span>
                  <AccessBadge level={selected.accessLevel} />
                </div>
              </header>

              {/* Body */}
              <div className="mx-auto mt-8 max-w-3xl space-y-5 leading-relaxed text-gray-700">
                {selected.content.split(/\n{2,}/).map((para, i) => (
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
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-[#1A1A2E]">
                  Recent Announcements
                </h2>
                <button
                  type="button"
                  onClick={startCreate}
                  className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                >
                  <PlusIcon />
                  <span className="hidden sm:inline">New announcement</span>
                  <span className="sm:hidden">New</span>
                </button>
              </div>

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
                    {items.length === 0
                      ? "There are no announcements yet. Create the first one."
                      : "No announcements match your search or filter."}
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
                          <span>{capitalize(a.category)}</span>
                          <span className="h-4 w-px bg-gray-400" aria-hidden="true" />
                          <time dateTime={a.date}>{formatDate(a.date)}</time>
                          <span className="h-4 w-px bg-gray-400" aria-hidden="true" />
                          <span className="flex items-center gap-1.5">
                            <span
                              className={`h-2 w-2 rounded-full ${PRIORITY_DOT[a.priority]}`}
                              aria-hidden="true"
                            />
                            {capitalize(a.priority)}
                          </span>
                          <AccessBadge level={a.accessLevel} />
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
                          {a.content.split(/\n{2,}/)[0]}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                          <Reactions state={r} readOnly />
                          <RowActions
                            title={a.title}
                            onEdit={() => startEdit(a.id)}
                            onDelete={() => setDeleting(a)}
                          />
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
          @keyframes announcePop {
            from { opacity: 0; transform: translateY(12px) scale(0.98); }
            to   { opacity: 1; transform: none; }
          }
          .announce-pop { animation: announcePop 200ms ease-out both; }
          @media (prefers-reduced-motion: reduce) {
            .announce-enter-next, .announce-enter-prev, .announce-fade, .announce-pop { animation: none; }
          }
        `}</style>
      </section>

      {/* Create / edit (dialog version) */}
      {editor && FORM_STYLE === "popup" && (
        <EditorPopup
          key={editor.id ?? "new"}
          initial={editorItem}
          onSubmit={submitEditor}
          onCancel={closeEditor}
        />
      )}

      {/* Delete confirmation */}
      {deleting && (
        <ConfirmDelete
          announcement={deleting}
          onCancel={() => setDeleting(null)}
          onConfirm={() => deleteItem(deleting.id)}
        />
      )}
    </DashboardShell>
  );
}