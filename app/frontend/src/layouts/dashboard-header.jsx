import { Bell } from "lucide-react";

function NotificationButton() {
  return (
    <button
      type="button"
      aria-label="Notifications"
      className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EEF0F7] text-[#2E3192] transition-colors hover:bg-[#E4E7F2]"
    >
      <Bell size={20} strokeWidth={1.75} />

      <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-red-500" />
    </button>
  );
}

/* ---------------- Dashboard header ----------------
 * Profile variant (default): admin-dashboard, resident-dashboard, userAd-list.
 *   name        -> user's first name
 *   defaultName -> used only when `name` is undefined ("Admin" / "Resident")
 * Title variant: pass `title` (+ `subtitle`), used by userAd-reg.
 */
export default function DashboardHeader({
  name,
  defaultName = "Admin",
  title,
  subtitle,
}) {
  if (title) {
    return (
      <header className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold text-[#B69A00] sm:text-2xl">
            {title}
          </h1>

          <p className="mt-1 text-xs text-white">{subtitle}</p>
        </div>

        <NotificationButton />
      </header>
    );
  }

  const displayName = name === undefined ? defaultName : name;

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "2-digit",
    year: "numeric",
  });

  return (
    <header className="flex items-center justify-between gap-4 pb-0">
      <div className="flex min-w-0 items-center gap-4">
        <img
          src="/assets/profile.jpg"
          alt={`${displayName}'s profile`}
          className="h-16 w-16 shrink-0 rounded-full border-2 border-[#B69A00] object-cover sm:h-20 sm:w-20"
        />

        <div className="min-w-0">
          <h1 className="truncate text-xl font-semibold text-[#B69A00] sm:text-2xl">
            Hi, <b>{displayName}</b>!
          </h1>

          <p className="text-xs text-white sm:text-sm">{today}</p>
        </div>
      </div>

      <NotificationButton />
    </header>
  );
}
