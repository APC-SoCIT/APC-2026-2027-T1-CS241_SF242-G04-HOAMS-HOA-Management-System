import { motion, AnimatePresence } from "framer-motion";

/* ---------------- Modal ----------------
 * Defaults match the admin-list modals (z-50, bg-black/40, y: 10, scale: 0.98).
 * userAd-list modals pass their own values:
 *   backdropClassName="z-[100] bg-black/40"
 *   offsetY={20} scale={0.97} transition={{ duration: 0.2, ease: "easeOut" }}
 *   onBackdropMouseDown={onClose}   // click-outside-to-close
 *
 * `open` defaults to true so a parent that already mounts/unmounts the modal
 * can omit it. When `open` is toggled instead, children are still evaluated
 * by the parent, so guard them (e.g. {item && (...)}) if they read `item`.
 */
export default function Modal({
  open = true,
  onBackdropMouseDown,
  backdropClassName = "z-50 bg-black/40",
  className = "",
  offsetY = 10,
  scale = 0.98,
  transition = { duration: 0.2 },
  children,
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={onBackdropMouseDown}
          className={`fixed inset-0 flex items-center justify-center p-4 backdrop-blur-sm ${backdropClassName}`}
        >
          <motion.div
            initial={{ opacity: 0, y: offsetY, scale }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: offsetY, scale }}
            transition={transition}
            onMouseDown={
              onBackdropMouseDown ? (e) => e.stopPropagation() : undefined
            }
            className={`w-full rounded-3xl bg-white shadow-2xl ${className}`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
