import { useState, useEffect, useRef, useCallback } from "react";
import { Copy, Check } from "lucide-react";
import { LoadingIndicator } from "../ui/loading-screen.jsx";
import ApplicationStatus from "./application-status.jsx";
import { submitApplication } from "../../api/registrations.js";

export default function VerificationStep({ data, onProceedToDashboard, onRetryRegistration }) {
  const [verifying, setVerifying] = useState(true);
  const [status, setStatus] = useState("pending");
  const [referenceNo, setReferenceNo] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [error, setError] = useState("");
  const startedRef = useRef(false);
  const [copied, setCopied] = useState(false);
  
  const submit = useCallback(async () => {
    setVerifying(true);
    setError("");
    setErrorMessage("");

    try {
      const formData = new FormData();
      formData.append("first_name", data.firstName);
      formData.append("last_name", data.lastName);
      formData.append("middle_initial", data.middleInitial || "");
      formData.append("email", data.email);
      formData.append("password", data.password);
      formData.append("phone", data.phone || "");
      formData.append("unit", data.unitId); // Submits unit Primary Key (PK)

      if (data.idFile) {
        formData.append("id_document", data.idFile);
      }

      const response = await submitApplication(formData);
      setStatus(response?.status || "pending");
      setReferenceNo(response?.reference_no || "");
    } catch (err) {
      if (!err.response || err.response.status >= 500) {
        setError("We couldn't submit your application. Please check your connection and try again.");
      } else {
        setStatus("rejected");
        setErrorMessage(
          err.response?.data?.detail ||
            err.message ||
            "An application for this email is already pending review."
        );
      }
    } finally {
      setVerifying(false);
    }
  }, [data]);

  useEffect(() => {
    if (startedRef.current) return; // StrictMode runs effects twice in dev
    startedRef.current = true;
    submit();
  }, [submit]);

  const handleCopyReference = () => {
    if (referenceNo) {
      navigator.clipboard.writeText(referenceNo);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (verifying) {
    return (
      <div className="py-12">
        <LoadingIndicator
          message="Submitting your registration..."
          subMessage="Hang tight while we send your details for review."
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center py-12 text-center">
        <h2 className="text-xl font-bold text-[#1A1A2E]">Submission Failed</h2>
        <p className="mt-2 max-w-sm text-sm text-[#1A1A2E]/60">{error}</p>
        <button
          type="button"
          onClick={onRetryRegistration}
          className="mt-8 rounded-2xl bg-[#2E3192] px-8 py-3.5 text-sm font-bold text-white shadow-lg transition-all duration-200 hover:scale-[1.02] hover:bg-[#1F2266] active:scale-95"
        >
          Start Re-registration
        </button>
      </div>
    );
  }

  return (
    <div className="-my-6 flex flex-col gap-6">
      {/* Reference Number Banner */}
      {referenceNo && (
        <div className="rounded-2xl border border-[#2E3192]/20 bg-[#2E3192]/5 p-5 text-center shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-[#2E3192]">
            Application Reference Number
          </span>
          <div className="mt-2 flex items-center justify-center gap-3">
            <span className="text-2xl font-black tracking-widest text-[#1A1A2E]">
              {referenceNo}
            </span>
            <button
              type="button"
              onClick={handleCopyReference}
              className="flex items-center gap-1.5 rounded-xl border border-[#2E3192]/20 bg-white px-3 py-1.5 text-xs font-bold text-[#2E3192] shadow-sm transition-all hover:bg-gray-50 active:scale-95"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-600">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <p className="mt-2 text-xs text-[#1A1A2E]/60">
            Please save this reference number to check your registration status later.
          </p>
        </div>
      )}

      <ApplicationStatus
        status={status}
        referenceNo={referenceNo}
        errorMessage={errorMessage}
        onProceed={onProceedToDashboard}
        onRetry={onRetryRegistration}
      />
    </div>
  );
}