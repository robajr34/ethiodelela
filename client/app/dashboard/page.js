"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Building2,
  Eye,
  FolderPlus,
  MessageSquare,
  Plus,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DASHBOARD_ROUTES } from "@/constants/routes.constants";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import dashboardApi from "@/services/dashboard.api";
import { formatDateTime, formatRelativeTime } from "@/utils/date.utils";
import { extractApiError } from "@/utils/format.utils";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
} from "@/components/ui";

const CHART_COLORS = {
  available: "#2E7D5B",
  reserved: "#B48C58",
  sold: "#172B35",
  inactive: "#737D82",
};

export default function DashboardPage() {
  const { admin } = useAuth();
  const { t } = useLanguage();

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await dashboardApi.getOverview();
      setOverview(data);
    } catch (err) {
      setError(extractApiError(err, "Failed to load dashboard overview."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    dashboardApi
      .getOverview()
      .then((data) => {
        if (active) setOverview(data);
      })
      .catch((err) => {
        if (active) {
          setError(extractApiError(err, "Failed to load dashboard overview."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const stats = overview?.propertyStats || {};
  const recentInquiries = overview?.recentNewInquiries || [];

  const fullName =
    [admin?.firstName, admin?.lastName].filter(Boolean).join(" ") ||
    "Administrator";

  const chartData = [
    {
      key: "available",
      name: t("status.available"),
      count: stats.available ?? 0,
    },
    {
      key: "reserved",
      name: t("status.reserved"),
      count: stats.reserved ?? 0,
    },
    {
      key: "sold",
      name: t("status.sold"),
      count: stats.sold ?? 0,
    },
    {
      key: "inactive",
      name: t("status.inactive"),
      count: stats.inactive ?? 0,
    },
  ];

  const kpis = [
    {
      label: t("dashboard.totalProperties"),
      value: stats.total ?? 0,
      sub: `${stats.available ?? 0} ${t("dashboard.availableProperties")} · ${stats.sold ?? 0} ${t("dashboard.soldProperties")}`,
      icon: Building2,
    },
    {
      label: t("dashboard.totalViews"),
      value: stats.totalViews ?? 0,
      sub: `${stats.reserved ?? 0} ${t("dashboard.reservedProperties")} · ${stats.inactive ?? 0} ${t("dashboard.inactiveProperties")}`,
      icon: Eye,
    },
    {
      label: t("dashboard.newInquiries"),
      value: overview?.newInquiriesCount ?? 0,
      sub: `${overview?.totalInquiriesCount ?? 0} ${t("dashboard.totalInquiries")}`,
      icon: MessageSquare,
    },
    {
      label: t("dashboard.unreadNotifications"),
      value: overview?.unreadNotificationsCount ?? 0,
      sub: t("notifications.title"),
      icon: Bell,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
            {t("dashboard.title")}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {t("dashboard.subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link href={DASHBOARD_ROUTES.NEW_CATEGORY}>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<FolderPlus className="h-4 w-4" />}
            >
              {t("dashboard.addCategory")}
            </Button>
          </Link>
          <Link href={DASHBOARD_ROUTES.NEW_PROPERTY}>
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />}>
              {t("dashboard.addProperty")}
            </Button>
          </Link>
        </div>
      </div>

      {error && (
        <Alert variant="danger" title="Error loading overview">
          <div className="flex items-center justify-between gap-4">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={loadOverview}>
              {t("common.retry")}
            </Button>
          </div>
        </Alert>
      )}

      {/* Broker session summary */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Avatar name={fullName} />
            <div>
              <p className="text-sm font-semibold text-[var(--text)]">
                {fullName}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {admin?.email} · {t("dashboard.lastLogin")}:{" "}
                {formatDateTime(admin?.lastLoginAt)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="available">{t("status.available")}: {stats.available ?? 0}</Badge>
            <Badge variant="reserved">{t("status.reserved")}: {stats.reserved ?? 0}</Badge>
            <Badge variant="sold">{t("status.sold")}: {stats.sold ?? 0}</Badge>
          </div>
        </CardContent>
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-28 w-full rounded-xl" />
            ))
          : kpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <Card key={kpi.label}>
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[var(--text-secondary)]">
                        {kpi.label}
                      </span>
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg)] text-[var(--primary)]">
                        <Icon className="h-4 w-4" />
                      </span>
                    </div>
                    <p className="mt-3 text-2xl font-semibold tracking-tight text-[var(--text)]">
                      {new Intl.NumberFormat("en-US").format(kpi.value)}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {kpi.sub}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Status Distribution Chart */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>{t("dashboard.statusBreakdown")}</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-64 w-full rounded-lg" />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--border)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                      axisLine={{ stroke: "var(--border)" }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--surface)",
                        borderColor: "var(--border)",
                        borderRadius: "8px",
                        fontSize: "12px",
                        color: "var(--text)",
                      }}
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                      {chartData.map((entry) => (
                        <Cell
                          key={entry.key}
                          fill={CHART_COLORS[entry.key] || "#172B35"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent New Inquiries */}
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{t("dashboard.recentInquiries")}</CardTitle>
            <Link
              href={DASHBOARD_ROUTES.INQUIRIES}
              className="text-xs font-medium text-[var(--primary)] hover:underline"
            >
              {t("dashboard.viewAllInquiries")}
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-14 w-full rounded-lg" />
                <Skeleton className="h-14 w-full rounded-lg" />
                <Skeleton className="h-14 w-full rounded-lg" />
              </div>
            ) : recentInquiries.length === 0 ? (
              <EmptyState
                icon={MessageSquare}
                title={t("dashboard.noRecentInquiries")}
              />
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {recentInquiries.map((inquiry) => (
                  <div
                    key={inquiry._id}
                    className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--text)]">
                        {inquiry.fullName}
                      </p>
                      <p className="truncate text-xs text-[var(--text-secondary)]">
                        {inquiry.property?.name || "—"} · {inquiry.phone}
                      </p>
                      <p className="mt-1 line-clamp-1 text-xs text-[var(--text-secondary)]">
                        {inquiry.message}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <Badge variant="info" size="sm">
                        {t(`status.${inquiry.status}`)}
                      </Badge>
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        {formatRelativeTime(inquiry.createdAt)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
