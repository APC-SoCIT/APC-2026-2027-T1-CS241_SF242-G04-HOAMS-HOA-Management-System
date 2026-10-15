import { Trash2, Pencil, Eye } from "lucide-react";
import Avatar from "../ui/avatar.jsx";
import RoleBadge from "../ui/role-badge.jsx";
import TableSkeleton from "../ui/table-skeleton.jsx";
import { getNormalizedDate } from "../../utils/date.js";
import { getFullName } from "../../utils/person.js";

const COLUMNS = [
  "RESIDENT NAME",
  "EMAIL ADDRESS",
  "UNIT NO.",
  "ADDRESS",
  "DATE REGISTERED",
  "PHONE",
  "ROLE",
  "ACTION",
];

export default function ResidentsTable({
  rows,
  activeTab,
  loading,
  selected,
  allSelected,
  toggleAll,
  toggleOne,
  onReview,
  onEdit,
  onDelete,
}) {
  return (
    <div className="overflow-x-auto rounded-2xl">
      <table className="w-full min-w-[1100px] border-collapse text-left text-sm">
        <thead>
          <tr className="bg-[#2E3192] text-xs uppercase tracking-wide text-white">
            <th className="w-10 px-5 py-3">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleAll}
                className="h-4 w-4 rounded accent-[#F5D000]"
              />
            </th>

            {COLUMNS.map((column) => (
              <th key={column} className="px-3 py-3 font-medium">
                {column}
              </th>
            ))}
          </tr>
        </thead>

        {loading ? (
          <TableSkeleton columnsCount={9} rowsCount={5} />
        ) : (
          <tbody>
            {rows.map((resident, i) => {
              const isSelected = selected.includes(resident.id);

              return (
                <tr
                  key={resident.id}
                  className={`transition-colors ${
                    isSelected
                      ? "bg-[#E4E7F2]"
                      : i % 2 === 0
                      ? "bg-white"
                      : "bg-[#F8F9FC]"
                  }`}
                >
                  <td className="px-5 py-3.5">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleOne(resident.id)}
                      className="h-4 w-4 rounded accent-[#2E3192]"
                    />
                  </td>

                  <td className="px-3 py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar person={resident} colorIndex={i} />

                      <div className="min-w-0">
                        <span className="block whitespace-nowrap font-medium text-[#1A1A2E]">
                          {getFullName(resident)}
                        </span>

                        <span className="text-[10px] text-gray-400">
                          {resident.first_name} {resident.middle_initial}{" "}
                          {resident.last_name}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="whitespace-nowrap px-3 py-3.5 text-gray-500">
                    {resident.email}
                  </td>

                  <td className="px-3 py-3.5 text-gray-500">
                    {resident.unit?.block_and_lot}
                  </td>

                  <td className="whitespace-nowrap px-3 py-3.5 text-gray-500">
                    {resident.unit?.address}
                  </td>

                  <td className="whitespace-nowrap px-3 py-3.5 text-gray-500">
                    {getNormalizedDate(
                      activeTab === "residents"
                        ? resident.created_at
                        : resident.submitted_at
                    )}
                  </td>

                  <td className="whitespace-nowrap px-3 py-3.5 text-gray-500">
                    {resident.phone}
                  </td>

                  <td className="px-3 py-3.5">
                    <div className="flex flex-col gap-1">
                      {activeTab === "residents" ? (
                        Array.isArray(resident.roles) &&
                        resident.roles.length > 0 ? (
                          resident.roles.map((role, idx) => (
                            <RoleBadge key={idx} role={role} />
                          ))
                        ) : (
                          <RoleBadge role="resident" />
                        )
                      ) : (
                        <RoleBadge role="resident" />
                      )}
                    </div>
                  </td>

                  <td className="px-3 py-3.5">
                    {activeTab === "pending" ? (
                      <button
                        type="button"
                        onClick={() => onReview(resident)}
                        className="flex items-center gap-1.5 rounded-full bg-[#2E3192] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#252878]"
                      >
                        <Eye size={14} strokeWidth={2} />
                        Review
                      </button>
                    ) : (
                      <div className="flex items-center gap-3 text-gray-400">
                        <button
                          type="button"
                          aria-label="Delete"
                          onClick={() => onDelete(resident)}
                          className="transition-colors hover:text-rose-600"
                        >
                          <Trash2 size={16} strokeWidth={1.75} />
                        </button>

                        <button
                          type="button"
                          aria-label="Edit"
                          onClick={() => onEdit(resident)}
                          className="transition-colors hover:text-[#2E3192]"
                        >
                          <Pencil size={16} strokeWidth={1.75} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        )}
      </table>
    </div>
  );
}
