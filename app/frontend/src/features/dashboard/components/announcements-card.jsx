import { ANNOUNCEMENTS } from "../../data/dashboard-mock.js";

export default function AnnouncementsCard({ announcements = ANNOUNCEMENTS }) {
  return (
    <div className="rounded-3xl bg-[#EEF0F7] p-4 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-[#1A1A2E]">
          Recent Announcements
        </h2>

        <button className="shrink-0 rounded-full bg-white px-4 py-1.5 text-xs font-medium text-[#2E3192] shadow-sm transition-colors hover:bg-[#E4E7F2]">
          Read More
        </button>
      </div>

      <div className="flex flex-col gap-3">
        {announcements.map((a) => (
          <div
            key={a.id}
            className="flex gap-3 rounded-2xl bg-white/70 p-3 sm:gap-4"
          >
            <div className="h-16 w-16 shrink-0 rounded-xl bg-[#D6D8E5] sm:h-16 sm:w-20" />

            <div className="min-w-0">
              <p className="text-[11px] text-[#B69A00] sm:text-xs">
                {a.category} | {a.date}
              </p>

              <p className="truncate text-sm font-medium text-[#1A1A2E] underline decoration-[#D6D8E5] underline-offset-2">
                {a.title}
              </p>

              <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-gray-500">
                {a.body}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
