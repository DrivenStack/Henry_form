"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/Logo";
import { seedFromDraft } from "@/components/wizard/Wizard";

export default function Resume({ token }: { token: string }) {
  const router = useRouter();
  const [state, setState] = useState<"loading" | "bad">("loading");
  useEffect(() => {
    (async () => {
      try {
        const r = await fetch("/api/resume/load", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
        const b = await r.json();
        if (b.submitted) return router.replace("/apply/submitted");
        if (r.ok && b.draft) { seedFromDraft(b.draft, b.session); return router.replace("/apply"); }
      } catch { /* fall through */ }
      setState("bad");
    })();
  }, [token, router]);
  return (
    <main className="mx-auto max-w-xl px-4 pb-16">
      <Logo />
      {state === "loading" ? <p className="mt-8 text-center" role="status">Opening your application…</p> : (
        <div className="mt-8 space-y-4 text-center">
          <h1 className="text-2xl font-bold">This link has expired or isn&apos;t valid</h1>
          <p>Request a fresh link and we&apos;ll email it to you.</p>
          <Link href="/apply/resume" className="btn btn-blue">Get a New Link</Link>
        </div>
      )}
    </main>
  );
}
