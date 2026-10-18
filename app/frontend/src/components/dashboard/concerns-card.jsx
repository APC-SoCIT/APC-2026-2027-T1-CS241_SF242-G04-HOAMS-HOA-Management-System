import {
  CONCERNS,
  STATUS_STYLES,
  PRIORITY_STYLES,
} from "../../data/dashboard-mock.js";

export default function ConcernsCard({ concerns = CONCERNS }) {
  return (
    <div className="rounded-3xl bg-[#EEF0F7] p-4 sm:p-6">
      <h2 className="mb-4 text-lg font-semibold text-[#1A1A2E]">
        Concerns
      </h2>

      <div className="overflow-x-auto rounded-2xl">
        <table className="w-full min-w-[700px] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-[#2E3192] text-xs uppercase tracking-wide text-white">
              <th className="px-4 py-3 font-medium">Report #</th>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Date Submitted</th>
              <th className="px-4 py-3 font-medium">Priority</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>

          <tbody>
            {concerns.map((c, i) => (
              <tr
                key={c.id}
                className={i % 2 === 0 ? "bg-white" : "bg-[#F8F9FC]"}
              >
                <td className="px-4 py-3 text-gray-500">{c.id}</td>

                <td className="px-4 py-3 text-[#1A1A2E]">
                  {c.name}
                </td>

                <td className="px-4 py-3 text-gray-500">
                  {c.date}
                </td>

                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${PRIORITY_STYLES[c.priority]}`}
                  >
                    {c.priority}
                  </span>
                </td>

                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[c.status]}`}
                  >
                    {c.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
