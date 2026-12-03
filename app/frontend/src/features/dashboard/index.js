// API
export { getResidentDashboard, getStaffDashboard } from "./services/dashboard-api";

// Hooks
export { useResidentDashboard } from "./hooks/use-resident-dashboard";

// Components
export { default as ActivityCard } from "./components/activity-card";
export { default as AnnouncementsCard } from "./components/announcements-card";
export { default as ConcernsCard } from "./components/concerns-card";
export { default as MyUnitsCard } from "./components/my-units-card";

export { ADMIN_NAV, RESIDENT_NAV, USER_ADMIN_NAV, PATHS } from "./data/nav-items";
