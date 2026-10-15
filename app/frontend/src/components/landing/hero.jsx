import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getDashboardPath } from "../../utils/navigation.js";

export default function Hero() {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <section className="relative flex min-h-[680px] items-center overflow-hidden border-b border-[#20215E]">
      {}
      <div
        className="absolute inset-0 scale-105 bg-cover bg-center blur-sm"
        style={{
          backgroundImage:
            "url('/assets/magallanes-village.jpg')",
        }}
      />

      {}
      <div className="absolute inset-0 bg-[#17184A]/70" />

      {}
      <div className="absolute inset-0 bg-gradient-to-br from-[#1F2266]/80 via-[#2E3192]/55 to-[#4B4FC4]/45" />

      {}
      <div className="pointer-events-none absolute -right-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-[#F5D000]/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 h-[28rem] w-[28rem] rounded-full bg-white/5 blur-3xl" />

      {}
      <div className="relative z-10 mx-auto w-full max-w-4xl px-6 pb-20 pt-36 text-center sm:pb-24 sm:pt-40">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#F5D000] sm:text-sm">
          Magallanes Village Association
        </p>

        <h1 className="mt-5 text-5xl font-black leading-none tracking-tight text-white sm:text-6xl md:text-7xl">
          HOAMS
        </h1>

        <p className="mt-4 text-sm font-medium uppercase tracking-[0.16em] text-white/70 sm:text-base">
          Homeowners Association Management System
        </p>

        <p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-white/80 sm:text-base">
          Stay informed, manage community concerns, and access important
          information through one centralized system for Magallanes Village.
        </p>

        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            onClick={() => navigate(user ? getDashboardPath(user) : "/login")}
            className="w-full rounded-md bg-[#F5D000] px-7 py-3.5 text-sm font-bold text-[#1A1A2E] shadow-lg transition-all hover:scale-[1.02] hover:bg-[#FFD91A] sm:w-auto"
          >
            Access Dashboard
          </button>

          { !user &&
          <button
            onClick={() => navigate("/register")}
            className="w-full rounded-md border border-white/30 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20 sm:w-auto"
          >
            Register Account
          </button>
          }

          { !user &&
          <button
            onClick={() => navigate("/registration-status")}
            className="w-full rounded-md border border-white/30 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20 sm:w-auto"
          >
            Registration Status
          </button>
          }
        </div>
      </div>
    </section>
  );
}
