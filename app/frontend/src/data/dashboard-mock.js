export const ANNOUNCEMENTS = [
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

export const ACTIVITY = [
  { id: 1, label: "Renter documents received", time: "Today, 9:14 AM" },
  { id: 2, label: "Complaint submitted", time: "Today, 9:14 AM" },
  { id: 3, label: "Complaint solved", time: "Today, 9:14 AM" },
  { id: 4, label: "Renter documents received", time: "Today, 9:14 AM" },
  { id: 5, label: "Complaint submitted", time: "Today, 9:14 AM" },
  { id: 6, label: "Complaint solved", time: "Today, 9:14 AM" },
];

export const UNITS = [
  { id: 1, name: "Blk 3 Lot 5 - Phase 15", status: "Owner-occupied" },
  { id: 2, name: "Blk 3 Lot 5 - Phase 17", status: "For rent" },
  { id: 3, name: "Blk 3 Lot 5 - Phase 19", status: "Owner-occupied" },
];

export const CONCERNS = [
  {
    id: "1-001",
    name: "Leaking pipe",
    date: "May 01, 2026",
    priority: "High",
    status: "Done",
  },
  {
    id: "1-002",
    name: "Noisy neighbor",
    date: "Apr 27, 2026",
    priority: "Low",
    status: "In Progress",
  },
  {
    id: "1-003",
    name: "Broken gate",
    date: "Apr 20, 2026",
    priority: "Mid",
    status: "Cancelled",
  },
  {
    id: "1-004",
    name: "Streetlight out",
    date: "Apr 15, 2026",
    priority: "High",
    status: "Done",
  },
];

export const STATUS_STYLES = {
  Done: "bg-[#E7F3EE] text-[#287A5A]",
  "In Progress": "bg-[#FFF5D6] text-[#8A6A00]",
  Cancelled: "bg-[#EEF0F7] text-gray-500",
};

export const PRIORITY_STYLES = {
  High: "bg-[#FBE8E8] text-[#A33A3A]",
  Mid: "bg-[#FFF5D6] text-[#8A6A00]",
  Low: "bg-[#E8EEF9] text-[#365A9B]",
};
