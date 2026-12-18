import type { Metadata } from "next";
import { Funnel_Display, Host_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// next/font downloads these at build time and serves them from this app: no requests to Google from the browser.
const display = Funnel_Display({ variable: "--font-funnel", subsets: ["latin"], weight: ["600"], display: "swap" });
const body = Host_Grotesk({ variable: "--font-host", subsets: ["latin", "latin-ext"], display: "swap" });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Groundtruth: customer discovery that argues back",
  description: "An AI agent that runs customer discovery for founders and challenges their conclusions. Free, open-weight models.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
