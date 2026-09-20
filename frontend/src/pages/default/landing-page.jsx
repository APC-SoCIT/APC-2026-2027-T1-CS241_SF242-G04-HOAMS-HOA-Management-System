import { useState, useRef, useEffect } from "react";
import { Menu, X as CloseIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import SiteHeader from "../../components/default/site-header";
import { usePageTitle } from "../../hooks/pageTitle";

const NAV_LINKS = [
  { href: "#about", label: "About Us" },
  {
    href: "#announcements",
    label: "Announcement",
    children: [
      { href: "#announcements", label: "All Announcements" },
      { href: "#facilities-events", label: "Facilities & Events" },
    ],
  },
  { href: "#contact", label: "Contact Us" },
];

const visibleNavLinks = NAV_LINKS.filter((item) => item.enabled !== false);

const ABOUT_CARDS = [
  { id: "story", label: "Our Story" },
  { id: "mission", label: "Our Mission" },
  { id: "vision", label: "Our Vision" },
];

const FACILITIES = [
  { id: 1, name: "Clubhouse", tag: "Facility", blurb: "Function hall available for resident events and gatherings." },
  { id: 2, name: "Swimming Pool", tag: "Facility", blurb: "Open daily for residents and their registered guests." },
  { id: 3, name: "Basketball Court", tag: "Facility", blurb: "Covered court open for scheduled games and practice." },
  { id: 4, name: "Community Garden", tag: "Facility", blurb: "Shared green space maintained by resident volunteers." },
  { id: 5, name: "Sports Fest", tag: "Event", blurb: "Annual inter-phase sports competition every summer." },
  { id: 6, name: "Community Day", tag: "Event", blurb: "A day of activities, food, and games for all residents." },
];

const SIDE_ANNOUNCEMENTS = [
  { id: 1, category: "Category", title: "Title na napakahaba", date: "Date", author: "Author" },
  { id: 2, category: "Category", title: "Title na napakahaba", date: "Date", author: "Author" },
  { id: 3, category: "Category", title: "Title na napakahaba", date: "Date", author: "Author" },
];

const FOOTER_SERVICES = [
  { heading: "Service", items: ["Service Tab", "Service Tab", "Service Tab"] },
  { heading: "Service", items: ["Service Tab", "Service Tab", "Service Tab"] },
  { heading: "Service", items: ["Service Tab", "Service Tab", "Service Tab"] },
];

function XIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" width={14} height={14} {...props}>
      <path d="M18.9 2H22l-7.6 8.7L23.3 22H16.7l-5.2-6.8L5.6 22H2.5l8.1-9.3L1.7 2h6.8l4.7 6.2L18.9 2Zm-1.2 18h1.7L7.4 4h-1.8l12.1 16Z" />
    </svg>
  );
}
function InstagramIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} width={14} height={14} {...props}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
function YoutubeIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} width={14} height={14} {...props}>
      <rect x="2" y="5" width="20" height="14" rx="4" />
      <path d="M10 9.5v5l4.5-2.5-4.5-2.5Z" fill="currentColor" stroke="none" />
    </svg>
  );
}
function LinkedinIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} width={14} height={14} {...props}>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <circle cx="8" cy="8" r="1" fill="currentColor" stroke="none" />
      <path d="M8 11v6M12 17v-4a2 2 0 0 1 4 0v4M12 13v4" />
    </svg>
  );
}

const SOCIAL_ICONS = [XIcon, InstagramIcon, YoutubeIcon, LinkedinIcon];

const LOREM =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation [..]";

/* ---------------- Sections ---------------- */

function Navbar() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const mobilePanel = (
    <div
      className={`overflow-hidden border-neutral-200 transition-all duration-300 ease-in-out md:hidden ${
        open ? "max-h-96 border-t opacity-100" : "max-h-0 border-t-0 opacity-0"
      }`}
    >
      <div className="px-6 py-4">
        <nav className="flex flex-col gap-1">
          {visibleNavLinks.map((link) => (
            <MobileNavLink key={link.label} link={link} onNavigate={() => setOpen(false)} />
          ))}
          <button
            className="mt-3 rounded-md bg-neutral-200 px-5 py-2 text-sm text-neutral-800 hover:bg-neutral-300"
            onClick={() => {
              setOpen(false);
              navigate("/login");
            }}
          >
            Login
          </button>
        </nav>
      </div>
    </div>
  );

  return (
    <SiteHeader below={mobilePanel}>
      {/* Desktop nav */}
      <nav className="hidden items-center gap-10 md:flex">
        {visibleNavLinks.map((link) => (
          <DesktopNavLink key={link.label} link={link} />
        ))}
        <button
          className="rounded-md bg-neutral-200 px-5 py-2 text-sm text-neutral-800 transition-all duration-200 hover:scale-105 hover:bg-neutral-300"
          onClick={() => navigate("/login")}
        >
          Login
        </button>
      </nav>

      <button
        className="flex h-10 w-10 items-center justify-center rounded-md text-neutral-900 transition-colors duration-200 hover:bg-neutral-100 md:hidden"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
      >
        <span
          className={`transition-transform duration-300 ${open ? "rotate-90" : "rotate-0"}`}
        >
          {open ? <CloseIcon size={22} /> : <Menu size={22} />}
        </span>
      </button>
    </SiteHeader>
  );
}

