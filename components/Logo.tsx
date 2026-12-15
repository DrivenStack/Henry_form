import Image from "next/image";
export function Logo() {
  return (
    <div className="flex justify-center pt-6 pb-2">
      <Image src="/yff-logo.png" alt="YourFinancialFunding.com" width={1246} height={421} priority className="h-24 md:h-[120px] w-auto" />
    </div>
  );
}
