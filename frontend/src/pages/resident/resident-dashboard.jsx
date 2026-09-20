{/*vibe coded dashboard, please fix*/}

import { useState } from "react";
import { Home, Bell, CheckCircle2 } from "lucide-react";
import Sidebar from "../../components/resident/sidebar";
import { usePageTitle } from "../../hooks/pageTitle";


const ANNOUNCEMENTS = [
  {
    id: 1,
    category: "Community",
    date: "May 05, 2026",
    title: "Water interruption schedule for Phase 15",
    body: "Lorem ipsum dolor sit amet, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation.",
  },
  {
    id: 2,
    category: "Maintenance",
    date: "May 03, 2026",
    title: "Elevator maintenance in Building C",
    body: "Lorem ipsum dolor sit amet, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation.",
  },
  {
    id: 3,
    category: "Events",
    date: "Apr 28, 2026",
    title: "Homeowners' general assembly",
    body: "Lorem ipsum dolor sit amet, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation.",
  },
];

const ACTIVITY = [
  { id: 1, label: "Renter documents received", time: "Today, 9:14 AM" },
  { id: 2, label: "Complaint submitted", time: "Today, 9:14 AM" },
  { id: 3, label: "Complaint solved", time: "Today, 9:14 AM" },
  { id: 4, label: "Renter documents received", time: "Today, 9:14 AM" },
  { id: 5, label: "Complaint submitted", time: "Today, 9:14 AM" },
  { id: 6, label: "Complaint solved", time: "Today, 9:14 AM" },
];

const UNITS = [
  { id: 1, name: "Blk 3 Lot 5 - Phase 15", status: "Owner-occupied" },
  { id: 2, name: "Blk 3 Lot 5 - Phase 17", status: "For rent" },
  { id: 3, name: "Blk 3 Lot 5 - Phase 19", status: "Owner-occupied" },
];

const CONCERNS = [
  { id: "1-001", name: "Leaking pipe", date: "May 01, 2026", priority: "High", status: "Done" },
  { id: "1-002", name: "Noisy neighbor", date: "Apr 27, 2026", priority: "Low", status: "In Progress" },
  { id: "1-003", name: "Broken gate", date: "Apr 20, 2026", priority: "Mid", status: "Cancelled" },
  { id: "1-004", name: "Streetlight out", date: "Apr 15, 2026", priority: "High", status: "Done" },
];

const STATUS_STYLES = {
  Done: "bg-emerald-100 text-emerald-700",
  "In Progress": "bg-amber-100 text-amber-700",
  Cancelled: "bg-neutral-200 text-neutral-500",
};

const PRIORITY_STYLES = {
  High: "bg-rose-100 text-rose-700",
  Mid: "bg-amber-100 text-amber-700",
  Low: "bg-sky-100 text-sky-700",
};

/* ---------------------- Header ---------------------- */

function Header({ residentName = "Resident" }) {
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "2-digit",
    year: "numeric",
  });

  return (
    <header className="flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="h-14 w-14 rounded-full bg-neutral-200" />
        <div>
          <h1 className="text-2xl font-semibold text-neutral-800">
            Hi, {residentName}!
          </h1>
          <p className="text-sm text-neutral-400">{today}</p>
        </div>
      </div>
      <button
        aria-label="Notifications"
        className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
      >
        <Bell size={20} strokeWidth={1.75} />
        <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-rose-500" />
      </button>
    </header>
  );
}

/* ---------------------- Cards ---------------------- */

function AnnouncementsCard() {
  return (
    <div className="rounded-3xl bg-neutral-100 p-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-neutral-800">
          Recent Announcements
        </h2>
        <button className="rounded-full bg-white px-4 py-1.5 text-xs font-medium text-neutral-600 shadow-sm hover:bg-neutral-50">
          Read More
        </button>
      </div>
      <div className="flex flex-col gap-3">
        {ANNOUNCEMENTS.map((a) => (
          <div key={a.id} className="flex gap-4 rounded-2xl bg-white/60 p-3">
            <div className="h-16 w-20 shrink-0 rounded-xl bg-neutral-300" />
            <div className="min-w-0">
              <p className="text-xs text-neutral-400">
                {a.category} | {a.date}
              </p>
              <p className="truncate text-sm font-medium text-neutral-800 underline decoration-neutral-300 underline-offset-2">
                {a.title}
              </p>
              <p className="mt-0.5 line-clamp-2 text-xs text-neutral-400">
                {a.body}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ActivityCard() {
  return (
    <div className="rounded-3xl bg-neutral-100 p-6">
      <h2 className="mb-4 text-lg font-semibold text-neutral-800">
        Recent Activity
      </h2>
      <ul className="flex flex-col">
        {ACTIVITY.map((item, i) => (
          <li key={item.id}>
            <div className="flex items-start gap-3 py-3">
              <CheckCircle2
                size={16}
                strokeWidth={2}
                className="mt-0.5 shrink-0 text-neutral-700"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-neutral-800 underline decoration-neutral-300 underline-offset-2">
                  {item.label}
                </p>
                <p className="text-xs text-neutral-400">{item.time}</p>
              </div>
            </div>
            {i < ACTIVITY.length - 1 && (
              <div className="h-px bg-neutral-200" />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function MyUnitsCard() {
  return (
    <div className="rounded-3xl bg-neutral-100 p-6">
      <h2 className="mb-4 text-lg font-semibold text-neutral-800">
        My Units
      </h2>
      <div className="flex flex-col gap-4">
        {UNITS.map((u) => (
          <div key={u.id} className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/70 text-neutral-600">
              <Home size={16} strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-sm font-medium text-neutral-800">{u.name}</p>
              <p className="text-xs text-neutral-400">{u.status}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ConcernsCard() {
  return (
    <div className="rounded-3xl bg-neutral-100 p-6">
      <h2 className="mb-4 text-lg font-semibold text-neutral-800">
        Concerns
      </h2>
      <div className="overflow-hidden rounded-2xl">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="bg-neutral-700 text-xs uppercase tracking-wide text-neutral-200">
              <th className="px-4 py-3 font-medium">Report #</th>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Date Submitted</th>
              <th className="px-4 py-3 font-medium">Priority</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {CONCERNS.map((c, i) => (
              <tr
                key={c.id}
                className={i % 2 === 0 ? "bg-white" : "bg-white/60"}
              >
                <td className="px-4 py-3 text-neutral-500">{c.id}</td>
                <td className="px-4 py-3 text-neutral-800">{c.name}</td>
                <td className="px-4 py-3 text-neutral-500">{c.date}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${PRIORITY_STYLES[c.priority]}`}
                  >
                    {c.priority}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[c.status]}`}
                  >
                    {c.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------------- Page ---------------------- */

export default function ResidentDashboard() {
  usePageTitle("Resident");
  const [active, setActive] = useState("dashboard");

  return (
    <div className="min-h-[800px] w-full bg-white p-4">
      <div className="flex gap-4">
        <Sidebar active={active} onChange={setActive} />

        <main className="flex flex-1 flex-col gap-6">
          <Header residentName="Resident" />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <AnnouncementsCard />
            </div>
            <div>
              <ActivityCard />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div>
              <MyUnitsCard />
            </div>
            <div className="lg:col-span-2">
              <ConcernsCard />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}