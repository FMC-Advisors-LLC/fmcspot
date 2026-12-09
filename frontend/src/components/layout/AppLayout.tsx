"use client";

import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import SessionGuard from "./SessionGuard";
import { usePathname } from "next/navigation";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Don't render layout on auth pages
  if (pathname === "/login" || pathname === "/register" || pathname === "/") {
    return <>{children}</>;
  }

  return (
    <SessionGuard>
      <div className="app-layout">
        <Sidebar />
        <div className="main-content">
          <TopBar />
          <main className="page-container">{children}</main>
        </div>
      </div>
    </SessionGuard>
  );
}