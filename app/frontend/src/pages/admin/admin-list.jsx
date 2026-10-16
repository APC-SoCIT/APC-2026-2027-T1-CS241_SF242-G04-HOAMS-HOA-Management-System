import { motion, AnimatePresence } from "framer-motion";
import { Search, ChevronDown } from "lucide-react";
import Sidebar from "../../components/layout/sidebar.jsx";
import { ADMIN_NAV } from "../../data/nav-items.js";
import DashboardShell from "../../components/layout/dashboard-shell.jsx";
import Pagination from "../../components/ui/pagination.jsx";
import ResidentsModals from "../../components/residents/residents-modals.jsx";
import ResidentsTable from "../../components/residents/residents-table.jsx";
import ResidentsTabs from "../../components/residents/residents-tabs.jsx";
import { usePageTitle } from "../../hooks/use-page-title.js";
import { useResidentsAdmin } from "../../hooks/use-residents-admin.js";

function ResidentsPanel() {
  const admin = useResidentsAdmin();
  const {
    pendingResidents,
    currentData,
    loading,
    error,
    search,
    handleSearchChange,
    activeTab,
    handleTabChange,
    page,
    setPage,
    totalPages,
    paginatedData,
    selected,
    allSelected,
    toggleAll,
    toggleOne,
    openReview,
    openEdit,
    setDeletingResident,
  } = admin;

  return (
    <div className="rounded-3xl bg-[#EEF0F7] p-4 sm:p-6">
      <div className="mb-5">
        <h2 className="text-lg font-bold text-[#1A1A2E]">Residents</h2>

        <p className="mt-1 text-xs text-gray-500">
          Manage registered residents and review new account applications.
        </p>
      </div>

      <ResidentsTabs
        activeTab={activeTab}
        pendingCount={pendingResidents.length}
        onTabChange={handleTabChange}
      />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeTab}
          initial={{
            opacity: 0,
            x: activeTab === "pending" ? 12 : -12,
          }}
          animate={{
            opacity: 1,
            x: 0,
          }}
          exit={{
            opacity: 0,
            x: activeTab === "pending" ? -12 : 12,
          }}
          transition={{
            duration: 0.2,
            ease: "easeOut",
          }}
        >
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search by name or unit"
                  className="w-full rounded-full bg-white py-2 pl-9 pr-4 text-xs text-[#1A1A2E] outline-none placeholder:text-gray-400 focus:ring-2 focus:ring-[#2E3192]/10 sm:w-56"
                />
              </div>

              <button
                type="button"
                className="flex items-center justify-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs text-gray-500 shadow-sm hover:bg-gray-50"
              >
                Last 30 days
                <ChevronDown size={14} />
              </button>
            </div>
          </div>

          {activeTab === "pending" && (
            <div className="mb-4 rounded-2xl border border-[#F5D000]/40 bg-[#FFF9D9] px-4 py-3">
              <p className="text-xs leading-5 text-[#6F5B00]">
                These accounts are waiting for admin review. Check the applicant's
                information and submitted documents before approving the account.
              </p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
            >
              {error}
            </div>
          )}

          <ResidentsTable
            rows={paginatedData}
            activeTab={activeTab}
            loading={loading}
            selected={selected}
            allSelected={allSelected}
            toggleAll={toggleAll}
            toggleOne={toggleOne}
            onReview={openReview}
            onEdit={openEdit}
            onDelete={setDeletingResident}
          />

          {!loading && currentData.length === 0 && (
            <div className="rounded-2xl bg-white py-12 text-center">
              <p className="text-sm font-medium text-[#1A1A2E]">
                No accounts found
              </p>

              <p className="mt-1 text-xs text-gray-500">
                There are currently no accounts in this section.
              </p>
            </div>
          )}

          <Pagination page={page} totalPages={totalPages} setPage={setPage} />
        </motion.div>
      </AnimatePresence>

      <ResidentsModals admin={admin} />
    </div>
  );
}

export default function ResidentsListPage() {
  usePageTitle("Admin");

  return (
    <DashboardShell sidebar={<Sidebar items={ADMIN_NAV} />} sticky>
      <ResidentsPanel />
    </DashboardShell>
  );
}
