import { ArrowLeft } from "lucide-react";

/* ---------------- Auth shell ----------------
 * Shared by login, register and registration-status.
 * onBack             -> "Back to Home" handler (pages keep their own navigate)
 * onKeyDown          -> register's Enter-key handler, attached to the root div
 * maxWidthClassName  -> "max-w-md" (login/status) or "max-w-4xl" (register)
 * The white card itself stays in each page (its padding differs: sm:p-10 / sm:p-12).
 */
export default function AuthShell({
  children,
  onBack,
  onKeyDown,
  maxWidthClassName = "max-w-md",
}) {
  return (
    <div
      onKeyDown={onKeyDown}
      className="relative flex min-h-screen w-full items-center justify-center overflow-hidden px-6 py-12"
    >
      {/* Background Image */}
      <div
        className="absolute inset-0 scale-105 bg-cover bg-center blur-sm"
        style={{
          backgroundImage: "url('/assets/magallanes-village.jpg')",
        }}
      />

      {/* Overlays */}
      <div className="absolute inset-0 bg-[#17184A]/70" />
      <div className="absolute inset-0 bg-gradient-to-br from-[#1F2266]/70 via-[#2E3192]/50 to-[#4B4FC4]/40" />

      {/* Decorative Glows */}
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#F5D000]/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-white/5 blur-3xl" />

      {/* Back Button */}
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="absolute left-4 top-4 z-20 flex items-center gap-1.5 rounded-full border border-white/20 bg-[#1A1A2E]/40 px-3.5 py-1.5 text-[11px] font-bold text-white shadow-sm backdrop-blur-md transition-all hover:bg-[#1A1A2E]/60 sm:left-6 sm:top-6 sm:gap-2 sm:rounded-xl sm:bg-white/10 sm:px-4 sm:py-2 sm:text-xs sm:hover:bg-white/20"
        >
          <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          Back to Home
        </button>
      )}

      <div className={`relative z-10 mx-auto w-full ${maxWidthClassName}`}>
        {children}
      </div>
    </div>
  );
}
