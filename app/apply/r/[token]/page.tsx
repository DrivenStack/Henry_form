import { Suspense } from "react";
import Resume from "./Resume";

export default function Page({ params }: PageProps<"/apply/r/[token]">) {
  return <Suspense fallback={null}><Inner params={params} /></Suspense>;
}
async function Inner({ params }: { params: PageProps<"/apply/r/[token]">["params"] }) {
  const { token } = await params;
  return <Resume token={token} />;
}
