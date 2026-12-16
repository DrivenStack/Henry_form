"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FormProvider, useForm, type Resolver } from "react-hook-form";
import { Logo } from "../Logo";
import { Dialog } from "../form/Dialog";
import { WizardContext } from "./context";
import { ContactStep, contactComplete, ReviewStep, STEP_COMPONENTS } from "./steps";
import { STEP_LABELS, stepsFor } from "@/lib/app/pathway";
import { stepSchema } from "@/lib/app/schema";
import { emptyValues, type AppValues, type Draft, type StepId } from "@/lib/app/types";

interface Local { applicationId: string; session: string; revision: number; step: StepId; values: AppValues }
const KEY = "fa:current";
function deviceId() { try { let id = localStorage.getItem("fa:cid"); if (!id) { id = crypto.randomUUID(); localStorage.setItem("fa:cid", id); } return id; } catch { return ""; } }
type Save = "idle" | "saving" | "saved" | "error" | "conflict";

export function loadLocal(): Local | null {
  try { const r = localStorage.getItem(KEY); return r ? (JSON.parse(r) as Local) : null; } catch { return null; }
}
export function storeLocal(l: Local) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* storage full or disabled */ } }
export function clearLocal() { try { localStorage.removeItem(KEY); sessionStorage.removeItem("fa:resumeNow"); } catch { /* ignore */ } }
export function seedFromDraft(d: Draft, session: string) {
  storeLocal({ applicationId: d.applicationId, session, revision: d.revision, step: d.lastStep, values: d.values });
  try { sessionStorage.setItem("fa:resumeNow", "1"); } catch { /* ignore */ }
}

function setPath(obj: Record<string, unknown>, path: (string | number)[], leaf: unknown) {
  let o = obj;
  path.forEach((k, i) => { if (i === path.length - 1) o[k] = leaf; else o = (o[k] ??= {}) as Record<string, unknown>; });
}

