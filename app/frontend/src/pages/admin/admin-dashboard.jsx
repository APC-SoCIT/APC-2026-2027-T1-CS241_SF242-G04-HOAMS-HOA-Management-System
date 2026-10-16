import { useState } from "react";
import Sidebar from "../../components/layout/sidebar.jsx";
import { ADMIN_NAV } from "../../data/nav-items.js";
import { usePageTitle } from "../../hooks/use-page-title.js";
import DashboardHeader from "../../components/layout/dashboard-header.jsx";
import DashboardShell from "../../components/layout/dashboard-shell.jsx";
import AnnouncementsCard from "../../components/dashboard/announcements-card.jsx";
import ActivityCard from "../../components/dashboard/activity-card.jsx";
import MyUnitsCard from "../../components/dashboard/my-units-card.jsx";
import ConcernsCard from "../../components/dashboard/concerns-card.jsx";
import { usePageTitle } from "../../hooks/pageTitle";
import { useAuth } from "../../context/AuthContext.jsx";

export default function AdminDashboard() {
  const { user } = useAuth();
  usePageTitle("Admin");

  return (
    <DashboardShell sidebar={<Sidebar items={ADMIN_NAV} />}>
      <DashboardHeader name={user.first_name} />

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