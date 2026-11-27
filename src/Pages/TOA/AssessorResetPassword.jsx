import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

export default function AssessorResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const email = searchParams.get("email") || "";
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const input = "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!email || !token) {
      setError("This password-reset link is missing information. Please request a new link.");
      return;
    }
    if (password.length < 8) {
      setError("Your new password must contain at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/toa/auth/assessor/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email, token, newPassword: password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.success) throw new Error(data.message || "Unable to reset password.");
      setMessage(data.message || "Password reset successfully. You can now sign in.");
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.message || "Unable to connect to the TOA server.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-10 md:py-16">
      <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl md:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 font-bold text-indigo-800">TOA</div>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Set a new password</h1>
          <p className="mt-2 text-sm text-slate-500">Enter and confirm your new assessor account password.</p>
        </div>
        {email && <p className="mb-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">Account: <strong>{email}</strong></p>}
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-medium text-slate-700">New password<input className={`${input} mt-1.5`} type="password" autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" required /></label>
          <label className="block text-sm font-medium text-slate-700">Confirm new password<input className={`${input} mt-1.5`} type="password" autoComplete="new-password" minLength={8} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Re-enter new password" required /></label>
          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
          {!message && <button type="submit" disabled={busy} className="w-full rounded-xl bg-indigo-700 px-4 py-3 font-semibold text-white hover:bg-indigo-800 disabled:opacity-60">{busy ? "Updating password..." : "Reset Password"}</button>}
        </form>
        <button type="button" onClick={() => navigate("/toa")} className="mt-5 w-full text-center text-sm font-semibold text-indigo-700 underline underline-offset-4">Return to TOA Login</button>
      </div>
    </div>
  );
}
