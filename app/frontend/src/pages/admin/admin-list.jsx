import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Pencil,
  Eye,
  Check,
  X,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import Sidebar from "../../components/admin/sidebar-admin";
import { usePageTitle } from "../../hooks/pageTitle";

const RESIDENTS = [
  {
    id: 1,
    name: "Eleanor Pena",
    unit: "#01",
    address: "Blk 3 Lot 5, Phase 15",
    registered: "02/05/2024",
    phone: "+63 917 698 8567",
    role: "resident",
  },
  {
    id: 2,
    name: "Jessia Rose",
    unit: "#10",
    address: "Blk 3 Lot 5, Phase 15",
    registered: "03/04/2024",
    phone: "+63 917 898 8569",
    role: "resident",
  },
  {
    id: 3,
    name: "Jenny Wilson",
    unit: "#04",
    address: "Blk 4 Lot 2, Phase 17",
    registered: "12/05/2024",
    phone: "+63 917 798 8566",
    role: "admin",
  },
  {
    id: 4,
    name: "Guy Hawkins",
    unit: "#03",
    address: "Blk 4 Lot 2, Phase 17",
    registered: "03/05/2024",
    phone: "+63 917 598 8565",
    role: "resident",
  },
  {
    id: 5,
    name: "Jacob Jones",
    unit: "#15",
    address: "Blk 2 Lot 9, Phase 19",
    registered: "12/05/2024",
    phone: "+63 917 998 8568",
    role: "resident",
  },
  {
    id: 6,
    name: "Cora Bautista",
    unit: "#15",
    address: "Blk 2 Lot 9, Phase 19",
    registered: "12/05/2024",
    phone: "+63 917 998 8568",
    role: "resident",
  },
  {
    id: 7,
    name: "Jane Cooper",
    unit: "#01",
    address: "Blk 1 Lot 4, Phase 19",
    registered: "12/03/2024",
    phone: "+63 917 698 8566",
    role: "resident",
  },
  {
    id: 8,
    name: "Floyd Miles",
    unit: "#11",
    address: "Blk 3 Lot 5, Phase 15",
    registered: "03/05/2024",
    phone: "+63 917 598 8569",
    role: "resident",
  },
  {
    id: 9,
    name: "Andres Reyes",
    unit: "#11",
    address: "Blk 3 Lot 5, Phase 15",
    registered: "03/05/2024",
    phone: "+63 917 598 8569",
    role: "resident",
  },
];

const PENDING_RESIDENTS = [
  {
    id: 101,
    name: "John Dela Cruz",
    unit: "#12",
    address: "Blk 3 Lot 8, Phase 15",
    registered: "09/27/2026",
    phone: "+63 917 345 6789",
    submittedImage: "/assets/profile.jpg",
    role: "resident",
  },
  {
    id: 102,
    name: "Maria Santos",
    unit: "#08",
    address: "Blk 2 Lot 4, Phase 17",
    registered: "09/26/2026",
    phone: "+63 918 456 7890",
    role: "resident",
  },
  {
    id: 103,
    name: "Alex Reyes",
    unit: "#21",
    address: "Blk 5 Lot 3, Phase 19",
    registered: "09/26/2026",
    phone: "+63 919 567 8901",
    role: "resident",
  },
  {
    id: 104,
    name: "Sofia Garcia",
    unit: "#06",
    address: "Blk 1 Lot 7, Phase 21",
    registered: "09/25/2026",
    phone: "+63 920 678 9012",
    role: "resident",
  },
  {
    id: 105,
    name: "Daniel Cruz",
    unit: "#14",
    address: "Blk 4 Lot 6, Phase 27",
    registered: "09/25/2026",
    phone: "+63 921 789 0123",
    role: "resident",
  },
];

const AVATAR_COLORS = ["#2E3192", "#B69A00", "#4B4FC4"];

