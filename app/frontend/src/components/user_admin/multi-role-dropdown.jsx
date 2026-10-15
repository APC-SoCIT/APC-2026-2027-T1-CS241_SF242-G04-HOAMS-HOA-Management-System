import { useState } from "react";
import { Check, Loader2, LayoutGrid, ShieldCheck, UserRound } from "lucide-react";

export default function MultiRoleDropdown({ currentRoles = [], onSave, onClose, dropUp = false, isUpdating = false }) {
  const rawRoles = Array.isArray(currentRoles) ? currentRoles : [currentRoles];
  const [selectedRoles, setSelectedRoles] = useState(
    Array.from(new Set(rawRoles))
  );

  const availableRoles = [
    {
      value: "resident",
      label: "Resident",
      description: "Standard resident access",
      icon: <UserRound size={14} />,
      iconClass: "bg-gray-100 text-gray-500",
    },
    {
      value: "board_member",
      label: "Board Member",
      description: "HOA Board duties",
      icon: <LayoutGrid size={14} />,
      iconClass: "bg-[#FEF3C7] text-[#92400E]",
    },
    {
      value: "administrative_staff",
      label: "Administrative Staff",
      description: "System administration",
      icon: <ShieldCheck size={14} />,
      iconClass: "bg-[#EEF0FA] text-[#2E3192]",
    },
  ];

  const handleToggleRole = (roleValue) => {
    setSelectedRoles((prev) => {
      let updated;
      if (prev.includes(roleValue)) {
        updated = prev.filter((r) => r !== roleValue);
        if (updated.length === 0) updated = ["resident"];
      } else {
        updated = [...prev, roleValue];
        if (roleValue === "board_member") {
          updated = updated.filter(
            (r) => r !== "administrative_staff" && r !== "admin"
          );
        } else if (roleValue === "administrative_staff") {
          updated = updated.filter(
            (r) => r !== "board_member" && r !== "board"
          );
        }
      }
      return Array.from(new Set(updated));
    });
  };

  return (
    <div
      className={`absolute left-0 z-30 w-60 overflow-hidden rounded-2xl border border-[#D9DBE5] bg-white p-2 shadow-xl ${
        dropUp ? "bottom-full mb-2" : "top-full mt-2"
      }`}
    >
      <div className="mb-1.5 px-2.5 pt-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
        Assign Roles
      </div>

      <div className="space-y-1">
        {availableRoles.map((role) => {
          const isChecked = selectedRoles.includes(role.value);

          return (
            <div
              key={role.value}
              onClick={() => !isUpdating && handleToggleRole(role.value)}
              className={`flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 transition-colors ${
                isChecked
                  ? "bg-[#2E3192]/5 text-[#1A1A2E]"
                  : "text-gray-600 hover:bg-[#F7F8FA]"
              } ${isUpdating ? "cursor-not-allowed opacity-60" : ""}`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${role.iconClass}`}
                >
                  {role.icon}
                </div>
                <div>
                  <p className="text-xs font-semibold leading-none">{role.label}</p>
                  <p className="mt-0.5 text-[10px] text-gray-400">{role.description}</p>
                </div>
              </div>

              <div
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                  isChecked
                    ? "border-[#2E3192] bg-[#2E3192] text-white"
                    : "border-gray-300 bg-white"
                }`}
              >
                {isChecked && <Check size={12} strokeWidth={2.5} />}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-2.5 flex items-center justify-between border-t border-gray-100 pt-2 px-1">
        <span className="text-[10px] italic text-amber-600">
          *Board & Admin are mutually exclusive
        </span>
        <button
          type="button"
          disabled={isUpdating}
          onClick={() => onSave(selectedRoles)}
          className="flex items-center gap-1.5 rounded-lg bg-[#2E3192] px-3 py-1 text-xs font-bold text-white transition-colors hover:bg-[#1F2266] disabled:opacity-50"
        >
          {isUpdating && <Loader2 size={12} className="animate-spin" />}
          Apply
        </button>
      </div>
    </div>
  );
}
