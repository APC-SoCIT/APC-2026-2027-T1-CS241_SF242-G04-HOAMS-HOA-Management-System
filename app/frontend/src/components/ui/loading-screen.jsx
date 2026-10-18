import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useInteractionLock } from "../../hooks/use-interaction-lock.js";

/* Spinner + message. Layout-neutral: sits inside a card or inside the overlay below. */
export function LoadingIndicator({
  message = "Loading...",
  subMessage,
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-32 text-center">
      <div className="relative h-16 w-16">
        <div className="absolute inset-0 rounded-full border-4 border-neutral-200" />
        <div className="absolute inset-0 animate-spin rounded-full border-4 border-neutral-900 border-t-transparent" />
      </div>

      <p className="mt-6 text-lg font-medium text-neutral-900">{message}</p>
      {subMessage && (
        <p className="mt-2 max-w-sm text-sm text-neutral-500">{subMessage}</p>
      )}
    </div>
  );
}

/* ---------------- Loading screen ----------------
 * A blocking overlay on top of the page the person is already on, not a page of its own.
 * While it is mounted, the app underneath is inert (pointer, keyboard, scroll).
 * Render it conditionally:  {isLoading && <LoadingScreen />}
 */
export default function LoadingScreen({
  message = "Loading...",
  subMessage,
}) {
  const overlayRef = useRef(null);

  useInteractionLock();

  // Pull focus into the overlay so keystrokes have nowhere else to go
  useEffect(() => {
    overlayRef.current?.focus();
  }, []);

  // Nothing inside is focusable, so Tab must not carry focus out of the overlay
  const trapTab = (e) => {
    if (e.key === "Tab") e.preventDefault();
  };

  return createPortal(
    <div
      ref={overlayRef}
      tabIndex={-1}
      onKeyDown={trapTab}
      role="alertdialog"
      aria-modal="true"
      aria-busy="true"
      aria-label={message}
      className="fixed inset-0 z-[300] flex cursor-wait items-center justify-center bg-white/60 outline-none backdrop-blur-sm"
    >
      <LoadingIndicator message={message} subMessage={subMessage} />
    </div>,
    document.body
  );
}
