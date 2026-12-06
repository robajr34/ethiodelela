"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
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
import notificationApi from "@/services/notification.api";
import { cn } from "@/utils/cn";
import { formatRelativeTime } from "@/utils/date.utils";
import { Avatar, Badge, Button, Dropdown, IconButton } from "@/components/ui";

export function DashboardShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { admin, logout, isSubmitting } = useAuth();
  const { t } = useLanguage();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState([]);

  const refreshNotifications = useCallback(async () => {
    try {
      const [count, listData] = await Promise.all([
        notificationApi.getUnreadCount(),
        notificationApi.getNotifications({ page: 1, limit: 5 }),
      ]);
      setUnreadCount(count || 0);
      setRecentNotifications(listData?.notifications || []);
    } catch {
      // Keep navigation usable even if notification poll fails
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      notificationApi.getUnreadCount(),
      notificationApi.getNotifications({ page: 1, limit: 5 }),
    ])
      .then(([count, listData]) => {
        if (!active) return;
        setUnreadCount(count || 0);
        setRecentNotifications(listData?.notifications || []);
      })
      .catch(() => {});

    const onUpdated = () => refreshNotifications();
    window.addEventListener("ethiodelala:notifications-updated", onUpdated);

    return () => {
      active = false;
      window.removeEventListener(
        "ethiodelala:notifications-updated",
        onUpdated
      );
    };
  }, [refreshNotifications]);

  const handleLogout = async () => {
    await logout();
    toast.success(t("auth.loggedOut"));
    router.replace(AUTH_ROUTES.LOGIN);
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      await refreshNotifications();
      toast.success(t("notifications.allReadToast"));
    } catch {
      toast.error("Failed to mark notifications as read.");
    }
  };

  const navItems = [
    {
      label: t("nav.overview"),
      href: DASHBOARD_ROUTES.ROOT,
      icon: LayoutDashboard,
      exact: true,
    },
    {
      label: t("nav.properties"),
      href: DASHBOARD_ROUTES.PROPERTIES,
      icon: Building2,
    },
    {
      label: t("nav.categories"),
      href: DASHBOARD_ROUTES.CATEGORIES,
      icon: FolderTree,
    },
    {
      label: t("nav.inquiries"),
      href: DASHBOARD_ROUTES.INQUIRIES,
      icon: MessageSquare,
    },
    {
      label: t("nav.notifications"),
      href: DASHBOARD_ROUTES.NOTIFICATIONS,
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : null,
    },
    {
      label: t("nav.settings"),
      href: DASHBOARD_ROUTES.SETTINGS,
      icon: Settings,
    },
  ];

  const isRouteActive = (item) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const fullName =
    [admin?.firstName, admin?.lastName].filter(Boolean).join(" ") ||
    "Administrator";

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[var(--surface)] px-3 py-5">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-3">
          <Link
            href={DASHBOARD_ROUTES.ROOT}
            className="flex items-center gap-2 text-base font-semibold tracking-tight text-[var(--primary)]"
            onClick={() => setMobileOpen(false)}
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary)] text-xs font-bold text-[var(--primary-foreground)]">
              ED
            </span>
            <span>{SITE_NAME}</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] lg:hidden"
            aria-label={t("common.close")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1" aria-label="Dashboard Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== null && item.badge !== undefined && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                      active
                        ? "bg-white/20 text-white"
                        : "bg-[var(--accent)]/15 text-[var(--accent)]"
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-[var(--border)] pt-4">
        <Link
          href={PUBLIC_ROUTES.HOME}
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
        >
          <ExternalLink className="h-4 w-4 shrink-0" />
          <span>{t("common.viewSite")}</span>
        </Link>
        <Button
          variant="outline"
          size="sm"
          isLoading={isSubmitting}
          onClick={handleLogout}
          leftIcon={<LogOut className="h-4 w-4" />}
          className="w-full justify-start"
        >
          {t("nav.logout")}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg)]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[var(--border)] bg-[var(--surface)] lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] border-r border-[var(--border)] bg-[var(--surface)]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <IconButton
                label="Open navigation menu"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </IconButton>
              <span className="text-sm font-medium text-[var(--text-secondary)]">
                {t("nav.dashboard")}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <Dropdown
                align="right"
                trigger={
                  <button
                    type="button"
                    aria-label={t("nav.notifications")}
                    className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-semibold text-white">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </button>
                }
              >
                <div className="w-80 p-2">
                  <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                      {t("notifications.title")}
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="cursor-pointer text-xs font-medium text-[var(--primary)] hover:underline"
                      >
                        {t("notifications.markAllRead")}
                      </button>
                    )}
                  </div>

                  {recentNotifications.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
                      {t("notifications.empty")}
                    </p>
                  ) : (
                    <div className="mt-2 divide-y divide-[var(--border)]">
                      {recentNotifications.map((item) => {
                        const senderName = item.inquiry?.fullName || t("notifications.newInquiry");
                        const propertyName = item.inquiry?.property?.name;
                        const excerpt = item.inquiry?.message;
                        return (
                          <Link
                            key={item._id}
                            href={DASHBOARD_ROUTES.NOTIFICATIONS}
                            className="flex items-start justify-between gap-2 rounded-md px-2 py-2 text-left transition-colors hover:bg-[var(--surface-muted)]"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-[var(--text)]">
                                {senderName}
                                {propertyName ? ` · ${propertyName}` : ""}
                              </p>
                              {excerpt && (
                                <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--text-secondary)]">
                                  {excerpt}
                                </p>
                              )}
                              <p className="mt-1 text-[10px] text-[var(--text-secondary)]">
                                {formatRelativeTime(item.createdAt)}
                              </p>
                            </div>
                            {!item.isRead && (
                              <Badge variant="accent" size="sm">
                                {t("status.unread")}
                              </Badge>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}

                  <div className="mt-2 border-t border-[var(--border)] pt-2 text-center">
                    <Link
                      href={DASHBOARD_ROUTES.NOTIFICATIONS}
                      className="text-xs font-medium text-[var(--primary)] hover:underline"
                    >
                      {t("notifications.title")} →
                    </Link>
                  </div>
                </div>
              </Dropdown>

              <div className="flex items-center gap-2.5 border-l border-[var(--border)] pl-3">
                <Avatar name={fullName} size="sm" />
                <div className="hidden text-left sm:block">
                  <p className="text-xs font-semibold text-[var(--text)]">
                    {fullName}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {admin?.email}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
