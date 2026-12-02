"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { type as t } from "./type";
import {
  ADMIN_SECTIONS,
  SETTINGS_SECTIONS,
  isActiveLink,
  isSettingsPath,
  type AdminNavSection,
} from "./admin-nav";

/** Owner/dev-only links (Updates). */
function useCanSeeUpdates() {
  const { data } = useQuery({
    queryKey: ["admin-releases-access"],
    queryFn: async () => {
      const res = await fetch("/api/admin/releases/access");
      return res.ok ? ((await res.json()) as { owner: boolean; dev: boolean }) : null;
    },
    staleTime: 5 * 60_000,
  });
  return !!(data?.owner || data?.dev);
}

/**
 * The menu for this page: App Settings pages get the settings menu (with a way back),
 * everything else the main admin menu. Shared by the desktop sidebar and the phone drawer.
 */
export function AdminNavMenu({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const canSeeUpdates = useCanSeeUpdates();
  const settings = isSettingsPath(pathname);
  const sections: AdminNavSection[] = settings ? SETTINGS_SECTIONS : ADMIN_SECTIONS;
  // On the primary (purple) sidebar: white text, the active link on a lighter tint.
  const accent = { bg: "rgba(255,255,255,0.18)", text: "#ffffff", icon: "#ffffff", bar: "#ffffff" };

  return (
    <>
      <div className="px-5 pt-5 pb-3">
        {settings && (
          <Link
            href="/admin"
            onClick={onNavigate}
            className="mb-4 flex items-center gap-1.5 text-[12px] font-medium text-white/90 transition-colors hover:text-white"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Back to Admin
          </Link>
        )}
        <div className={cn(t.label, "text-white/90")}>
          {settings ? "App Settings" : "Admin"}
        </div>
      </div>

      <nav className="flex-1 space-y-5 px-3 pb-4">
        {sections.map((section) => (
          <div key={section.label}>
            <p className={cn("mb-1.5 px-3", t.label, "text-white/90")}>{section.label}</p>
            <div className="space-y-0.5">
              {section.links
                .filter((link) => !link.ownerOrDev || canSeeUpdates)
                .map((link) => {
                  const Icon = link.icon;
                  // "App Settings" lights up on every settings page.
                  const active =
                    link.label === "App Settings" ? settings : isActiveLink(pathname, link.href);
                  return (
                    <Link
                      key={link.href + link.label}
                      href={link.href}
                      onClick={onNavigate}
                      className={cn(
                        "relative flex items-center gap-3 rounded-[10px] px-3 py-2 text-[13px] font-medium transition-all duration-150",
                        !active && "text-white hover:bg-white/10",
                      )}
                      style={active ? { background: accent.bg, color: accent.text } : undefined}
                    >
                      {active && (
                        <span className="absolute top-1/2 left-0 h-5 w-0.5 -translate-y-1/2 rounded-full" style={{ background: accent.bar }} />
                      )}
                      <Icon className="h-4 w-4 flex-shrink-0" style={{ color: active ? accent.icon : "rgba(255,255,255,0.85)" }} />
                      {link.label}
                    </Link>
                  );
                })}
            </div>
          </div>
        ))}
      </nav>
    </>
  );
}

/** Desktop / tablet sidebar (phones use the drawer in the navbar: AdminMobileNav). */
export const AdminSidebar = () => (
  <aside
    // No visible scrollbar; very short windows can still scroll it.
    className="sticky top-16 hidden h-[calc(100vh-64px)] w-64 shrink-0 flex-col overflow-y-auto [scrollbar-width:none] md:flex [&::-webkit-scrollbar]:hidden"
    style={{ background: "var(--purple-500)" }}
  >
    <AdminNavMenu />
  </aside>
);
