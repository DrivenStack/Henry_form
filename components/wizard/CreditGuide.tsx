"use client";
import { useState, type ReactNode } from "react";
import { CREDIT_INTRO, DEVICES, MYSCOREIQ_LOGIN_URL, PRIVACY_NOTICE, REPORT_REQUIREMENTS, UPLOAD_STEPS, detectDevice, type DeviceKey } from "@/content/creditGuide";
import { MYSCOREIQ_URL } from "@/content/legal";

const Chevron = ({ open }: { open: boolean }) => (
  <svg className={`h-5 w-5 shrink-0 text-blue-700 transition-transform ${open ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
);

function Disclosure({ title, open, onToggle, children, tone = "blue", badge }: { title: ReactNode; open: boolean; onToggle: (o: boolean) => void; children: ReactNode; tone?: "blue" | "white"; badge?: string }) {
  return (
    <details open={open} onToggle={(e) => onToggle((e.currentTarget as HTMLDetailsElement).open)} className={`rounded-xl border ${tone === "blue" ? "border-blue-200 bg-blue-50" : "border-gray-200 bg-white"}`}>
      <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-semibold text-navy [&::-webkit-details-marker]:hidden">
        <span>{title}{badge && <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">{badge}</span>}</span>
        <Chevron open={open} />
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}

/** Everything above the upload box on the Credit Report step. The upload itself stays visible whether this is open or closed. */
export function CreditGuide() {
  const [open, setOpen] = useState(false);
  const [device, setDevice] = useState<DeviceKey | null>(null);
  const [detected, setDetected] = useState<DeviceKey | null>(null);

  return (
    <div className="space-y-4">
      <p className="text-lg">{CREDIT_INTRO}</p>

      <div className="rounded-xl border border-green-300 bg-green-50 p-4 text-navy" role="note">
        <p className="font-bold"><span aria-hidden="true">🔒 </span>Your Privacy &amp; Security</p>
        <p className="mt-1 text-sm">{PRIVACY_NOTICE}</p>
      </div>

      <p className="text-sm text-navy">
        <strong>Don&apos;t have your MyScoreIQ report yet?</strong>{" "}
        <a className="text-blue-700 underline font-semibold" href={MYSCOREIQ_URL} target="_blank" rel="noopener">Enroll in MyScoreIQ</a> (opens in a new tab).
        Your answers are saved, so you can come back to this tab and continue.
      </p>

      <Disclosure title={<><span aria-hidden="true">📄 </span>How to Download &amp; Upload Your Credit Report</>} open={open}
        onToggle={(o) => { setOpen(o); if (o && !detected) { const d = detectDevice(); setDetected(d); if (d && !device) setDevice(d); } }}>
        <div className="space-y-6 pt-1">
          <section>
            <h4 className="font-bold text-navy">Step 1 – Log In to MyScoreIQ</h4>
            <p className="mt-1 text-sm">Open MyScoreIQ in a new tab. Your application stays open here, and your progress is saved.</p>
            <a href={MYSCOREIQ_LOGIN_URL} target="_blank" rel="noopener" className="btn btn-blue mt-2">Open MyScoreIQ</a>
          </section>

          <section>
            <h4 className="font-bold text-navy">Step 2 – Select Your Device</h4>
            <div className="mt-2 space-y-2">
              {DEVICES.map((d) => (
                <Disclosure key={d.key} tone="white" title={d.label} badge={detected === d.key ? "Your device" : undefined} open={device === d.key}
                  onToggle={(o) => setDevice((cur) => (o ? d.key : cur === d.key ? null : cur))}>
                  <ol className="list-decimal space-y-1 pl-5 text-sm">{d.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                </Disclosure>
              ))}
            </div>
          </section>

          <section>
            <h4 className="font-bold text-navy">Step 3 – Upload Your Credit Report</h4>
            <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm">{UPLOAD_STEPS.map((s) => <li key={s}>{s}</li>)}</ol>
          </section>

          <section>
            <h4 className="font-bold text-navy">Credit Report Requirements</h4>
            <ul className="mt-1 space-y-1 text-sm">{REPORT_REQUIREMENTS.map((r) => <li key={r}><span aria-hidden="true">✅ </span>{r}</li>)}</ul>
            <p className="mt-2 text-sm font-semibold text-navy">Screenshots and incomplete credit reports will not be accepted.</p>
          </section>
        </div>
      </Disclosure>
    </div>
  );
}
