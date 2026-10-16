import {
  ChevronDown,
  Loader2,
  LayoutGrid,
  ShieldCheck,
  UserRound,
} from "lucide-react";

export default function RoleBadges({ roles = [], isEditing, onClick, isUpdating }) {
  const rawRoles = Array.isArray(roles) ? roles : [roles];
  const normalizedRoles = Array.from(new Set(rawRoles));

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isUpdating}
      className="group flex items-center gap-1.5 rounded-2xl border border-gray-200 bg-white p-1.5 transition-all hover:border-[#2E3192]/40 disabled:opacity-50"
    >
      <div className="flex flex-wrap items-center gap-1">
        {isUpdating ? (
          <span className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium text-gray-500">
            <Loader2 size={11} className="animate-spin" /> Updating...
          </span>
        ) : (
          normalizedRoles.map((role) => {
            const isBoard = role === "board_member" || role === "board";
            const isAdmin = role === "administrative_staff" || role === "admin";

            return (
              <span
                key={role}
                className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                  isBoard
                    ? "border-[#FBBF24] bg-[#FEF3C7] text-[#92400E]"
                    : isAdmin
                    ? "border-[#D8D9F2] bg-[#F0F1FB] text-[#2E3192]"
                    : "border-[#E1E3E8] bg-[#F7F8FA] text-gray-600"
                }`}
              >
                {isBoard ? (
                  <LayoutGrid size={11} strokeWidth={1.8} />
                ) : isAdmin ? (
                  <ShieldCheck size={11} strokeWidth={1.8} />
                ) : (
                  <UserRound size={11} strokeWidth={1.8} />
                )}
                {isBoard ? "Board" : isAdmin ? "Admin" : "Resident"}
              </span>
            );
          })
        )}
      </div>

      <ChevronDown
        size={12}
        strokeWidth={2}
        className={`ml-1 text-gray-400 transition-transform ${
          isEditing ? "rotate-180" : ""
        }`}
      />
    </button>
  );
}
