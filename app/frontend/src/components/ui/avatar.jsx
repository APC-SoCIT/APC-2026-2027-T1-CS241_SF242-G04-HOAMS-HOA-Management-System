import { initials } from "../../utils/person.js";

export const AVATAR_COLORS = ["#2E3192", "#B69A00", "#4B4FC4"];

// sm = table rows (h-8), lg = modal summary cards (h-11, no shrink-0 in the original)
const SIZE_CLASSES = {
  sm: "h-8 w-8 shrink-0 text-[11px]",
  lg: "h-11 w-11 text-sm",
};

/* colorIndex is used as-is with `% AVATAR_COLORS.length`:
 * pass the row index in tables, `resident.id` in modals (original behavior). */
export default function Avatar({ person, colorIndex = 0, size = "sm" }) {
  return (
    <div
      className={`flex ${SIZE_CLASSES[size]} items-center justify-center rounded-full font-semibold text-white`}
      style={{
        backgroundColor: AVATAR_COLORS[colorIndex % AVATAR_COLORS.length],
      }}
    >
      {initials(person)}
    </div>
  );
}
