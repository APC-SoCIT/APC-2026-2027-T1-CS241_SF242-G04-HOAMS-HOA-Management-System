import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import LoadingScreen from "./loading";
import ApplicationStatus from "./status";
import SiteHeader from "../../components/default/site-header";
import { usePageTitle } from "../../hooks/pageTitle";

const STEPS = ["Basic Info", "ID Validation", "Verification"];

/* ---------------- Step indicator ---------------- */

function StepIndicator({ current }) {
  return (
    <div className="flex max-w-full items-center gap-1.5 overflow-x-auto px-1 sm:gap-3">
      {STEPS.map((label, i) => (
        <div
          key={label}
          className="flex shrink-0 items-center gap-1.5 sm:gap-3"
        >
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-colors duration-300 sm:h-8 sm:w-8 sm:text-xs ${
                i < current
                  ? "bg-[#F5D000] text-[#1A1A2E]"
                  : i === current
                  ? "bg-[#2E3192] text-white"
                  : "bg-[#EEF0F7] text-gray-400"
              }`}
            >
              {i + 1}
            </div>

            <span
              className={`text-[11px] whitespace-nowrap transition-colors duration-300 sm:text-sm ${
                i <= current ? "text-[#1A1A2E]" : "text-gray-400"
              }`}
            >
              {label}
            </span>
          </div>

          {i < STEPS.length - 1 && (
            <div
              className={`h-px w-4 shrink-0 transition-colors duration-300 sm:w-10 ${
                i < current ? "bg-[#F5D000]" : "bg-[#D6D8E5]"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function RegisterHeader({ current }) {
  return (
    <SiteHeader logoImage="/public/assets/logo_1.png">
      <StepIndicator current={current} />
    </SiteHeader>
  );
}

/* ---------------- Shared field ---------------- */

function Field({
  label,
  value,
  onChange,
  className = "",
  type = "text",
}) {
  return (
    <div className={className}>
      {label && (
        <label className="mb-1 block text-xs font-medium text-gray-500">
          {label}
        </label>
      )}

      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-full bg-[#EEF0F7] px-4 py-2.5 text-sm text-[#1A1A2E] outline-none transition-colors duration-200 placeholder:text-gray-400 focus:bg-[#E4E7F2] focus:ring-2 focus:ring-[#2E3192]/10"
      />
    </div>
  );
}

/* ---------------- Step 1: Basic Info ---------------- */

function BasicInfoStep({ data, setData, onNext, onGoToLogin }) {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-12 px-5 py-10 sm:gap-16 sm:px-8 sm:py-14 md:px-10 md:py-16">
      {/* Personal Info */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[220px_1fr] md:gap-8">
        <div>
          <h2 className="text-2xl font-bold text-[#1A1A2E] sm:text-3xl">
            Personal Info
          </h2>

          <p className="mt-2 max-w-md text-sm leading-6 text-gray-500">
            Tell us a bit about yourself so we can set up your account.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <Field
              className="min-w-0 flex-1"
              label="First Name"
              value={data.firstName}
              onChange={(v) => setData({ ...data, firstName: v })}
            />

            <Field
              className="min-w-0 flex-1"
              label="Last Name"
              value={data.lastName}
              onChange={(v) => setData({ ...data, lastName: v })}
            />
          </div>

          <div className="flex flex-col gap-4 sm:flex-row">
            <Field
              className="w-full sm:w-28"
              label="M.I."
              value={data.middleInitial}
              onChange={(v) => setData({ ...data, middleInitial: v })}
            />

            <Field
              className="min-w-0 flex-1"
              label="Block & Lot No."
              value={data.blockLot}
              onChange={(v) => setData({ ...data, blockLot: v })}
            />
          </div>
        </div>
      </div>

      {/* Contact Info */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[220px_1fr] md:gap-8">
        <div>
          <h2 className="text-2xl font-bold text-[#1A1A2E] sm:text-3xl">
            Contact Info
          </h2>

          <p className="mt-2 max-w-md text-sm leading-6 text-gray-500">
            We'll use this to send updates and verify your account.
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row">
          <Field
            className="min-w-0 flex-1"
            type="email"
            label="Email"
            value={data.email}
            onChange={(v) => setData({ ...data, email: v })}
          />

          <Field
            className="min-w-0 flex-1"
            type="tel"
            label="Phone Number"
            value={data.phone}
            onChange={(v) => setData({ ...data, phone: v })}
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-end sm:gap-6">
        <button
          type="button"
          onClick={onGoToLogin}
          className="text-center text-sm text-[#2E3192] underline underline-offset-2 transition-colors hover:text-[#252878]"
        >
          Already have an account?
        </button>

        <button
          type="button"
          onClick={onNext}
          className="w-full rounded-full border border-[#2E3192] px-8 py-2.5 text-sm text-[#2E3192] transition-all duration-200 hover:scale-105 hover:bg-[#2E3192] hover:text-white active:scale-95 sm:w-auto"
        >
          Next
        </button>
      </div>
    </div>
  );
}

/* ---------------- Step 2: ID Validation ---------------- */

function IDValidationStep({ data, setData, onNext, onBack }) {
  const handleFile = (e) => {
    const file = e.target.files?.[0];

    if (file) {
      setData({ ...data, idFile: file });
    }
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-5 py-10 text-center sm:px-6 sm:py-14 md:py-16">
      <h2 className="text-2xl font-bold text-[#1A1A2E] sm:text-3xl">
        ID Verification
      </h2>

      <p className="mt-2 max-w-md text-sm leading-6 text-gray-500">
        Upload a clear photo of a valid government ID for verification.
      </p>

      <label className="mt-7 w-full cursor-pointer self-start sm:mt-8">
        <span className="inline-block rounded-full bg-[#EEF0F7] px-6 py-2.5 text-sm text-[#1A1A2E] transition-colors duration-200 hover:bg-[#E4E7F2]">
          Attach
        </span>

        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFile}
        />
      </label>

      <div className="mt-5 flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl bg-[#EEF0F7] sm:mt-6">
        {data.idFile ? (
          <img
            src={URL.createObjectURL(data.idFile)}
            alt="ID preview"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="px-4 text-sm text-gray-400">
            No file attached yet
          </span>
        )}
      </div>

      <div className="mt-7 flex w-full flex-col-reverse gap-3 sm:mt-8 sm:flex-row sm:items-center sm:justify-between sm:gap-0">
        <button
          type="button"
          onClick={onBack}
          className="w-full rounded-full border border-black-100 px-6 py-2.5 text-sm text-gray-500 transition-colors hover:bg-gray-50 hover:text-[#1A1A2E] sm:w-auto"
        >
          Back
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={!data.idFile}
          className="w-full rounded-full border border-[#2E3192] px-8 py-2.5 text-sm text-[#2E3192] transition-all duration-200 hover:scale-105 hover:bg-[#2E3192] hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:scale-100 disabled:hover:bg-transparent disabled:hover:text-[#2E3192] sm:w-auto"
        >
          Submit
        </button>
      </div>
    </div>
  );
}

/* ---------------- Step 3: Verification / status ---------------- */

function VerificationStep({ onProceed }) {
  const [submitting, setSubmitting] = useState(true);
  const [submittedAt] = useState(() => new Date());

  const [status, setStatus] = useState("pending");

  useEffect(() => {
    const timer = setTimeout(() => setSubmitting(false), 1500);

    return () => clearTimeout(timer);
  }, []);

  const handleCheckStatus = () => {
    console.log("Checking status... (wire this up to your backend)");
  };

  if (submitting) {
    return (
      <LoadingScreen
        message="Submitting your registration..."
        subMessage="Hang tight while we send your details for review."
      />
    );
  }

  return (
    <ApplicationStatus
      submittedAt={submittedAt}
      status={status}
      onCheckStatus={handleCheckStatus}
      onProceed={onProceed}
    />
  );
}

/* ---------------- Flow controller ---------------- */

export default function RegisterFlow() {
  usePageTitle("Register");

  const navigate = useNavigate();

  const [step, setStep] = useState(0);

  const [data, setData] = useState({
    firstName: "",
    lastName: "",
    middleInitial: "",
    blockLot: "",
    email: "",
    phone: "",
    idFile: null,
  });

  return (
    <div className="min-h-screen w-full bg-white">
      <RegisterHeader current={step} />

      <main className="pt-28 sm:pt-32 md:pt-36">
        {step === 0 && (
          <BasicInfoStep
            data={data}
            setData={setData}
            onNext={() => setStep(1)}
            onGoToLogin={() => navigate("/login")}
          />
        )}

        {step === 1 && (
          <IDValidationStep
            data={data}
            setData={setData}
            onNext={() => setStep(2)}
            onBack={() => setStep(0)}
          />
        )}

        {step === 2 && (
          <VerificationStep
            onProceed={() => navigate("/login")}
          />
        )}
      </main>
    </div>
  );
}