function DesktopNavLink({ link }) {
  const { href, label, children, external } = link;

  const linkClass =
    "group relative text-sm text-neutral-800 transition-colors duration-200 hover:text-neutral-500";
  const underline = (
    <span className="absolute -bottom-1 left-0 h-px w-0 bg-neutral-800 transition-all duration-300 group-hover:w-full" />
  );

  if (!children) {
    return external ? (
      <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
        {label}
        {underline}
      </a>
    ) : (
      <a href={href} className={linkClass}>
        {label}
        {underline}
      </a>
    );
  }

  return (
    <div className="group relative">
      <a href={href} className={linkClass} aria-haspopup="true">
        {label}
        {underline}
      </a>
      <div className="invisible absolute left-1/2 top-full mt-3 min-w-[12rem] -translate-x-1/2 rounded-xl border border-neutral-200 bg-white opacity-0 shadow-lg transition-all duration-200 group-hover:visible group-hover:opacity-100">
        {children.map((child) => (
          <a
            key={child.href}
            href={child.href}
            className="block rounded-xl px-4 py-3 text-sm text-neutral-700 hover:bg-neutral-100"
          >
            {child.label}
          </a>
        ))}
      </div>
    </div>
  );
}

function MobileNavLink({ link, onNavigate }) {
  const { href, label, children, external } = link;

  const baseClass = "block rounded-md px-2 py-2 text-sm text-neutral-800 hover:bg-neutral-100";

  return (
    <div>
      {external ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={baseClass} onClick={onNavigate}>
          {label}
        </a>
      ) : (
        <a href={href} className={baseClass} onClick={onNavigate}>
          {label}
        </a>
      )}
      {children?.map((child) => (
        <a
          key={child.href}
          href={child.href}
          className="block rounded-md px-2 py-2 pl-6 text-sm text-neutral-500 hover:bg-neutral-100"
          onClick={onNavigate}
        >
          {child.label}
        </a>
      ))}
    </div>
  );
}

function Hero() {
  return (
    <section className="bg-neutral-200 px-6 py-20">
      <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
        <h1 className="animate-fade-in-up text-4xl font-bold tracking-wide text-neutral-900 [animation-delay:0ms]">
          HOAMS
        </h1>
        <p className="animate-fade-in-up mt-4 text-sm leading-relaxed text-neutral-600 [animation-delay:100ms]">
          {LOREM}
        </p>
        <div className="animate-fade-in-up mt-8 flex gap-4 [animation-delay:200ms]">
          <button className="rounded-md bg-neutral-400 px-8 py-2.5 text-sm text-neutral-900 transition-all duration-200 hover:scale-105 hover:bg-neutral-500 active:scale-95">
            Login
          </button>
          <button className="rounded-md bg-neutral-400 px-8 py-2.5 text-sm text-neutral-900 transition-all duration-200 hover:scale-105 hover:bg-neutral-500 active:scale-95">
            Register
          </button>
        </div>
      </div>
    </section>
  );
}

