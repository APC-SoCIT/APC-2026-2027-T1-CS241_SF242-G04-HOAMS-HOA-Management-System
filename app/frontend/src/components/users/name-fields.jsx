import { useId } from "react";

const INPUT =
  "w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-[#1A1A2E] outline-none transition focus:border-[#2E3192] focus:bg-white focus:ring-2 focus:ring-[#2E3192]/10";

const FIELDS = [
  { name: "fname", caption: "First Name", placeholder: "First name", required: true },
  { name: "mi", caption: "M.I.", placeholder: "M.I.", maxLength: 3 },
  { name: "lname", caption: "Last Name", placeholder: "Last name", required: true },
];

// value    -> object with fname / mi / lname
// onChange -> (fieldName, newValue)
export default function NameFields({ label, value, onChange }) {
  const labelId = useId();

  return (
    <div role="group" aria-labelledby={labelId}>
      <span
        id={labelId}
        className="mb-2 block text-xs font-semibold text-[#1A1A2E]"
      >
        {label}
      </span>

      <div className="grid grid-cols-[minmax(0,1fr)_90px_minmax(0,1fr)] gap-2">
        {FIELDS.map(({ name, caption, ...input }) => (
          <div key={name}>
            <input
              type="text"
              name={name}
              value={value[name]}
              onChange={(e) => onChange(name, e.target.value)}
              aria-label={caption}
              className={INPUT}
              {...input}
            />

            <p
              aria-hidden="true"
              className="mt-1.5 px-1 text-[10px] text-gray-400"
            >
              {caption}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
