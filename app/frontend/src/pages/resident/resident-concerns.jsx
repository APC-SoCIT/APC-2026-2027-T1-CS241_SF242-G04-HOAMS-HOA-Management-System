import { useLocation, useNavigate } from "react-router-dom";

import Sidebar from "#layouts/sidebar";
import DashboardHeader from "#layouts/dashboard-header";
import DashboardShell from "#layouts/dashboard-shell";
import { RESIDENT_NAV } from "#features/dashboard";
import { SubmitTicketForm } from "#features/tickets";
import { usePageTitle } from "#hooks/use-page-title";

// Routes behind the page buttons; the ongoing-tickets route will host the
// tickets lists pages (resident + staff) as they get built.
const CREATE_PAGE = "/resident/concern";
const ONGOING_PAGE = "/resident/tickets";

const isOnPath = (pathname, path) =>
  pathname === path || pathname.startsWith(`${path}/`);

function SectionButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "rounded-xl px-4 py-2 text-sm font-semibold transition",
        active
          ? "bg-[#2E3192] text-white"
          : "border border-gray-200 bg-white text-[#1A1A2E] hover:bg-[#F4F5FA]",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

export default function SubmitTicketPage() {
  usePageTitle("Resident Concern");
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <DashboardShell sidebar={<Sidebar items={RESIDENT_NAV} />}>
      <DashboardHeader
        title="Resident Concern"
        subtitle="Report something that needs attention"
      />

      <div className="flex flex-wrap gap-2">
        <SectionButton
          active={isOnPath(pathname, CREATE_PAGE)}
          onClick={() => navigate(CREATE_PAGE)}
        >
          Create Concern Ticket
        </SectionButton>

        <SectionButton
          active={isOnPath(pathname, ONGOING_PAGE)}
          onClick={() => navigate(ONGOING_PAGE)}
        >
          Ongoing Concern Tickets
        </SectionButton>
      </div>

      <SubmitTicketForm />
    </DashboardShell>
  );
}
