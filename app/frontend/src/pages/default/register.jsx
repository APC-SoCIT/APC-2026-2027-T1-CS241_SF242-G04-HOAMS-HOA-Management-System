import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePageTitle } from "../../hooks/pageTitle";
import AuthShell from "../../components/layout/auth-shell.jsx";
import RegisterHeader from "../../components/register/register-header.jsx";
import BasicInfoStep from "../../components/register/basic-info-step.jsx";
import PasswordStep from "../../components/register/password-step.jsx";
import IDValidationStep from "../../components/register/id-validation-step.jsx";
import VerificationStep from "../../components/register/verification-step.jsx";

/* ---------------- Flow controller ---------------- */

export default function RegisterFlow() {
  usePageTitle("Register");
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [isPasswordLocked, setIsPasswordLocked] = useState(false);
  const [data, setData] = useState({
    firstName: "",
    lastName: "",
    middleInitial: "",
    unitId: null, // Stores Property PK
    blockLot: "", // Displays human-readable Block and Lot
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    idFile: null,
  });

  const handleEnterKey = (e) => {
    if (e.key !== "Enter") return;

    if (e.target.closest("[data-dropdown-field]")) return;

    e.preventDefault();

    if (step === 0) {
      if (data.firstName && data.lastName && data.unitId && data.email) {
        setStep(1);
      }
    } else if (step === 1) {
      const isPasswordValid = data.password && data.password === data.confirmPassword;
      if (isPasswordValid) setStep(2);
    } else if (step === 2) {
      if (data.idFile) setStep(3);
    }
  };

  return (
    <AuthShell
      onKeyDown={handleEnterKey}
      onBack={() => navigate("/")}
      maxWidthClassName="max-w-4xl"
    >
      <div className="rounded-[2.5rem] border border-white/20 bg-white p-8 shadow-2xl shadow-black/20 sm:p-12">
        <RegisterHeader current={step} />

        <main>
          {step === 0 && (
            <BasicInfoStep
              data={data}
              setData={setData}
              onNext={() => setStep(1)}
              onGoToLogin={() => navigate("/login")}
              onGoToCheckStatus={() => navigate("/registration-status")}
            />
          )}

          {step === 1 && (
            <PasswordStep
              data={data}
              setData={setData}
              onNext={() => setStep(2)}
              onBack={() => setStep(0)}
              isPasswordLocked={isPasswordLocked}
            />
          )}

          {step === 2 && (
            <IDValidationStep
              data={data}
              setData={setData}
              onNext={() => setStep(3)}
              onBack={() => setStep(1)}
            />
          )}

          {step === 3 && (
            <VerificationStep
              data={data}
              onProceedToDashboard={() => navigate("/resident-dashboard")}
              onRetryRegistration={() => {
                setIsPasswordLocked(true);
                setStep(0);
              }}
            />
          )}
        </main>
      </div>
    </AuthShell>
  );
}