function initials(name) {
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function RoleBadge({ role, isEditing, onClick }) {
  const isAdmin = role === "admin";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-medium transition-all ${
        isAdmin
          ? "border-[#D8D9F2] bg-[#F0F1FB] text-[#2E3192] hover:border-[#C9CAE9] hover:bg-[#E7E8F7]"
          : "border-[#E1E3E8] bg-[#F7F8FA] text-gray-600 hover:border-[#D4D6DD] hover:bg-[#F0F1F4]"
      }`}
    >
      {isAdmin ? (
        <ShieldCheck size={13} strokeWidth={1.8} />
      ) : (
        <UserRound size={13} strokeWidth={1.8} />
      )}

      <span>{isAdmin ? "Admin" : "Resident"}</span>

      <ChevronDown
        size={12}
        strokeWidth={2}
        className={`transition-transform ${
          isEditing ? "rotate-180" : ""
        }`}
      />
    </button>
  );
}

function RoleDropdown({ currentRole, onSelect }) {
  return (
    <div className="absolute left-0 top-full z-30 mt-2 w-36 overflow-hidden rounded-2xl border border-[#D9DBE5] bg-white p-1.5 shadow-xl">
      <button
        type="button"
        onClick={() => onSelect("resident")}
        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs transition-colors ${
          currentRole === "resident"
            ? "bg-[#F1F2F7] text-[#2E3192]"
            : "text-gray-600 hover:bg-[#F7F8FA]"
        }`}
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-gray-500">
          <UserRound size={14} />
        </div>

        <div className="flex-1">
          <p className="font-medium">Resident</p>
        </div>

        {currentRole === "resident" && (
          <Check size={14} className="text-[#2E3192]" />
        )}
      </button>

      <button
        type="button"
        onClick={() => onSelect("admin")}
        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs transition-colors ${
          currentRole === "admin"
            ? "bg-[#F1F2F7] text-[#2E3192]"
            : "text-gray-600 hover:bg-[#F7F8FA]"
        }`}
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EEF0FA] text-[#2E3192]">
          <ShieldCheck size={14} />
        </div>

        <div className="flex-1">
          <p className="font-medium">Admin</p>
        </div>

        {currentRole === "admin" && (
          <Check size={14} className="text-[#2E3192]" />
        )}
      </button>
    </div>
  );
}

function ResidentsPanel() {
  const [residents, setResidents] = useState(RESIDENTS);
  const [pendingResidents, setPendingResidents] =
    useState(PENDING_RESIDENTS);

  const [activeTab, setActiveTab] = useState("residents");
  const [selected, setSelected] = useState([]);
  const [page, setPage] = useState(1);
  const [reviewingResident, setReviewingResident] = useState(null);
  const [viewingImage, setViewingImage] = useState(false);
  const [editingRoleId, setEditingRoleId] = useState(null);

  const currentData =
    activeTab === "pending" ? pendingResidents : residents;

  const allSelected =
    currentData.length > 0 &&
    selected.length === currentData.length;

  const toggleAll = () => {
    setSelected(
      allSelected
        ? []
        : currentData.map((resident) => resident.id)
    );
  };

  const toggleOne = (id) => {
    setSelected((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id]
    );
  };

  const updateRole = (residentId, updatedRole) => {
    if (activeTab === "pending") {
      setPendingResidents((prev) =>
        prev.map((resident) =>
          resident.id === residentId
            ? { ...resident, role: updatedRole }
            : resident
        )
      );
    } else {
      setResidents((prev) =>
        prev.map((resident) =>
          resident.id === residentId
            ? { ...resident, role: updatedRole }
            : resident
        )
      );
    }

    setEditingRoleId(null);
  };

  const acceptResident = () => {
    if (!reviewingResident) return;

    setResidents((prev) => [
      ...prev,
      {
        ...reviewingResident,
        role: reviewingResident.role || "resident",
      },
    ]);

    setPendingResidents((prev) =>
      prev.filter(
        (resident) => resident.id !== reviewingResident.id
      )
    );

    setSelected((prev) =>
      prev.filter((id) => id !== reviewingResident.id)
    );

    setReviewingResident(null);
    setViewingImage(false);
  };

  const rejectResident = () => {
    if (!reviewingResident) return;

    setPendingResidents((prev) =>
      prev.filter(
        (resident) => resident.id !== reviewingResident.id
      )
    );

    setSelected((prev) =>
      prev.filter((id) => id !== reviewingResident.id)
    );

    setReviewingResident(null);
    setViewingImage(false);
  };

  const handleTabChange = (tab) => {
    if (tab === activeTab) return;

    setActiveTab(tab);
    setSelected([]);
    setPage(1);
    setEditingRoleId(null);
  };

  const columns = [
    "RESIDENT NAME",
    "UNIT NO.",
    "ADDRESS",
    "DATE REGISTERED",
    "PHONE",
    "ROLE",
    "ACTION",
  ];

  return (
    <div className="rounded-3xl bg-[#EEF0F7] p-4 sm:p-6">
      <div className="mb-5">
        <h2 className="text-lg font-bold text-[#1A1A2E]">
          Residents
        </h2>

        <p className="mt-1 text-xs text-gray-500">
          Manage registered residents and review new account
          applications.
        </p>
      </div>

      <div className="mb-5 flex w-full overflow-x-auto border-b border-[#D6D8E5]">
        <button
          type="button"
          onClick={() => handleTabChange("residents")}
          className={`relative shrink-0 px-4 pb-3 text-sm font-medium transition-colors ${
            activeTab === "residents"
              ? "text-[#2E3192]"
              : "text-gray-500 hover:text-[#2E3192]"
          }`}
        >
          All Residents

          {activeTab === "residents" && (
            <motion.span
              layoutId="residentTabIndicator"
              transition={{
                type: "spring",
                stiffness: 500,
                damping: 35,
              }}
              className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#2E3192]"
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("pending")}
          className={`relative flex shrink-0 items-center gap-2 px-4 pb-3 text-sm font-medium transition-colors ${
            activeTab === "pending"
              ? "text-[#2E3192]"
              : "text-gray-500 hover:text-[#2E3192]"
          }`}
        >
          Pending Review

          <span
            className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold transition-colors ${
              activeTab === "pending"
                ? "bg-[#2E3192] text-white"
                : "bg-red-600 text-white"
            }`}
          >
            {pendingResidents.length}
          </span>

          {activeTab === "pending" && (
            <motion.span
              layoutId="residentTabIndicator"
              transition={{
                type: "spring",
                stiffness: 500,
                damping: 35,
              }}
              className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#2E3192]"
            />
          )}
        </button>
      </div>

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
                These accounts are waiting for admin review. Check
                the applicant's information and submitted documents
                before approving the account.
              </p>
            </div>
          )}

          <div className="overflow-x-auto rounded-2xl">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#2E3192] text-xs uppercase tracking-wide text-white">
                  <th className="w-10 px-5 py-3">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      className="h-4 w-4 rounded accent-[#F5D000]"
                    />
                  </th>

                  {columns.map((column) => (
                    <th
                      key={column}
                      className="px-3 py-3 font-medium"
                    >
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {currentData.map((resident, i) => {
                  const isSelected = selected.includes(resident.id);
                  const isEditingRole =
                    editingRoleId === resident.id;

                  return (
                    <tr
                      key={resident.id}
                      className={`transition-colors ${
                        isSelected
                          ? "bg-[#E4E7F2]"
                          : i % 2 === 0
                          ? "bg-white"
                          : "bg-[#F8F9FC]"
                      }`}
                    >
                      <td className="px-5 py-3.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleOne(resident.id)}
                          className="h-4 w-4 rounded accent-[#2E3192]"
                        />
                      </td>

                      <td className="px-3 py-3.5">
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                            style={{
                              backgroundColor:
                                AVATAR_COLORS[
                                  i % AVATAR_COLORS.length
                                ],
                            }}
                          >
                            {initials(resident.name)}
                          </div>

                          <span className="whitespace-nowrap font-medium text-[#1A1A2E]">
                            {resident.name}
                          </span>
                        </div>
                      </td>

                      <td className="px-3 py-3.5 text-gray-500">
                        {resident.unit}
                      </td>

                      <td className="whitespace-nowrap px-3 py-3.5 text-gray-500">
                        {resident.address}
                      </td>

                      <td className="whitespace-nowrap px-3 py-3.5 text-gray-500">
                        {resident.registered}
                      </td>

                      <td className="whitespace-nowrap px-3 py-3.5 text-gray-500">
                        {resident.phone}
                      </td>

                      <td className="relative px-3 py-3.5">
                        <RoleBadge
                          role={resident.role}
                          isEditing={isEditingRole}
                          onClick={() =>
                            setEditingRoleId(
                              isEditingRole ? null : resident.id
                            )
                          }
                        />

                        {isEditingRole && (
                          <RoleDropdown
                            currentRole={resident.role}
                            onSelect={(role) =>
                              updateRole(resident.id, role)
                            }
                          />
                        )}
                      </td>

                      <td className="px-3 py-3.5">
                        {activeTab === "pending" ? (
                          <button
                            type="button"
                            onClick={() => {
                              setReviewingResident(resident);
                              setViewingImage(false);
                              setEditingRoleId(null);
                            }}
                            className="flex items-center gap-1.5 rounded-full bg-[#2E3192] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#252878]"
                          >
                            <Eye size={14} strokeWidth={2} />
                            Review
                          </button>
                        ) : (
                          <div className="flex items-center gap-3 text-gray-400">
                            <button
                              type="button"
                              aria-label="Delete"
                              className="transition-colors hover:text-rose-600"
                            >
                              <Trash2
                                size={16}
                                strokeWidth={1.75}
                              />
                            </button>

                            <button
                              type="button"
                              aria-label="Edit"
                              className="transition-colors hover:text-[#2E3192]"
                            >
                              <Pencil
                                size={16}
                                strokeWidth={1.75}
                              />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {currentData.length === 0 && (
            <div className="rounded-2xl bg-white py-12 text-center">
              <p className="text-sm font-medium text-[#1A1A2E]">
                No accounts found
              </p>

              <p className="mt-1 text-xs text-gray-500">
                There are currently no accounts in this section.
              </p>
            </div>
          )}

          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous page"
                onClick={() =>
                  setPage((p) => Math.max(1, p - 1))
                }
                className="flex h-8 w-8 items-center justify-center rounded-full text-gray-500 hover:bg-white"
              >
                <ChevronLeft size={16} />
              </button>

              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  type="button"
                  key={n}
                  onClick={() => setPage(n)}
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium transition-colors ${
                    page === n
                      ? "bg-[#2E3192] text-white"
                      : "text-gray-500 hover:bg-white"
                  }`}
                >
                  {n}
                </button>
              ))}

              <span className="px-1 text-gray-400">
                &middot;&middot;&middot;
              </span>

              <button
                type="button"
                onClick={() => setPage(100)}
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium transition-colors ${
                  page === 100
                    ? "bg-[#2E3192] text-white"
                    : "text-gray-500 hover:bg-white"
                }`}
              >
                100
              </button>

              <button
                type="button"
                aria-label="Next page"
                onClick={() =>
                  setPage((p) => Math.min(100, p + 1))
                }
                className="flex h-8 w-8 items-center justify-center rounded-full text-gray-500 hover:bg-white"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <button
              type="button"
              className="flex items-center justify-center gap-1.5 self-end rounded-full bg-white px-3.5 py-2 text-xs text-gray-500 shadow-sm hover:bg-gray-50 sm:self-auto"
            >
              10 / page
              <ChevronDown size={14} />
            </button>
          </div>
        </motion.div>
      </AnimatePresence>

      {reviewingResident && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#1A1A2E]">
                  Review Account
                </h3>

                <p className="mt-1 text-xs text-gray-500">
                  Review the applicant's information before making
                  a decision.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setReviewingResident(null);
                  setViewingImage(false);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mb-5 flex items-center gap-3 rounded-2xl bg-[#F5F6FA] p-4">
              <div
                className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-semibold text-white"
                style={{
                  backgroundColor:
                    AVATAR_COLORS[
                      reviewingResident.id % AVATAR_COLORS.length
                    ],
                }}
              >
                {initials(reviewingResident.name)}
              </div>

              <div>
                <p className="font-semibold text-[#1A1A2E]">
                  {reviewingResident.name}
                </p>

                <p className="text-xs text-gray-500">
                  Account application
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                  Unit No.
                </p>

                <p className="mt-1 text-sm font-medium text-[#1A1A2E]">
                  {reviewingResident.unit}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                  Date Registered
                </p>

                <p className="mt-1 text-sm font-medium text-[#1A1A2E]">
                  {reviewingResident.registered}
                </p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                  Address
                </p>

                <p className="mt-1 text-sm font-medium text-[#1A1A2E]">
                  {reviewingResident.address}
                </p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                  Phone
                </p>

                <p className="mt-1 text-sm font-medium text-[#1A1A2E]">
                  {reviewingResident.phone}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                  Role
                </p>

                <div className="mt-1">
                  <RoleBadge
                    role={reviewingResident.role}
                    isEditing={false}
                    onClick={() => {}}
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-[#D6D8E5] bg-[#F8F9FC] p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#1A1A2E]">
                    Submitted Document
                  </p>

                  <p className="mt-1 text-[11px] text-gray-500">
                    Review the applicant's submitted identification
                    document.
                  </p>
                </div>

                {reviewingResident.submittedImage ? (
                  <button
                    type="button"
                    onClick={() => setViewingImage(true)}
                    className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-medium text-[#2E3192] shadow-sm transition-colors hover:bg-[#EEF0F7]"
                  >
                    <Eye size={14} />
                    View Image
                  </button>
                ) : (
                  <span className="shrink-0 rounded-full bg-gray-100 px-3 py-2 text-[11px] text-gray-400">
                    No image
                  </span>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  setReviewingResident(null);
                  setViewingImage(false);
                }}
                className="rounded-full bg-[#F1F2F6] px-5 py-2.5 text-xs font-medium text-gray-600 transition-colors hover:bg-[#E5E6EC]"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={rejectResident}
                className="flex items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-5 py-2.5 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-100"
              >
                <X size={14} />
                Reject
              </button>

              <button
                type="button"
                onClick={acceptResident}
                className="flex items-center justify-center gap-1.5 rounded-full bg-[#2E3192] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#252878]"
              >
                <Check size={14} />
                Accept
              </button>
            </div>
          </div>
        </div>
      )}

      {viewingImage && reviewingResident?.submittedImage && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="relative flex max-h-[90vh] w-full max-w-4xl items-center justify-center rounded-3xl bg-[#111] p-3 shadow-2xl">
            <button
              type="button"
              onClick={() => setViewingImage(false)}
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80"
            >
              <X size={18} />
            </button>

            <img
              src={reviewingResident.submittedImage}
              alt={`Submitted document of ${reviewingResident.name}`}
              className="max-h-[82vh] max-w-full rounded-2xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function ResidentsListPage() {
  usePageTitle("Admin");

  return (
    <div
      className="min-h-screen w-full bg-cover bg-center bg-fixed p-3 sm:p-4"
      style={{
        backgroundImage:
          "linear-gradient(rgba(23, 24, 74, 0.72), rgba(23, 24, 74, 0.72)), url('/assets/magallanes-village.jpg')",
      }}
    >
      <div className="sticky flex gap-3 sm:gap-4">
        <Sidebar />

        <motion.main 
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.25,
          ease: "easeOut",
        }}
        className="flex min-w-0 flex-1 flex-col gap-4 sm:gap-6">
          <ResidentsPanel />
        </motion.main>
      </div>
    </div>
  );
}