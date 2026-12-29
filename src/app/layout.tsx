import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast-provider";
import { WorkspaceProvider } from "@/components/providers/workspace-context";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "AgriTrace Intelligence | Agricultural Supply Chain & Geospatial Platform",
  description:
    "Agricultural Intelligence. Traceable Supply Chains. Investable Impact. Enterprise platform for farmer registries, cooperative governance, geospatial farm mapping, and institutional due diligence.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-[#F7F9F7] text-[#142A36] antialiased">
        <ToastProvider>
          <WorkspaceProvider>{children}</WorkspaceProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
