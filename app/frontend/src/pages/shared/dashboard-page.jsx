import DashboardHeader from "../../components/layout/dashboard-header.jsx";
import DashboardShell from "../../components/layout/dashboard-shell.jsx";
import AnnouncementsCard from "../../components/dashboard/announcements-card.jsx";
import ActivityCard from "../../components/dashboard/activity-card.jsx";
import MyUnitsCard from "../../components/dashboard/my-units-card.jsx";
import ConcernsCard from "../../components/dashboard/concerns-card.jsx";
import { usePageTitle } from "../../hooks/use-page-title.js";
import { useAuth } from "../../context/AuthContext.jsx";

// sidebar     -> the role's own <Sidebar items={...} /> element
// defaultName -> "Admin" | "Resident": header fallback name and page title
export default function DashboardPage({ sidebar, defaultName }) {
  const { user } = useAuth();
  usePageTitle(defaultName);

  return (
    <DashboardShell sidebar={sidebar}>
      <DashboardHeader name={user.first_name} defaultName={defaultName} />

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <AnnouncementsCard />
        </div>

        <div className="min-w-0">
          <ActivityCard />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        <div className="min-w-0">
          <MyUnitsCard />
        </div>

        <div className="min-w-0 lg:col-span-2">
          <ConcernsCard />
        </div>
      </div>
    </DashboardShell>
  );
}
