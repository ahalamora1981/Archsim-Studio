import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ArchSim Studio — GenAI Architecture Simulation Workbench",
  description:
    "Interactive enterprise AI/GenAI architecture sandbox for real-time latency, token cost, resilience, and security simulation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  );
}
