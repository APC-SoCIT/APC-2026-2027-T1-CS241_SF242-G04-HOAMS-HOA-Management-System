import {
  LayoutGrid,
  MessageSquareWarning,
  IdCard,
  Home,
  UserPen,
  UserPlus,
  Building2
} from "lucide-react";

// VERIFY: set each value to the path declared in App.jsx. They are the only
// route strings in this file; nothing else needs touching if one is wrong.
const PATHS = {
  residentDashboard: "/resident/dashboard",
  residentAnnouncement: "/resident/announcement",
  residentSubmitTicket: "/resident/concern",
  adminDashboard: "/admin/dashboard",
  adminAnnouncement: "/admin/announcement",
  adminResidents: "/admin/list",
  userAdminList: "/user-admin/list",
  userAdminCreate: "/user-admin/register-staff",
  propertyList: "/properties",
};

/* Item shape: { id, label, icon, path }
 *  - path "#" -> placeholder (no route yet)
 * Settings, Log out and Profile are not nav items; Sidebar renders them itself. */

export const ADMIN_NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutGrid, path: PATHS.adminDashboard },
  { id: "concerns", label: "Concerns", icon: MessageSquareWarning, path: "#" },
  { id: "announcement", label: "Announcements", icon: IdCard, path: PATHS.adminAnnouncement },
  { id: "units", label: "My Units", icon: Home, path: "#" },
  { id: "usermanage", label: "User Management", icon: UserPen, path: PATHS.adminResidents },
  { id: "property", label: "Property Management", icon: Building2, path: PATHS.propertyList },
];

export const RESIDENT_NAV = [
  { id: "dashboard", label: "Dashboard", icon: LayoutGrid, path: PATHS.residentDashboard },
  { id: "concerns", label: "Concerns", icon: MessageSquareWarning, path: "#" },
  { id: "announcement", label: "Announcements", icon: IdCard, path: PATHS.residentAnnouncement },
  { id: "concerns", label: "Concerns", icon: MessageSquareWarning, path: PATHS.residentSubmitTicket },
  { id: "announcement", label: "Announcements", icon: IdCard, path: "#" },
  { id: "units", label: "My Units", icon: Home, path: "#" },
];

export const USER_ADMIN_NAV = [
  { id: "usermanage", label: "User Management", icon: UserPen, path: PATHS.userAdminList },
  { id: "useradd", label: "Admin Creation", icon: UserPlus, path: PATHS.userAdminCreate },
];