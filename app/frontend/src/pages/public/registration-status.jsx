import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { usePageTitle } from "../../hooks/use-page-title.js";
import { checkApplicationStatus } from "../../api/registrations.js";
import AuthShell from "../../components/layout/auth-shell.jsx";
import Field from "../../components/ui/field.jsx";
import ApplicationStatus from "../../components/register/application-status.jsx";
import { isKnownStatus } from "../../utils/registration.js";

export default function RegistrationStatus() {
  usePageTitle("Check Status");
  const navigate = useNavigate();

  const [referenceNo, setReferenceNo] = useState("");
  const [isChecking, setIsChecking] = useState(false);
  const [statusResult, setStatusResult] = useState(null); // stores backend response object
  const [errorMessage, setErrorMessage] = useState("");

  const handleCheckStatus = async (e) => {
    e.preventDefault();
    const trimmedRef = referenceNo.trim();
    if (!trimmedRef) return;

    setIsChecking(true);
    setErrorMessage("");
    setStatusResult(null);

    try {
      const response = await checkApplicationStatus(trimmedRef);
      setStatusResult(response);
    } catch (err) {
      setErrorMessage(
        err.response?.data?.detail ||
          err.message ||
          "No application found matching this reference number. Please verify and try again."
      );
    } finally {
      setIsChecking(false);
    }
  };

  const resetSearch = () => {
    setStatusResult(null);
    setErrorMessage("");
    setReferenceNo("");
  };

  // Determine normalized status key from backend response
  const currentStatus = (statusResult?.status || "").toLowerCase();

  return (
    <AuthShell onBack={() => navigate("/")}>
      <div className="rounded-[2.5rem] border border-white/20 bg-white p-8 shadow-2xl shadow-black/20 sm:p-10">
        
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 h-12 w-auto">
            <img
              src="/assets/logo_1.png"
              alt="HOAMS Logo"
              className="h-full w-auto object-contain"
            />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-[#1A1A2E]">
            Application Status
          </h1>
          {!statusResult && (
            <p className="mt-2 text-sm text-[#1A1A2E]/60">
              Enter your reference number below to check the current status of your registration.
            </p>
          )}
        </div>

        <main>
          {!statusResult && (
            <form onSubmit={handleCheckStatus} className="flex flex-col gap-5">
              <Field
                className="w-full"
                label="Reference Number"
                placeholder="e.g. REG-2026-XXXXX"
                value={referenceNo}
                onChange={setReferenceNo}
              />

              {errorMessage && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-center text-xs font-medium text-rose-600">
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={!referenceNo.trim() || isChecking}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#2E3192] px-8 py-3.5 text-sm font-bold text-white shadow-lg transition-all duration-200 hover:scale-[1.02] hover:bg-[#1F2266] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
              >
                {isChecking ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white" />
                    Checking records...
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" />
                    Check Status
                  </>
                )}
              </button>
            </form>
          )}
          {statusResult &&
            (isKnownStatus(currentStatus) ? (
              <ApplicationStatus
                variant="lookup"
                status={currentStatus}
                errorMessage={statusResult.rejection_reason}
                onProceed={() => navigate("/login")}
                onRetry={() => navigate("/register")}
                onCheckAnother={resetSearch}
              />
            ) : (
              <div className="flex flex-col items-center gap-3">
                <p className="text-center text-sm text-[#1A1A2E]/70">
                  We couldn't determine the status of this application. Please try again later or contact the HOA office.
                </p>
                <button
                  type="button"
                  onClick={resetSearch}
                  className="text-sm font-bold text-gray-500 hover:text-gray-700"
                >
                  Check another application
                </button>
              </div>
            ))}
        </main>
      </div>
    </AuthShell>
  );
}
