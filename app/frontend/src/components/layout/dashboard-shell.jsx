import { motion } from "framer-motion";

/* ---------------- Dashboard shell ----------------
 * sidebar -> the page's own <Sidebar ... /> element (each role has a different one)
 * sticky  -> admin-list's wrapper had an extra "sticky" class; keep it opt-in
 */
export default function DashboardShell({ sidebar, sticky = false, children }) {
  return (
    <div
      className="min-h-screen w-full bg-cover bg-center bg-fixed p-3 sm:p-4"
      style={{
        backgroundImage:
          "linear-gradient(rgba(23, 24, 74, 0.72), rgba(23, 24, 74, 0.72)), url('/assets/magallanes-village.jpg')",
      }}
    >
      <div
        className={
          sticky ? "sticky flex gap-3 sm:gap-4" : "flex gap-3 sm:gap-4"
        }
      >
        {sidebar}

        <motion.main
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.25,
            ease: "easeOut",
          }}
          className="flex min-w-0 flex-1 flex-col gap-4 pb-24 sm:gap-6 md:pb-0"
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}
