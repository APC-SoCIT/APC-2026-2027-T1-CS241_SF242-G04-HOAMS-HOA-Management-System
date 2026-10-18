import { Home } from "lucide-react";
import { UNITS } from "../../data/dashboard-mock.js";

export default function MyUnitsCard({ units = UNITS }) {
  return (
    <div className="rounded-3xl bg-[#EEF0F7] p-4 sm:p-6">
      <h2 className="mb-4 text-lg font-semibold text-[#1A1A2E]">
        My Units
      </h2>

      <div className="flex flex-col gap-4">
        {units.map((u) => (
          <div key={u.id} className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#2E3192]">
              <Home size={16} strokeWidth={1.75} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-[#1A1A2E]">
                {u.name}
              </p>

              <p className="text-xs text-gray-500">{u.status}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
