import {
  LayoutDashboard,
  Users,
  UserPlus,
  UserCircle,
  Settings,
} from "lucide-react";

// VERIFY: set each value to the path declared in App.jsx. They are the only
// route strings in this file; nothing else needs touching if one is wrong.
const PATHS = {
  residentDashboard: "/resident/dashboard",
  adminDashboard: "/admin/dashboard",
  adminResidents: "/admin/list",
  userAdminList: "/user-admin/list",
  userAdminCreate: "/user-admin/register-staff",
};

/* Item shape: { label, icon, to?, disabled?, group? }
 *  - no `to`, or disabled: true -> rendered as a disabled button (dead link)
 *  - group: "bottom"            -> pinned to the lower block of the sidebar
 * Logout is not a nav item; Sidebar renders it itself.
 * Profile/Settings have no route yet: flip `disabled` off and add `to` when
 * the route exists. */
const PROFILE = { label: "Profile", icon: UserCircle, group: "bottom", disabled: true };
const SETTINGS = { label: "Settings", icon: Settings, group: "bottom", disabled: true };

export const ADMIN_NAV = [
  { label: "Dashboard", icon: LayoutDashboard, to: PATHS.adminDashboard },
  { label: "Residents", icon: Users, to: PATHS.adminResidents },
  PROFILE,
  SETTINGS,
];

export const RESIDENT_NAV = [
  { label: "Dashboard", icon: LayoutDashboard, to: PATHS.residentDashboard },
  PROFILE,
  SETTINGS,
];

export const USER_ADMIN_NAV = [
  { label: "Users", icon: Users, to: PATHS.userAdminList },
  { label: "Create Admin", icon: UserPlus, to: PATHS.userAdminCreate },
  PROFILE,
  SETTINGS,
];
