"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Menu, X } from "lucide-react";
import { SITE_NAME } from "@/constants/app.constants";
import { AUTH_ROUTES, DASHBOARD_ROUTES, PUBLIC_ROUTES } from "@/constants/routes.constants";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import { cn } from "@/utils/cn";
import { IconButton } from "@/components/ui";

export function Navbar() {
  const pathname = usePathname();
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: PUBLIC_ROUTES.HOME, label: t("nav.home") },
    { href: PUBLIC_ROUTES.PROPERTIES, label: t("nav.properties") },
    { href: PUBLIC_ROUTES.CATEGORIES, label: t("nav.categories") },
    { href: PUBLIC_ROUTES.ABOUT, label: t("nav.about") },
    { href: PUBLIC_ROUTES.CONTACT, label: t("nav.contact") },
  ];

  const isActive = (href) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href={PUBLIC_ROUTES.HOME}
          className="flex items-center gap-2.5 text-[var(--primary)]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)]">
            <Building2 className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">
            {SITE_NAME}
          </span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                isActive(item.href)
                  ? "bg-[var(--surface-muted)] text-[var(--primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]/60 hover:text-[var(--text)]"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href={isAuthenticated ? DASHBOARD_ROUTES.ROOT : PUBLIC_ROUTES.CONTACT}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-[var(--primary)] px-4 text-sm font-medium text-[var(--primary-foreground)] transition-colors hover:bg-[var(--primary-hover)]"
          >
            {isAuthenticated ? t("nav.dashboard") : t("nav.contact")}
          </Link>
        </div>

        <div className="flex items-center md:hidden">
          <IconButton
            label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </IconButton>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive(item.href)
                    ? "bg-[var(--surface-muted)] text-[var(--primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]/60 hover:text-[var(--text)]"
                )}
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-3 border-t border-[var(--border)] pt-3">
              <Link
                href={isAuthenticated ? DASHBOARD_ROUTES.ROOT : AUTH_ROUTES.LOGIN}
                onClick={() => setMobileOpen(false)}
                className="flex h-10 w-full items-center justify-center rounded-lg bg-[var(--primary)] px-4 text-sm font-medium text-[var(--primary-foreground)]"
              >
                {isAuthenticated ? t("nav.dashboard") : t("nav.login")}
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
