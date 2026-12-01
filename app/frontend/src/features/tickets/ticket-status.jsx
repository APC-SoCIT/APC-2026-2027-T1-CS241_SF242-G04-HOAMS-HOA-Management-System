import { CircleDot } from "lucide-react";

import {
  PRIORITY_LABELS,
  PRIORITY_STYLES,
  STATUS_ICONS,
  STATUS_LABELS,
  STATUS_STYLES,
} from "./ticket-meta";

/* Presentational ticket badges/icons, shared by resident + admin screens. */

export function StatusBadge({ status, label }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.new;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${style}`}>
      {label || STATUS_LABELS[status] || status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  if (!priority) return null;
  const style = PRIORITY_STYLES[priority] || "bg-gray-100 text-gray-700";
  const label = PRIORITY_LABELS[priority] || priority;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${style}`}>
      {label}
    </span>
  );
}

export function StatusIcon({ status, size = 64, className = "" }) {
  const Icon = STATUS_ICONS[status] || CircleDot;
  return <Icon size={size} strokeWidth={2} className={className} aria-hidden="true" />;
}

// Small filled grey circle with a white "!"; only for high priority.
export function HighPriorityMarker() {
  return (
    <span
      aria-label="High priority"
      title="High priority"
      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gray-400 text-xs font-bold text-white"
    >
      !
    </span>
  );
}
