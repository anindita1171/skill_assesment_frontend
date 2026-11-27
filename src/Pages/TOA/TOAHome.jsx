import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const TOAHome = () => {
  const [screen, setScreen] = useState("choose");
  const [form, setForm] = useState({ username: "", email: "", mobile: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const navigate = useNavigate();
  const input = "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";
  const change = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    if (screen === "forgot") {
      try {
        const response = await fetch("/api/toa/auth/assessor/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ email: form.email.trim() }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.success) throw new Error(data.message || "Unable to request password reset.");
        setNotice(data.message || "If an account exists for that email, password reset instructions will be sent.");
      } catch (err) {
        setError(err.message || "Unable to connect to the TOA server.");
      } finally {
        setBusy(false);
      }
      return;
    }
    const admin = screen === "admin";
    const register = screen === "register";
    const url = admin
      ? "/api/toa/admin/login"
      : register
        ? "/api/toa/auth/assessor/register"
        : "/api/toa/auth/assessor/login";
    const body = admin
      ? { username: form.username.trim(), password: form.password }
      : { email: form.email.trim(), mobile: form.mobile.trim(), password: form.password };

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(body),
      });
      const responseText = await response.text();
      let data;
      try {
        data = JSON.parse(responseText);
      } catch {
        console.error("Non-JSON TOA API response:", { url, status: response.status, response: responseText.slice(0, 300) });
        throw new Error(`The API returned an invalid response (HTTP ${response.status}). Check that the backend and Vite proxy are running.`);
      }
      if (!response.ok || !data.success) throw new Error(data.message || "Unable to continue.");
      if (!data.token) throw new Error("The server did not return a login token.");

      if (admin) {
        localStorage.setItem("toa_admin_token", data.token);
        localStorage.setItem("toa_admin_user", JSON.stringify(data.user || { username: form.username.trim(), role: "ADMIN" }));
        navigate("/toa/admin-dashboard");
      } else {
        localStorage.setItem("toa_assessor_token", data.token);
        localStorage.setItem("toa_assessor_user", JSON.stringify(data.assessor || {}));
        navigate("/toa/tp-dashboard");
      }
    } catch (err) {
      console.error("TOA authentication error:", err);
      setError(err.message || "Unable to connect to the TOA server. Ensure the backend is running.");
    } finally {
      setBusy(false);
    }
  };

  const reset = (next) => {
    setScreen(next);
    setError("");
    setNotice("");
    setForm({ username: "", email: "", mobile: "", password: "" });
  };

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10 md:py-16">
      <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/70">
        <header className="bg-gradient-to-r from-slate-950 via-indigo-950 to-indigo-800 px-6 py-9 text-white md:px-10">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-2xl">TOA</div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-indigo-200">RailTel · Assessment Operations</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">TOA Portal</h1>
            <p className="mt-3 text-sm text-indigo-100 md:text-base">Assessor onboarding, approval, examination and certification</p>
          </div>
        </header>

        <main className="p-6 md:p-10">
          {screen === "choose" ? (
            <div className="mx-auto max-w-3xl">
              <div className="mb-8 text-center">
                <h2 className="text-2xl font-bold text-slate-900">Welcome back</h2>
                <p className="mt-2 text-sm text-slate-500">Choose your secure sign-in portal.</p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <button type="button" onClick={() => reset("assessor")} className="group rounded-2xl border border-slate-200 p-6 text-left transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 transition group-hover:bg-indigo-100"><svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></span>
                  <h3 className="mt-5 text-lg font-bold text-slate-900">Assessor Login</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">Manage your profile and documents, track approval, view assigned batches and access certificates.</p>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700">Continue to assessor login <span aria-hidden="true">→</span></span>
                </button>
                <button type="button" onClick={() => reset("admin")} className="group rounded-2xl border border-slate-200 p-6 text-left transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition group-hover:bg-emerald-100"><svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3 20 6v5c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/></svg></span>
                  <h3 className="mt-5 text-lg font-bold text-slate-900">Admin Login</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-500">Review assessor applications, approve documents, assign assessors to batches and manage exam records.</p>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">Continue to admin login <span aria-hidden="true">→</span></span>
                </button>
              </div>
              <p className="mt-8 text-center text-xs text-slate-400">Authorised users only · Your session is protected</p>
            </div>
          ) : (
            <div className="mx-auto max-w-md">
              <button type="button" onClick={() => reset("choose")} className="mb-5 text-sm font-medium text-slate-500 hover:text-indigo-700">← Back to options</button>
              <h2 className="text-2xl font-bold text-slate-900">{screen === "admin" ? "Admin Login" : screen === "register" ? "Assessor Registration" : screen === "forgot" ? "Forgot Password" : "Assessor Login"}</h2>
              <p className="mb-6 mt-2 text-sm text-slate-500">{screen === "register" ? "Create your assessor account using your email and mobile number." : screen === "admin" ? "Sign in to manage assessor applications and batches." : screen === "forgot" ? "Enter your registered email address. If the account exists, we will send a password-reset link." : "Enter your registered email, mobile number and password."}</p>
              <form onSubmit={submit} className="space-y-4">
                {screen === "admin" ? (
                  <label className="block text-sm font-medium text-slate-700">Admin ID<input className={`${input} mt-1.5`} name="username" placeholder="Enter admin ID" value={form.username} onChange={change} autoComplete="username" required /></label>
                ) : (
                  <>
                    <label className="block text-sm font-medium text-slate-700">Email address<input className={`${input} mt-1.5`} type="email" name="email" placeholder="name@example.com" value={form.email} onChange={change} autoComplete="email" required /></label>
                    {screen !== "forgot" && <label className="block text-sm font-medium text-slate-700">Mobile number<input className={`${input} mt-1.5`} type="tel" name="mobile" placeholder="10-digit mobile number" maxLength={10} pattern="[6-9][0-9]{9}" value={form.mobile} onChange={change} autoComplete="tel" required /></label>}
                  </>
                )}
                {screen !== "forgot" && <label className="block text-sm font-medium text-slate-700">Password<input className={`${input} mt-1.5`} type="password" name="password" minLength={8} autoComplete={screen === "register" ? "new-password" : "current-password"} placeholder="Minimum 8 characters" value={form.password} onChange={change} required /></label>}
                {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p>}
                {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
                <button type="submit" disabled={busy} className="w-full rounded-xl bg-indigo-700 px-4 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-60">{busy ? "Please wait..." : screen === "register" ? "Create Account" : screen === "admin" ? "Sign In as Admin" : screen === "forgot" ? "Send Reset Link" : "Sign In"}</button>
              </form>
              {screen === "assessor" && <div className="mt-5 text-center text-sm text-slate-600">New assessor? <button type="button" className="font-semibold text-indigo-700 underline underline-offset-4" onClick={() => reset("register")}>Register here</button><p className="mt-3"> <button type="button" className="font-semibold text-indigo-700 underline underline-offset-4" onClick={() => reset("forgot")}>Forgot password?</button></p></div>}
              {screen === "forgot" && <p className="mt-5 text-center text-sm text-slate-600">Remembered your password? <button type="button" className="font-semibold text-indigo-700 underline underline-offset-4" onClick={() => reset("assessor")}>Back to login</button></p>}
              {screen === "register" && <p className="mt-5 text-center text-sm text-slate-600">Already registered? <button type="button" className="font-semibold text-indigo-700 underline underline-offset-4" onClick={() => reset("assessor")}>Sign in</button></p>}
            </div>
          )}
          <div className="mt-10 border-t border-slate-100 pt-5 text-center"><button type="button" onClick={() => navigate("/portal")} className="text-sm text-slate-500 hover:text-indigo-700">Return to Main Portal</button></div>
        </main>
      </div>
    </div>
  );
};

export default TOAHome;