function AboutUs() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-16">
      <h2 className="mb-8 text-3xl font-bold text-neutral-900">About Us</h2>
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
        {ABOUT_CARDS.map((card) => (
          <div key={card.id} className="group flex flex-col gap-4">
            <div className="aspect-square w-full overflow-hidden rounded-2xl bg-neutral-200 transition-shadow duration-300 group-hover:shadow-lg">
              <div className="h-full w-full bg-neutral-200 transition-transform duration-300 group-hover:scale-105" />
            </div>
            <a
              href="#"
              className="text-sm text-neutral-800 underline underline-offset-2 transition-colors duration-200 group-hover:text-neutral-500"
            >
              {card.label}
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}

function FacilitiesCarousel() {
  const trackRef = useRef(null);
  const [index, setIndex] = useState(0);

  const getVisibleCount = () => {
    if (typeof window === "undefined") return 3;
    if (window.innerWidth < 640) return 1;
    if (window.innerWidth < 1024) return 2;
    return 3;
  };

  const [visible, setVisible] = useState(getVisibleCount());
  const maxIndex = Math.max(0, FACILITIES.length - visible);

  useEffect(() => {
    const onResize = () => {
      const next = getVisibleCount();
      setVisible(next);
      setIndex((i) => Math.min(i, Math.max(0, FACILITIES.length - next)));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const goTo = (i) => {
    const clamped = Math.min(Math.max(i, 0), maxIndex);
    setIndex(clamped);
  };

  return (
    <section className="mx-auto max-w-6xl px-6 py-16">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-neutral-900 sm:text-3xl">
          Facilities &amp; Events
        </h2>
        <div className="flex shrink-0 gap-2">
          <button
            aria-label="Previous"
            onClick={() => goTo(index - 1)}
            disabled={index === 0}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 transition-all duration-200 hover:bg-neutral-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-neutral-700"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            aria-label="Next"
            onClick={() => goTo(index + 1)}
            disabled={index === maxIndex}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-300 text-neutral-700 transition-all duration-200 hover:bg-neutral-900 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-neutral-700"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div className="overflow-hidden">
        <div
          ref={trackRef}
          className="flex gap-6 transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${index * (100 / visible)}%)` }}
        >
          {FACILITIES.map((item) => (
            <div
              key={item.id}
              className="group w-full shrink-0 sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]"
            >
              <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl bg-neutral-200 transition-shadow duration-300 group-hover:shadow-lg">
                <div className="h-full w-full bg-neutral-200 transition-transform duration-300 group-hover:scale-105" />
              </div>
              <p className="mt-3 text-xs text-neutral-500">{item.tag}</p>
              <p className="mt-1 text-sm font-medium text-neutral-900">
                {item.name}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                {item.blurb}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Dot indicators */}
      <div className="mt-6 flex justify-center gap-2">
        {Array.from({ length: maxIndex + 1 }).map((_, i) => (
          <button
            key={i}
            aria-label={`Go to slide ${i + 1}`}
            onClick={() => goTo(i)}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              i === index ? "w-6 bg-neutral-900" : "w-1.5 bg-neutral-300"
            }`}
          />
        ))}
      </div>
    </section>
  );
}

function RecentAnnouncements() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-3xl font-bold text-neutral-900">
          Recent Announcements
        </h2>
        <button className="rounded-full border border-neutral-300 px-5 py-2 text-sm text-neutral-700 transition-all duration-200 hover:bg-neutral-900 hover:text-white">
          Read More....
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Featured announcement */}
        <div className="group lg:col-span-2">
          <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl bg-neutral-200 transition-shadow duration-300 group-hover:shadow-lg">
            <div className="h-full w-full bg-neutral-200 transition-transform duration-300 group-hover:scale-105" />
          </div>
          <p className="mt-4 text-xs text-neutral-500">Category</p>
          <p className="mt-1 text-base text-neutral-900 underline underline-offset-2 transition-colors duration-200 group-hover:text-neutral-500">
            Title na napakahaba
          </p>
          <p className="mt-1 text-xs text-neutral-400">Date | Author</p>
          <p className="mt-2 text-sm leading-relaxed text-neutral-500">
            {LOREM}
          </p>
        </div>

        {/* Side list */}
        <div className="flex flex-col gap-6">
          {SIDE_ANNOUNCEMENTS.map((item) => (
            <div
              key={item.id}
              className="group flex gap-4 rounded-xl p-2 transition-all duration-200 hover:-translate-y-0.5 hover:bg-neutral-50"
            >
              <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-neutral-200">
                <div className="h-full w-full bg-neutral-200 transition-transform duration-300 group-hover:scale-105" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-neutral-500">{item.category}</p>
                <p className="mt-1 text-sm text-neutral-900 underline underline-offset-2 transition-colors duration-200 group-hover:text-neutral-500">
                  {item.title}
                </p>
                <p className="mt-1 text-xs text-neutral-400">
                  {item.date} | {item.author}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="mt-24 bg-neutral-200 px-6 pt-12 pb-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 sm:flex-row sm:justify-between">
        <div className="max-w-xs">
          <h3 className="text-2xl font-bold text-neutral-900">HOAMS</h3>
          <p className="mt-2 text-sm leading-relaxed text-neutral-600">
            {LOREM}
          </p>
        </div>

        <div className="flex gap-16">
          {FOOTER_SERVICES.map((col, i) => (
            <div key={i}>
              <h4 className="mb-3 text-lg text-neutral-900">{col.heading}</h4>
              <ul className="flex flex-col gap-2">
                {col.items.map((item, j) => (
                  <li key={j} className="text-sm text-neutral-600">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-6xl items-center justify-between border-t border-neutral-400 pt-4">
        <div />
        <div className="flex gap-4">
          {SOCIAL_ICONS.map((Icon, i) => (
            <a
              key={i}
              href="#"
              className="flex h-7 w-7 items-center justify-center rounded bg-neutral-900 text-neutral-100 transition-all duration-200 hover:scale-110 hover:bg-neutral-700"
            >
              <Icon size={14} strokeWidth={1.75} />
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}

/* ---------------- Page ---------------- */

export default function LandingPage() {
  usePageTitle("Home")
  return (
    <div className="min-h-screen w-full bg-white">
      <style>{`
        @keyframes fade-in-up {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-up {
          opacity: 0;
          animation: fade-in-up 0.6s ease-out forwards;
        }
      `}</style>
      <Navbar />
      <Hero />
      <AboutUs />
      <FacilitiesCarousel />
      <RecentAnnouncements />
      <Footer />
    </div>
  );
}