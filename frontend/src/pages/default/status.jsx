import { useState, useEffect } from "react";

const REVIEW_WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours

function formatDuration(ms) {
  if (ms <= 0) return "0h 0m 0s";
  const totalSeconds = Math.floor(ms / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${h}h ${m}m ${s}s`;
}

function formatClock(date) {
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function ApplicationStatus({
  submittedAt,
  status = "pending",
  onCheckStatus,
  onProceed,
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (status !== "pending") return;
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, [status]);

  const elapsedMs = now - submittedAt;
  const remainingMs = Math.max(REVIEW_WINDOW_MS - elapsedMs, 0);
  const progress = Math.min((elapsedMs / REVIEW_WINDOW_MS) * 100, 100);
  const overdue = elapsedMs > REVIEW_WINDOW_MS;

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-6 py-20 text-center">

      <h2 className="mt-5 text-3xl font-bold text-neutral-900">
        {status === "pending" && "Your application is being reviewed"}
        {status === "approved" && "You're all set!"}
        {status === "rejected" && "We couldn't approve your application"}
      </h2>

      <p className="mt-2 text-sm text-neutral-500">
        Submitted {formatClock(submittedAt)} — reviews are usually completed
        within 24 hours.
      </p>

      {status === "pending" && (
        <div className="mt-8 w-full">
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-neutral-200">
            <div
              className="h-full rounded-full bg-neutral-800 transition-all duration-1000 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>

          <p className="mt-3 text-sm text-neutral-600">
            {overdue ? (
              <>Taking a bit longer than usual — thanks for your patience.</>
            ) : (
              <>
                <span className="font-semibold text-neutral-900">
                  {formatDuration(remainingMs)}
                </span>{" "}
                remaining in the review window
              </>
            )}
          </p>

          <button
            onClick={onCheckStatus}
            className="mt-8 rounded-full border border-neutral-300 px-6 py-2 text-sm text-neutral-700 transition-all duration-200 hover:bg-neutral-900 hover:text-white"
          >
            Check status again
          </button>
        </div>
      )}

      {status === "approved" && (
        <button
          onClick={onProceed}
          className="mt-10 rounded-full border border-neutral-900 px-8 py-2.5 text-sm text-neutral-900 transition-all duration-200 hover:scale-105 hover:bg-neutral-900 hover:text-white active:scale-95"
        >
          Proceed to Login
        </button>
      )}

      {status === "rejected" && (
        <button
          onClick={onProceed}
          className="mt-10 rounded-full border border-neutral-900 px-8 py-2.5 text-sm text-neutral-900 transition-all duration-200 hover:scale-105 hover:bg-neutral-900 hover:text-white active:scale-95"
        >
          Contact Support
        </button>
      )}
    </div>
  );
}