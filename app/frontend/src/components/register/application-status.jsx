import { motion } from "framer-motion";

export default function ApplicationStatus({
  status = "pending",
  errorMessage = "", //ADMIN REJECTION MESSAGE
  onProceed,
  onRetry,
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className="mx-auto flex max-w-lg flex-col items-center px-6 py-10 text-center sm:py-20"
    >
      <h2 className="mt-5 text-2xl font-black tracking-tight text-[#1A1A2E] sm:text-3xl">
        {status === "approved" && "Registration Confirmed!"}
        {status === "pending" && "Under Review"}
        {status === "rejected" && "Registration Denied"}
      </h2>

      {status === "approved" && (
        <>
          <p className="mt-4 text-sm text-[#1A1A2E]/60">
            Your account has been successfully verified. Welcome to the community!
          </p>
          <button
            type="button"
            onClick={onProceed}
            className="mt-8 w-full rounded-2xl bg-[#2E3192] px-8 py-3.5 text-sm font-bold text-white shadow-lg transition-all duration-200 hover:scale-[1.02] hover:bg-[#1F2266] active:scale-95 sm:w-auto"
          >
            Proceed to Login
          </button>
        </>
      )}

      {status === "pending" && (
        <p className="mt-4 text-sm text-[#1A1A2E]/60">
          Your application is being reviewed by the HOA administration. This typically takes 1-2 business days.
        </p>
      )}

      {status === "rejected" && (
        <div className="mt-6 flex w-full flex-col items-center text-left">
          <div className="w-full rounded-2xl border border-rose-200 bg-rose-50 p-5">
            <p className="mt-1 text-sm text-rose-600">
              {errorMessage || "Your application could not be verified. Please review your submitted details and ensure your uploaded ID photo is clear and valid."}
            </p>
          </div>

          <div className="mt-6 w-full px-2">
            <h3 className="text-sm font-bold text-[#1A1A2E]">Steps to Re-register:</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-4 text-sm text-[#1A1A2E]/70">
              <li>Prepare a clear, unblurred photo of a valid government ID.</li>
              <li>Double-check that your inputted Block & Lot number matches your documents exactly.</li>
              <li>Submit a new application for administrative review.</li>
            </ol>
          </div>

          <button
            type="button"
            onClick={onRetry}
            className="mt-10 w-full rounded-2xl bg-[#2E3192] px-8 py-3.5 text-sm font-bold text-white shadow-lg transition-all duration-200 hover:scale-[1.02] hover:bg-[#1F2266] active:scale-95 sm:w-auto"
          >
            Start Re-registration
          </button>
        </div>
      )}
    </motion.div>
  );
}