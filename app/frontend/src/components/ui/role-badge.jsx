import { ShieldCheck, UserRound } from "lucide-react";

export default function RoleBadge({ role }) {
  const isAdmin = role === "administrative_staff";
  const isBoard = role === "board_member";

  return (
    <div
      className={`flex w-fit items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
        isAdmin
          ? "border-[#D8D9F2] bg-[#F0F1FB] text-[#2E3192]"
          : isBoard
          ? "border-[#E8D98A] bg-[#FFF9D9] text-[#6F5B00]"
          : "border-[#E1E3E8] bg-[#F7F8FA] text-gray-600"
      }`}
    >
      {isAdmin || isBoard ? (
        <ShieldCheck size={12} strokeWidth={1.8} />
      ) : (
        <UserRound size={12} strokeWidth={1.8} />
      )}

      <span>{isAdmin ? "Admin" : isBoard ? "Board" : "Resident"}</span>
    </div>
  );
}
