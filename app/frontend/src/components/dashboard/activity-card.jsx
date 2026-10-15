import { CheckCircle2 } from "lucide-react";
import { ACTIVITY } from "../../data/dashboard-mock.js";

export default function ActivityCard({ activity = ACTIVITY }) {
  return (
    <div className="rounded-3xl bg-[#EEF0F7] p-4 sm:p-6">
      <h2 className="mb-4 text-lg font-bold text-[#1A1A2E]">
        Recent Activity
      </h2>

      <ul className="flex max-h-[330px] flex-col overflow-y-auto pr-2">
        {activity.map((item, i) => (
          <li key={item.id}>
            <div className="flex items-start gap-3 py-3">
              <CheckCircle2
                size={16}
                strokeWidth={2}
                className="mt-0.5 shrink-0 text-[#2E3192]"
              />

              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-[#1A1A2E] underline decoration-[#D6D8E5] underline-offset-2">
                  {item.label}
                </p>

                <p className="text-xs text-gray-500">{item.time}</p>
              </div>
            </div>

            {i < activity.length - 1 && (
              <div className="h-px bg-[#D6D8E5]" />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
