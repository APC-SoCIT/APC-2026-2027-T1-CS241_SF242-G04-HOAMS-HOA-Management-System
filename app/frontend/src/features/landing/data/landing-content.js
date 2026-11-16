export const NAV_LINKS = [
  { href: "#about", label: "About Us" },
  {
    href: "#announcements",
    label: "Announcements",
    children: [
      { href: "#announcements", label: "All Announcements" },
      { href: "#facilities-events", label: "Facilities & Events" },
    ],
  },
  { href: "#contact", label: "Contact Us" },
];

export const ABOUT_CARDS = [
  {
    title: "Our Story",
    text: "Learn more about the community and the people who make Magallanes Village a place to call home.",
  },
  {
    title: "Our Mission",
    text: "To support an organized, responsive, and well-managed community through accessible services and information.",
  },
  {
    title: "Our Vision",
    text: "To build a connected community where residents can stay informed and participate in neighborhood affairs.",
  },
];

export const FACILITIES = [
  {
    id: 1,
    name: "Clubhouse",
    image: "/assets/facilities/clubhouse.jpg",
    tag: "Facility",
    description: "Function hall available for resident events and gatherings.",
  },
  {
    id: 2,
    name: "Swimming Pool",
    image: "/assets/facilities/swimming-pool.jpg",
    tag: "Facility",
    description: "Open daily for residents and their registered guests.",
  },
  {
    id: 3,
    name: "Basketball Court",
    image: "/assets/facilities/basketball-court.jpg",
    tag: "Facility",
    description: "Covered court open for scheduled games and practice.",
  },
  {
    id: 4,
    name: "Community Garden",
    image: "/assets/facilities/community-garden.jpg",
    tag: "Facility",
    description: "Shared green space maintained by resident volunteers.",
  },
  {
    id: 5,
    name: "Sports Fest",
    image: "/assets/facilities/sports-fest.jpg",
    tag: "Event",
    description: "Annual inter-phase sports competition every summer.",
  },
  {
    id: 6,
    name: "Community Day",
    image: "/assets/facilities/community-day.jpg",
    tag: "Event",
    description: "A day of activities, food, and games for all residents.",
  },
];

export const FEATURED_ANNOUNCEMENT = {
  category: "Featured Notice",
  title: "Important Guidelines for Community Residents & Visitors",
  date: "October 14, 2026",
  author: "Management",
  image: "/assets/announcement/announcement1.jpg",
  description:
    "Please review the latest community guidelines and reminders regarding residents, visitors, and access to shared community areas.",
};

export const SIDE_ANNOUNCEMENTS = [
  {
    id: 1,
    category: "Community",
    title: "Annual General Assembly Meeting Schedule",
    date: "Oct 12, 2026",
    author: "HOA Board",
    image: "/assets/announcement/announcement.jpg",
  },
  {
    id: 2,
    category: "Security",
    title: "Updated RFID Gate Pass Guidelines for Vehicles",
    date: "Oct 08, 2026",
    author: "Security Team",
    image: "/assets/announcement/announcement.jpg",
  },
  {
    id: 3,
    category: "Maintenance",
    title: "Scheduled Water Service Interruption Advisory",
    date: "Oct 01, 2026",
    author: "Management",
    image: "/assets/announcement/announcement.jpg",
  },
];

export const FOOTER_LINKS = [
  {
    heading: "Quick Links",
    items: ["About Us", "Announcements", "Facilities"],
  },
  {
    heading: "Support",
    items: ["Contact Management", "Security Office", "FAQ"],
  },
];
