import type { Metadata } from "next";
import { Inter, Dancing_Script } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const script = Dancing_Script({ variable: "--font-script", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "YourFinancialFunding.com | Funding Application",
  description: "Start your funding application with YourFinancialFunding.com.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${script.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
