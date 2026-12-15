import Link from "next/link";
import { Logo } from "@/components/Logo";
import { LEGAL, MYSCOREIQ_URL } from "@/content/legal";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-16">
      <Logo />
      <h1 className="mt-4 text-center text-4xl font-bold">Start your funding application</h1>
      <section className="mt-10 card space-y-3 text-center">
        <a href={MYSCOREIQ_URL} target="_blank" rel="noopener" className="btn btn-blue w-full sm:w-auto">Enroll in MyScoreIQ</a>
        <p>$1 for 7 days, then $37.86 per month unless canceled.</p>
        <p className="text-xs text-gray-600">{LEGAL.affiliateDisclosure}</p>
      </section>
      <p className="mt-8 text-center">After you enroll in MyScoreIQ, return to this tab and select &ldquo;Start My Funding Application&rdquo; to fill out your intake form.</p>
      <div className="mt-4 text-center"><Link href="/apply" className="btn btn-blue w-full sm:w-auto">Start My Funding Application</Link></div>
      <p className="mt-4 text-center text-sm text-gray-700">Already a MyScoreIQ member with all three FICO scores? Select Start My Funding Application.</p>
      <p className="mt-6 text-center"><Link href="/apply/resume" className="text-blue-700 underline">Continue a saved application</Link></p>
    </main>
  );
}
