import { NavLink, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext"; // VERIFY: hook name/path and `logout`

const ROW = "flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors";

function DesktopItem({ item }) {
  const Icon = item.icon;

  if (!item.to || item.disabled) {
    return (
      <button
        type="button"
        disabled
        aria-disabled="true"
        title="Coming soon"
        className={`${ROW} cursor-not-allowed text-gray-300`}
      >
        <Icon className="h-5 w-5 shrink-0" />
        {item.label}
      </button>
    );
  }

  return (
    <NavLink
      to={item.to}
      end
      className={({ isActive }) =>
        `${ROW} ${
          isActive
            ? "bg-indigo-600 text-white shadow-sm"
            : "text-gray-600 hover:bg-gray-100"
        }`
      }
    >
      <Icon className="h-5 w-5 shrink-0" />
      {item.label}
    </NavLink>
  );
}

function MobileItem({ item }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end
      className={({ isActive }) =>
        `flex flex-1 flex-col items-center gap-1 rounded-xl px-2 py-2 text-[11px] font-medium ${
          isActive ? "bg-indigo-600 text-white" : "text-gray-500"
        }`
      }
    >
      <Icon className="h-5 w-5" />
      {item.label}
    </NavLink>
  );
}

/* ---------------- Sidebar ----------------
 * items -> ADMIN_NAV / RESIDENT_NAV / USER_ADMIN_NAV from data/nav-items.js
 * Desktop: vertical sidebar. Mobile: floating bottom bar (pair with
 * pb-24 md:pb-0 in DashboardShell) that includes Logout.
 */
export default function Sidebar({ items }) {
  const { handleLogout } = useAuth();

  const main = items.filter((item) => item.group !== "bottom");
  const bottom = items.filter((item) => item.group === "bottom");
  const mobileItems = items.filter((item) => item.to && !item.disabled);

  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r border-gray-100 bg-white p-4 md:flex">
        <div>
          <div className="mb-6 px-4 text-xl font-bold text-indigo-700">MVA</div>
          <nav className="flex flex-col gap-1">
            {main.map((item) => (
              <DesktopItem key={item.label} item={item} />
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-1">
          {bottom.map((item) => (
            <DesktopItem key={item.label} item={item} />
          ))}
          <button
            type="button"
            onClick={handleLogout}
            className={`${ROW} text-red-600 hover:bg-red-50`}
          >
            <LogOut className="h-5 w-5 shrink-0" />
            Logout
          </button>
        </div>
      </aside>

      <nav className="fixed inset-x-3 bottom-3 z-40 flex items-center gap-1 rounded-2xl bg-white p-2 shadow-lg ring-1 ring-black/5 md:hidden">
        {mobileItems.map((item) => (
          <MobileItem key={item.label} item={item} />
        ))}
        <button
          type="button"
          onClick={handleLogout}
          className="flex flex-1 flex-col items-center gap-1 rounded-xl px-2 py-2 text-[11px] font-medium text-red-600"
        >
          <LogOut className="h-5 w-5" />
          Logout
        </button>
      </nav>
    </>
  );
}
