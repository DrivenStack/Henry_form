"use client";
import { useState, type ReactNode } from "react";
import {
  ASSISTANCE, DEVICES, DEVICE_INTRO, ENROLL, GUIDE_STEPS, HELP_TITLE, MYSCOREIQ_LOGIN_URL, PRIVACY_NOTICE, REPORT_REQUIREMENTS,
  REQUIREMENTS_FOOTER, REQUIREMENTS_INTRO, REQUIREMENTS_TITLE, SCREENSHOT_SECTIONS, UPLOAD_STEPS, CREDIT_INTRO, detectDevice, type DeviceKey,
} from "@/content/creditGuide";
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

const List = ({ items, ordered = true }: { items: string[]; ordered?: boolean }) =>
  ordered ? <ol className="list-decimal space-y-1 pl-5 text-sm">{items.map((s) => <li key={s}>{s}</li>)}</ol> : <ul className="space-y-1 text-sm">{items.map((s) => <li key={s}><span aria-hidden="true">✅ </span>{s}</li>)}</ul>;

/** Privacy notice, the enroll / sign-in choices, the help dropdown and the requirements checklist. Rendered above the upload box. */
export function CreditGuide() {
  const [open, setOpen] = useState(false);
  const [device, setDevice] = useState<DeviceKey | null>(null);
  const [detected, setDetected] = useState<DeviceKey | null>(null);

  return (
    <div className="space-y-5">
      <p className="text-lg">{CREDIT_INTRO}</p>

      <div className="rounded-xl border border-green-300 bg-green-50 p-4 text-navy" role="note">
        <p className="font-bold"><span aria-hidden="true">🔒 </span>Your Privacy &amp; Security</p>
        {PRIVACY_NOTICE.map((p) => <p key={p} className="mt-2 text-sm">{p}</p>)}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card space-y-2">
          <h3 className="text-lg font-bold text-navy">{ENROLL.newTitle}</h3>
          <p className="text-sm">{ENROLL.newText}</p>
          <a href={MYSCOREIQ_URL} target="_blank" rel="noopener" className="btn btn-green w-full sm:w-auto">{ENROLL.newButton}</a>
          <p className="text-sm font-semibold text-navy">{ENROLL.price[0]}<br />{ENROLL.price[1]}</p>
          <p className="text-sm text-gray-700">{ENROLL.newAfter}</p>
        </section>
        <section className="card space-y-2">
          <h3 className="text-lg font-bold text-navy">{ENROLL.memberTitle}</h3>
          <p className="text-sm">{ENROLL.memberText}</p>
          <a href={MYSCOREIQ_LOGIN_URL} target="_blank" rel="noopener" className="btn btn-blue w-full sm:w-auto">{ENROLL.memberButton}</a>
          <h3 className="pt-3 text-lg font-bold text-navy">{ENROLL.haveTitle}</h3>
          <p className="text-sm">{ENROLL.haveText}</p>
        </section>
      </div>
      <p className="text-sm text-gray-700">Both links open in a new tab. Your application stays open here and your progress is saved.</p>

      <Disclosure title={<><span aria-hidden="true">📄 </span>{HELP_TITLE}</>} open={open}
        onToggle={(o) => { setOpen(o); if (o && !detected) { const d = detectDevice(); setDetected(d); if (d && !device) setDevice(d); } }}>
        <div className="space-y-6 pt-1">
          {GUIDE_STEPS.map((s) => (
            <section key={s.title} className="space-y-2">
              <h4 className="font-bold text-navy">{s.title}</h4>
              {s.blocks.map((b, i) => (
                <div key={i} className="space-y-1">
                  {b.heading && <p className="text-sm font-semibold">{b.heading}</p>}
                  {b.items && <List items={b.items} />}
                  {b.text && <p className="text-sm">{b.text}</p>}
                  {b.note && <p className="text-sm font-semibold text-navy">{b.note}</p>}
                </div>
              ))}
            </section>
          ))}

          <section>
            <h4 className="font-bold text-navy">Device Instructions</h4>
            <p className="mt-1 text-sm">{DEVICE_INTRO}</p>
            <div className="mt-2 space-y-2">
              {DEVICES.map((d) => (
                <Disclosure key={d.key} tone="white" title={<><span aria-hidden="true">{d.icon} </span>{d.label}</>} badge={detected === d.key ? "Your device" : undefined} open={device === d.key}
                  onToggle={(o) => setDevice((cur) => (o ? d.key : cur === d.key ? null : cur))}>
                  <div className="space-y-3">
                    <div><p className="text-sm font-semibold">Download Your Report</p><List items={d.download} />{d.downloadNote && <p className="mt-1 text-sm">{d.downloadNote}</p>}</div>
                    <div><p className="text-sm font-semibold">Take Screenshots</p><List items={d.shots} /></div>
                  </div>
                </Disclosure>
              ))}
            </div>
          </section>

          <section>
            <h4 className="font-bold text-navy">Step 5 – Return to Your Funding Application</h4>
            <div className="mt-1"><List items={UPLOAD_STEPS} /></div>
          </section>
        </div>
      </Disclosure>

      <section className="card space-y-2" aria-labelledby="req-title">
        <h3 id="req-title" className="text-lg font-bold text-navy">{REQUIREMENTS_TITLE}</h3>
        <p className="text-sm">{REQUIREMENTS_INTRO}</p>
        <List items={REPORT_REQUIREMENTS} ordered={false} />
        <p className="pt-1 text-sm">If you are submitting screenshots, please capture the following sections within MyScoreIQ:</p>
        <ul className="list-disc space-y-0.5 pl-5 text-sm">{SCREENSHOT_SECTIONS.map((s) => <li key={s}>{s}</li>)}</ul>
        {REQUIREMENTS_FOOTER.map((p) => <p key={p} className="text-sm font-semibold text-navy">{p}</p>)}
      </section>
    </div>
  );
}

export function CreditAssistance() {
  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-navy">
      <p className="font-bold">{ASSISTANCE.title}</p>
      <p className="mt-1 text-sm">{ASSISTANCE.text}</p>
    </div>
  );
}
