import { Logo } from "@/components/Logo";

export default function Submitted() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-16">
      <Logo />
      <h1 className="mt-4 text-center text-4xl font-bold">Application Successfully Submitted</h1>
      <section className="mt-8 space-y-6">
        <div><h2 className="text-xl font-bold">What happens next?</h2><p className="mt-1">Our team reviews your application, verifies your documents, evaluates your funding options and contacts you with your next step.</p></div>
        <div><h2 className="text-xl font-bold">Important reminder.</h2><p className="mt-1">Please keep your MyScoreIQ membership active while we review your application. We will never ask for your MyScoreIQ username, password, PIN or verification codes.</p></div>
        <p className="text-sm text-gray-700">Submitting this application is not an approval. Funding decisions are made by the lender.</p>
        <p className="pt-4 text-center text-2xl font-bold text-navy">Thank You for Your Application!</p>
      </section>
    </main>
  );
}
