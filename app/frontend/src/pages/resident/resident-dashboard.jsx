import Sidebar from "#layouts/sidebar";
import DashboardHeader from "#layouts/dashboard-header"
import DashboardShell from "#layouts/dashboard-shell"
import {
  AnnouncementsCard,
  ActivityCard,
  // MyUnitsCard,
  ConcernsCard,
  RESIDENT_NAV
} from "#features/dashboard"
import { usePageTitle } from "#hooks/use-page-title";
import { useAuth } from "#contexts/AuthContext";

export default function ResidentDashboard() {
  usePageTitle("Resident");
  const { user } = useAuth();

  return (
    <DashboardShell sidebar={<Sidebar items={RESIDENT_NAV} />}>
      <DashboardHeader name={user.firstName} defaultName="Resident" />

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <AnnouncementsCard />
        </div>

        <div className="min-w-0">
          <ActivityCard />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {/* <div className="min-w-0">
          <MyUnitsCard />
        </div> */}

        {/* <div className="min-w-0 lg:col-span-2"> */}
          <ConcernsCard />
        {/* </div> */}
      </div>
    </DashboardShell>
  );
}
