"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { SITE_NAME } from "@/constants/app.constants";
import {
  AUTH_ROUTES,
  DASHBOARD_ROUTES,
  PUBLIC_ROUTES,
} from "@/constants/routes.constants";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import { cn } from "@/utils/cn";
import { Button, IconButton } from "@/components/ui";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, logout, isSubmitting } = useAuth();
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

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    toast.success(t("auth.loggedOut"));
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6E8E7] bg-[#FFFFFF]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <Link
          href={PUBLIC_ROUTES.HOME}
          className="group flex items-center gap-3 text-[#172B35]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#172B35] text-white transition-colors group-hover:bg-[#223D49]">
            <Building2 className="h-5 w-5 text-[#B48C58]" />
          </span>
          <div className="flex flex-col">
            <span className="text-lg font-semibold leading-none tracking-tight text-[#172B35]">
              {SITE_NAME}
            </span>
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#B48C58]">
              {t("nav.brandSubtitle")}
            </span>
          </div>
        </Link>

        <nav
          aria-label={t("nav.mainNavLabel")}
          className="hidden items-center gap-1 md:flex"
        >
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                  active
                    ? "text-[#172B35]"
                    : "text-[#737D82] hover:bg-[#F7F7F5] hover:text-[#202A30]",
                )}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3.5 bottom-0.5 h-0.5 rounded-full bg-[#B48C58]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <LanguageSwitcher align="right" />
          {isAuthenticated ? (
            <>
              <Link
                href={DASHBOARD_ROUTES.ROOT}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#172B35] px-4 text-sm font-medium text-white shadow-[0_1px_2px_rgba(23,43,53,0.12)] transition-colors hover:bg-[#223D49]"
              >
                <LayoutDashboard className="h-4 w-4 text-[#B48C58]" />
                <span>{t("nav.dashboard")}</span>
              </Link>
              <Button
                type="button"
                variant="outline"
                size="sm"
                isLoading={isSubmitting}
                onClick={handleLogout}
                leftIcon={<LogOut className="h-3.5 w-3.5" />}
                className="h-9 border-[#E6E8E7] text-[#202A30] hover:bg-[#F7F7F5]"
              >
                {t("nav.logout")}
              </Button>
            </>
          ) : (
            <Link
              href={AUTH_ROUTES.LOGIN}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#172B35] px-4 text-sm font-medium text-white shadow-[0_1px_2px_rgba(23,43,53,0.12)] transition-colors hover:bg-[#223D49]"
            >
              <LogIn className="h-4 w-4 text-[#B48C58]" />
              <span>{t("nav.login")}</span>
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <LanguageSwitcher align="right" compact />
          <IconButton
            label={mobileOpen ? t("nav.closeMenu") : t("nav.openMenu")}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? (
              <X className="h-5 w-5 text-[#172B35]" />
            ) : (
              <Menu className="h-5 w-5 text-[#172B35]" />
            )}
          </IconButton>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E6E8E7] bg-[#FFFFFF] px-4 py-4 md:hidden">
          <nav
            aria-label={t("nav.mobileNavLabel")}
            className="flex flex-col gap-1"
          >
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive(item.href)
                    ? "bg-[#F7F7F5] text-[#172B35] border-l-2 border-[#B48C58]"
                    : "text-[#737D82] hover:bg-[#F7F7F5] hover:text-[#202A30]",
                )}
              >
                {item.label}
              </Link>
            ))}

            <div className="mt-3 flex flex-col gap-2 border-t border-[#E6E8E7] pt-3">
              {isAuthenticated ? (
                <>
                  <Link
                    href={DASHBOARD_ROUTES.ROOT}
                    onClick={() => setMobileOpen(false)}
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#172B35] px-4 text-sm font-medium text-white hover:bg-[#223D49]"
                  >
                    <LayoutDashboard className="h-4 w-4 text-[#B48C58]" />
                    <span>{t("nav.dashboard")}</span>
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    isLoading={isSubmitting}
                    onClick={handleLogout}
                    leftIcon={<LogOut className="h-4 w-4" />}
                    className="w-full"
                  >
                    {t("nav.logout")}
                  </Button>
                </>
              ) : (
                <Link
                  href={AUTH_ROUTES.LOGIN}
                  onClick={() => setMobileOpen(false)}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#172B35] px-4 text-sm font-medium text-white hover:bg-[#223D49]"
                >
                  <LogIn className="h-4 w-4 text-[#B48C58]" />
                  <span>{t("nav.login")}</span>
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
