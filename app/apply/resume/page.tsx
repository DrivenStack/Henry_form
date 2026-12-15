"use client";
import { useState } from "react";
import { Logo } from "@/components/Logo";

export default function ResumePage() {
  const [email, setEmail] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  async function send() {
    setBusy(true);
    try {
      const r = await fetch("/api/resume/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const b = await r.json().catch(() => ({}));
      setMsg(r.status === 429 ? "Too many requests. Please wait a moment." : b.message ?? "If we found an application for that email, we've sent you a link.");
    } catch { setMsg("We couldn't send that request. Please try again."); }
    setBusy(false);
  }
  return (
    <main className="mx-auto w-full max-w-xl px-4 pb-16">
      <Logo />
      <h1 className="mt-4 text-3xl font-bold">Continue my application</h1>
      <p className="mt-2">Enter the email address you used. We&apos;ll send you a link to pick up where you left off.</p>
      <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <label htmlFor="em" className="block font-semibold text-navy">Email Address<span className="text-red-600" aria-hidden="true"> *</span></label>
        <input id="em" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        <button className="btn btn-blue" disabled={busy || !email}>Email Me a Link</button>
        <p role="status" aria-live="polite" className="text-navy">{msg}</p>
      </form>
    </main>
  );
}
