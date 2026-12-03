import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FMCSpot CRM",
  description: "Full-Stack CRM Platform — HubSpot Alternative",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
