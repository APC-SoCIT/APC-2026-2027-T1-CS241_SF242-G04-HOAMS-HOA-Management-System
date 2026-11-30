import Sidebar from "#layouts/sidebar";
import DashboardHeader from "#layouts/dashboard-header";
import DashboardShell from "#layouts/dashboard-shell";
import { RESIDENT_NAV } from "#features/dashboard";
import { AnnouncementBoard, useAnnouncementList } from "#features/announcements";
import { usePageTitle } from "#hooks/use-page-title";

// The announcement board for residents.
export default function ResidentAnnouncement() {
  usePageTitle("Resident");
  const list = useAnnouncementList();

  return (
    <DashboardShell sidebar={<Sidebar items={RESIDENT_NAV} />}>
      <DashboardHeader
        title="Announcement"
        subtitle="View community announcements"
      />

      <AnnouncementBoard
        list={list}
        emptyText="There are no announcements right now."
      />
    </DashboardShell>
  );
}