export default function Wizard() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [prompt, setPrompt] = useState<Local | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [step, setStep] = useState<StepId>("contact");
  const [session, setSession] = useState<string | null>(null);
  const [save, setSave] = useState<Save>("idle");
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState("");
  const [returnToReview, setReturnToReview] = useState(false);
  const rev = useRef(0); const appId = useRef(""); const sess = useRef<string | null>(null);
  const stepRef = useRef<StepId>("contact"); const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const conflictDraft = useRef<Draft | null>(null);
  const inflight = useRef(false); const again = useRef(false); const headRef = useRef<HTMLHeadingElement>(null);

  const resolver: Resolver<AppValues> = useCallback(async (values) => {
    const r = stepSchema(stepRef.current, values).safeParse(values);
    if (r.success) return { values, errors: {} };
    const errors: Record<string, unknown> = {};
    for (const i of r.error.issues) if (!(i.path.join(".") in flat(errors))) setPath(errors, i.path as (string | number)[], { type: "validation", message: i.message });
    return { values: {}, errors } as never;
  }, []);
  const form = useForm<AppValues>({ defaultValues: emptyValues(), resolver, mode: "onChange", reValidateMode: "onChange" });
  const { getValues, reset, watch, trigger, setError } = form;
  const type = watch("fundingType");
  const steps = useMemo(() => stepsFor(type), [type]);
  const idx = steps.indexOf(step);

  // ---- boot: restore from this device
  useEffect(() => {
    const l = loadLocal();
    let resumeNow = false;
    try { resumeNow = sessionStorage.getItem("fa:resumeNow") === "1"; sessionStorage.removeItem("fa:resumeNow"); } catch { /* ignore */ }
    if (l?.session) { if (resumeNow) apply(l); else setPrompt(l); }
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function apply(l: Local) {
    reset({ ...emptyValues(), ...l.values, files: l.values.files ?? {} });
    rev.current = l.revision; appId.current = l.applicationId; sess.current = l.session; setSession(l.session);
    go(l.step, false);
    setPrompt(null);
  }
  function loadLatest() {
    const d = conflictDraft.current;
    if (!d) return location.reload();
    reset({ ...emptyValues(), ...d.values, files: d.values.files ?? {} });
    rev.current = d.revision; setSave("saved"); persistLocal(stepRef.current);
  }
  function startOver() { clearLocal(); reset(emptyValues()); rev.current = 0; appId.current = ""; sess.current = null; setSession(null); go("contact", false); setPrompt(null); setConfirmReset(false); setSave("idle"); }

  function go(s: StepId, scroll = true) {
    stepRef.current = s; setStep(s); setBanner("");
    if (scroll) requestAnimationFrame(() => headRef.current?.focus());
  }

  // ---- persistence
  const persistLocal = useCallback((st: StepId) => {
    if (!appId.current || !sess.current) return;
    storeLocal({ applicationId: appId.current, session: sess.current, revision: rev.current, step: st, values: getValues() });
  }, [getValues]);

  const saveNow = useCallback(async (st?: StepId) => {
    if (!sess.current) return;
    if (inflight.current) { again.current = true; return; }
    inflight.current = true; setSave("saving");
    try {
      const r = await fetch("/api/application/save", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session: sess.current, values: getValues(), lastStep: st ?? stepRef.current, revision: rev.current, clientId: deviceId() }) });
      const b = await r.json().catch(() => ({}));
      if (r.ok) { rev.current = b.revision; setSave("saved"); persistLocal(st ?? stepRef.current); }
      else if (r.status === 409 && b.submitted) router.replace("/apply/submitted");
      else if (r.status === 409 && b.conflict) { conflictDraft.current = b.draft ?? null; setSave("conflict"); }
      else setSave("error");
    } catch { setSave("error"); }
    finally {
      inflight.current = false;
      if (again.current) { again.current = false; void saveNow(); }
    }
  }, [getValues, persistLocal, router]);

  useEffect(() => {
    const sub = watch(() => {
      persistLocal(stepRef.current);
      if (!sess.current) return;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void saveNow(), 1500);
    });
    return () => { sub.unsubscribe(); clearTimeout(timer.current); };
  }, [watch, saveNow, persistLocal]);

  useEffect(() => {
    const on = () => { if (sess.current) void saveNow(); };
    window.addEventListener("online", on);
    return () => window.removeEventListener("online", on);
  }, [saveNow]);

  // ---- navigation
  async function next() {
    setBanner("");
    const ok = await trigger();
    if (!ok) { requestAnimationFrame(() => (document.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus()); return; }
    const vals = getValues();
    const order = stepsFor(vals.fundingType);
    const target = returnToReview ? "review" : order[order.indexOf(step) + 1];
    if (step === "contact") {
      setBusy(true);
      try {
        const r = await fetch("/api/application/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ values: vals, session: sess.current ?? undefined }) });
        const b = await r.json().catch(() => ({}));
        if (!r.ok) {
          if (b.submitted) return router.replace("/apply/submitted");
          setBanner(b.error ?? "We couldn't save your details. Please try again."); return;
        }
        sess.current = b.session; setSession(b.session); appId.current = b.applicationId; rev.current = b.revision;
        persistLocal(target);
      } catch { setBanner("We couldn't reach the server. Please check your connection and try again."); return; }
      finally { setBusy(false); }
    } else { void saveNow(target); }
    setReturnToReview(false); go(target);
  }
  function back() { setReturnToReview(false); const t = steps[Math.max(0, idx - 1)]; void saveNow(t); go(t); }
  function edit(s: StepId) { setReturnToReview(true); go(s); }

  async function submit() {
    setBanner("");
    if (!(await trigger())) return;
    setBusy(true);
    try {
      const r = await fetch("/api/application/submit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ session: sess.current, values: getValues() }) });
      const b = await r.json().catch(() => ({}));
      if (r.ok) { clearLocal(); router.replace("/apply/submitted"); return; }
      if (r.status === 422 && b.errors?.length) {
        const first = b.errors[0]; go(first.step as StepId);
        setTimeout(() => (b.errors as { path: string; message: string }[]).forEach((e) => setError(e.path as never, { message: e.message })), 50);
        setBanner("Please complete the highlighted fields.");
      } else setBanner(r.status >= 500 ? "We couldn't submit your application. Your answers are saved. Please try again in a few minutes." : (b.error ?? "We couldn't submit your application."));
    } catch { setBanner("We couldn't submit your application. Your answers are saved. Please try again in a few minutes."); }
    finally { setBusy(false); }
  }

  const values = watch();
  const canContinue = step === "contact" ? contactComplete(values as AppValues) : true;
  const StepBody = step === "contact" ? ContactStep : step === "review" ? null : STEP_COMPONENTS[step];

  if (!ready) return <div className="min-h-screen"><Logo /></div>;

  return (
    <WizardContext.Provider value={{ session }}>
      <main className="mx-auto w-full max-w-3xl px-4 pb-16">
        <Logo />
        <Progress steps={steps} current={step} />
        <div className="mt-6 flex flex-wrap items-baseline justify-between gap-2">
          <h1 ref={headRef} tabIndex={-1} className="text-3xl font-bold outline-none">{STEP_LABELS[step]}</h1>
          <span className="text-sm" role="status" aria-live="polite">
            {save === "saving" && "Saving…"}{save === "saved" && "Saved"}
            {save === "error" && <span className="text-red-700">Changes haven&apos;t saved. Stay here and retry. <button type="button" className="underline" onClick={() => void saveNow()}>Retry</button></span>}
            {save === "conflict" && <span className="text-red-700">This application was updated in another window. <button type="button" className="underline" onClick={loadLatest}>Load the latest version.</button></span>}
          </span>
        </div>
        <FormProvider {...form}>
          <form className="mt-6 space-y-8" noValidate onSubmit={(e) => e.preventDefault()}
            onBlurCapture={() => { if (sess.current && !inflight.current) { clearTimeout(timer.current); timer.current = setTimeout(() => void saveNow(), 300); } }}>
            {StepBody ? <StepBody /> : <ReviewStep onEdit={edit} />}
            {banner && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{banner}</p>}
            <div className="flex flex-wrap justify-between gap-3">
              {idx > 0 ? <button type="button" className="btn btn-blue" onClick={back}>Back</button> : <span />}
              {step === "review" ? (
                <button type="button" className="btn btn-green" disabled={busy} onClick={submit}>
                  {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />}Submit My Funding Application
                </button>
              ) : (
                <button type="button" className="btn btn-blue" disabled={busy || !canContinue} onClick={next}>
                  {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />}
                  {step === "contact" ? "Continue to My Application" : returnToReview ? "Save and Return to Review" : step === "credit" ? "Save & Continue" : "Continue"}
                </button>
              )}
            </div>
          </form>
        </FormProvider>
      </main>
      <Dialog open={!!prompt && !confirmReset} title="Continue where you left off?" onClose={() => undefined}>
        <p className="mb-4">We found an application in progress on this device.</p>
        <div className="flex justify-end gap-3">
          <button type="button" className="btn btn-blue" onClick={() => setConfirmReset(true)}>Start over</button>
          <button type="button" className="btn btn-blue" onClick={() => prompt && apply(prompt)}>Continue</button>
        </div>
      </Dialog>
      <Dialog open={confirmReset} title="Start over?" onClose={() => setConfirmReset(false)}>
        <p className="mb-4">This clears the answers saved on this device and begins a new application.</p>
        <div className="flex justify-end gap-3">
          <button type="button" className="btn btn-blue" onClick={() => setConfirmReset(false)}>Keep my answers</button>
          <button type="button" className="btn btn-blue" onClick={startOver}>Yes, start over</button>
        </div>
      </Dialog>
    </WizardContext.Provider>
  );
}

function flat(o: Record<string, unknown>, p = "", out: Record<string, boolean> = {}) {
  for (const [k, v] of Object.entries(o)) { const n = p ? `${p}.${k}` : k; if (v && typeof v === "object" && !("message" in v)) flat(v as Record<string, unknown>, n, out); else out[n] = true; }
  return out;
}

function Progress({ steps, current }: { steps: StepId[]; current: StepId }) {
  const i = steps.indexOf(current);
  return (
    <nav aria-label="Application progress" className="mt-2">
      <p className="md:hidden text-sm font-semibold text-navy">Step {i + 1} of {steps.length}: {STEP_LABELS[current]}</p>
      <div className="md:hidden mt-1 h-2 rounded bg-gray-200"><div className="h-2 rounded bg-blue-700" style={{ width: `${((i + 1) / steps.length) * 100}%` }} /></div>
      <ol className="hidden md:flex items-center justify-between gap-2">
        {steps.map((s, n) => (
          <li key={s} aria-current={s === current ? "step" : undefined} className={`flex-1 text-center text-sm ${n < i ? "text-blue-700" : s === current ? "font-bold text-navy" : "text-gray-500"}`}>
            <div className={`mx-auto mb-1 h-2 rounded ${n <= i ? "bg-blue-700" : "bg-gray-200"}`} />{STEP_LABELS[s]}
          </li>
        ))}
      </ol>
    </nav>
  );
}
