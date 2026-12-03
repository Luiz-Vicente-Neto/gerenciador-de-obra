import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/instrument-sans";

import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { PwaRegistrar } from "@/components/pwa/PwaRegistrar";
import "./globals.css";

export const metadata: Metadata = {
  title: "ObraTrack — o caderno da sua obra",
  description:
    "Gastos, etapas, compras, pessoas e diário da construção da sua casa, num lugar só.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ObraTrack",
  },
};

export const viewport: Viewport = {
  themeColor: "#EA580C",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh bg-[#F7F6F2] text-[#1C1B19] antialiased">
        <PwaRegistrar />
        {children}
      </body>
    </html>
  );
}
