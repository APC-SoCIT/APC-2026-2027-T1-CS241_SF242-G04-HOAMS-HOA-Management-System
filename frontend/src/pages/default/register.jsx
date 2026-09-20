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
    <div className="flex items-center gap-3">
      {STEPS.map((label, i) => (
        <div key={label} className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition-colors duration-300 ${
                i <= current
                  ? "bg-neutral-800 text-white"
                  : "bg-neutral-200 text-neutral-400"
              }`}
            >
              {i + 1}
            </div>
            <span
              className={`text-sm transition-colors duration-300 ${
                i <= current ? "text-neutral-900" : "text-neutral-400"
              }`}
            >
              {label}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div
              className={`h-px w-10 transition-colors duration-300 ${
                i < current ? "bg-neutral-800" : "bg-neutral-300"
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
    <SiteHeader>
      <StepIndicator current={current} />
    </SiteHeader>
  );
}

/* ---------------- Shared field ---------------- */

function Field({ label, value, onChange, className = "", type = "text" }) {
  return (
    <div className={className}>
      {label && (
        <label className="mb-1 block text-xs font-medium text-neutral-500">
          {label}
        </label>
      )}
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-full bg-neutral-200 px-4 py-2.5 text-sm text-neutral-800 outline-none transition-colors duration-200 focus:bg-neutral-300"
      />
    </div>
  );
}

/* ---------------- Step 1: Basic Info ---------------- */

function BasicInfoStep({ data, setData, onNext, onGoToLogin }) {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-16 px-10 py-16">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-[220px_1fr]">
        <div>
          <h2 className="text-3xl font-bold text-neutral-900">
            Personal Info
          </h2>
          <p className="mt-2 text-sm text-neutral-500">
            Tell us a bit about yourself so we can set up your account.
          </p>
        </div>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <Field
              className="flex-1"
              label="First Name"
              value={data.firstName}
              onChange={(v) => setData({ ...data, firstName: v })}
            />
            <Field
              className="flex-1"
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
              className="flex-1"
              label="Block & Lot No."
              value={data.blockLot}
              onChange={(v) => setData({ ...data, blockLot: v })}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-[220px_1fr]">
        <div>
          <h2 className="text-3xl font-bold text-neutral-900">
            Contact Info
          </h2>
          <p className="mt-2 text-sm text-neutral-500">
            We'll use this to send updates and verify your account.
          </p>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row">
          <Field
            className="flex-1"
            type="email"
            label="Email"
            value={data.email}
            onChange={(v) => setData({ ...data, email: v })}
          />
          <Field
            className="flex-1"
            type="tel"
            label="Phone Number"
            value={data.phone}
            onChange={(v) => setData({ ...data, phone: v })}
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-6">
        <button
          onClick={onGoToLogin}
          className="text-sm text-blue-600 underline underline-offset-2 hover:text-blue-700"
        >
          Already have an account?
        </button>
        <button
          onClick={onNext}
          className="rounded-full border border-neutral-900 px-8 py-2.5 text-sm text-neutral-900 transition-all duration-200 hover:scale-105 hover:bg-neutral-900 hover:text-white active:scale-95"
        >
          Next
        </button>
      </div>
    </div>
  );
}

/* ---------------- Step 2: ID Validation ---------------- */

function IDValidationStep({ data, setData, onNext }) {
  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (file) setData({ ...data, idFile: file });
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-6 py-16 text-center">
      <h2 className="text-3xl font-bold text-neutral-900">ID Verification</h2>
      <p className="mt-2 text-sm text-neutral-500">
        Upload a clear photo of a valid government ID for verification.
      </p>

      <label className="mt-8 w-full cursor-pointer self-start">
        <span className="inline-block rounded-full bg-neutral-200 px-6 py-2.5 text-sm text-neutral-800 transition-colors duration-200 hover:bg-neutral-300">
          Attach
        </span>
        <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
      </label>

      <div className="mt-6 flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-2xl bg-neutral-200">
        {data.idFile ? (
          <img
            src={URL.createObjectURL(data.idFile)}
            alt="ID preview"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-sm text-neutral-400">
            No file attached yet
          </span>
        )}
      </div>

      <button
        onClick={onNext}
        disabled={!data.idFile}
        className="mt-8 self-end rounded-full border border-neutral-900 px-8 py-2.5 text-sm text-neutral-900 transition-all duration-200 hover:scale-105 hover:bg-neutral-900 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:scale-100 disabled:hover:bg-transparent disabled:hover:text-neutral-900"
      >
        Submit
      </button>
    </div>
  );
}

/* ---------------- Step 3: Verification / status ---------------- */

function VerificationStep({ onProceed }) {
  // Brief spinner just to confirm the submission went through — the real
  // wait is tracked by ApplicationStatus below against submittedAt.
  const [submitting, setSubmitting] = useState(true);
  const [submittedAt] = useState(() => new Date());

  // Demo-only status. Swap this for a real value from your backend
  // (fetched on mount, or polled via onCheckStatus below).
  const [status, setStatus] = useState("pending");

  useEffect(() => {
    const timer = setTimeout(() => setSubmitting(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  const handleCheckStatus = () => {
    // TODO: replace with a real API call, e.g.:
    // const res = await fetch(`/api/applications/${id}/status`);
    // setStatus(res.status);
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
        />
      )}

      {step === 2 && (
        <VerificationStep onProceed={() => navigate("/login")} />
      )}
    </div>
  );
}