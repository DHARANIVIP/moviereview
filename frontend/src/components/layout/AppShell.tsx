"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/navigation/Navbar";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isOverview = pathname === "/";

  return (
    <div className="flex min-h-screen flex-col bg-[var(--cm-surface)] text-[var(--cm-ink)]">
      <Navbar />
      <main className="flex-1">{children}</main>
      {!isOverview && <Footer />}
    </div>
  );
}
