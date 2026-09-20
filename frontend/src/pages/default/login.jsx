import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePageTitle } from "../../hooks/pageTitle";

export default function LoginPage() {
  usePageTitle("Login");
  const navigate = useNavigate();
  const [remember, setRemember] = useState(false);
  const [form, setForm] = useState({ email: "", password: "" });

  const handleSubmit = (e) => {
    e.preventDefault();
    // TODO: wire up to real auth
    console.log("login submit", { ...form, remember });
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center gap-24 bg-white px-6">
      {/* Login card */}
      <div className="w-full max-w-sm rounded-3xl bg-neutral-200 p-10">
        <h1 className="text-center text-3xl font-bold text-neutral-900">
          Login
        </h1>

        <form onSubmit={handleSubmit} className="mt-10 flex flex-col gap-5">
          <div>
            <label className="mb-1 block text-sm font-semibold text-neutral-800">
              Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-full border-none bg-neutral-500/80 px-4 py-2.5 text-sm text-white placeholder-neutral-200 outline-none transition-colors duration-200 focus:bg-neutral-600"
              placeholder=""
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold text-neutral-800">
              Password
            </label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-full border-none bg-neutral-500/80 px-4 py-2.5 text-sm text-white placeholder-neutral-200 outline-none transition-colors duration-200 focus:bg-neutral-600"
              placeholder=""
            />
          </div>

          <label className="flex items-center justify-center gap-2 text-sm text-neutral-800">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded accent-neutral-600"
            />
            Remember me
          </label>

          <button
            type="submit"
            className="mt-4 rounded-full bg-neutral-500 py-3 text-sm font-semibold text-white transition-all duration-200 hover:scale-[1.02] hover:bg-neutral-600 active:scale-95"
          >
            Submit
          </button>

          <button
            type="button"
            onClick={() => navigate("/register")}
            className="text-center text-sm text-blue-600 underline underline-offset-2 hover:text-blue-700"
          >
            No Account yet?
          </button>
        </form>
      </div>

      {/* Logo mark */}
      <div className="hidden aspect-square w-64 shrink-0 items-center justify-center rounded-full bg-neutral-500 text-2xl font-bold text-white lg:flex">
        Logo
      </div>
    </div>
  );
}