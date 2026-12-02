import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: {
    default: "Pollution Control Management System — Pangasinan State University",
    template: "%s · PSU PCMS",
  },
  description:
    "Centralized system for the PSU Waste Management and Pollution Control Office: Pollution Control Officer records, 2028 Annual Operational Plan monitoring, WACS data, documents and reports.",
  icons: { icon: "/psu-logo.jpg" },
};

export const viewport: Viewport = {
  themeColor: "#073b78",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
