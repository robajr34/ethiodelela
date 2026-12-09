"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  BadgeCheck,
  Banknote,
  Bell,
  Building2,
  Calendar,
  Coins,
  Eye,
  FolderPlus,
  Home,
  MessageSquare,
  Plus,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DASHBOARD_ROUTES } from "@/constants/routes.constants";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import dashboardApi from "@/services/dashboard.api";
import {
  formatDate,
  formatDateTime,
  formatRelativeTime,
} from "@/utils/date.utils";
import {
  extractApiError,
  formatCompactETB,
  formatPriceETB,
} from "@/utils/format.utils";
import { cn } from "@/utils/cn";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Skeleton,
} from "@/components/ui";

const PERIOD_OPTIONS = [
  { key: "all_time", labelKey: "dashboard.periodAllTime" },
  { key: "this_month", labelKey: "dashboard.periodThisMonth" },
  { key: "last_month", labelKey: "dashboard.periodLastMonth" },
  { key: "this_year", labelKey: "dashboard.periodThisYear" },
  { key: "last_year", labelKey: "dashboard.periodLastYear" },
  { key: "custom", labelKey: "dashboard.periodCustom" },
];

const CHART_MONTH_WINDOW = 4;

/**
 * Normalizes monthly sales into a fixed 4-month bar window so each monthly
 * chart consistently displays 4 month bars (padding missing months with 0).
 */
function buildFourMonthWindow(monthlySales, filterMeta) {
  if (!Array.isArray(monthlySales) || monthlySales.length === 0) {
    return [];
  }

  const byKey = new Map();
  for (const item of monthlySales) {
    if (item?.monthKey) {
      byKey.set(item.monthKey, item);
    }
  }

  const latest = monthlySales[monthlySales.length - 1];
  const endYear = Number(latest.year);
  let endMonth = Number(latest.month);

  if (
    (filterMeta?.period === "this_year" || filterMeta?.period === "last_year") &&
    endMonth < CHART_MONTH_WINDOW
  ) {
    endMonth = CHART_MONTH_WINDOW;
  }

  const windowData = [];
  for (let offset = -(CHART_MONTH_WINDOW - 1); offset <= 0; offset += 1) {
    const date = new Date(endYear, endMonth - 1 + offset, 15, 12, 0, 0);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const monthKey = `${year}-${String(month).padStart(2, "0")}`;
    const existing = byKey.get(monthKey);

    windowData.push(
      existing || {
        year,
        month,
        monthKey,
        label: format(date, "MMM yyyy"),
        propertiesSold: 0,
        totalSalesRevenue: 0,
        totalCommissionRevenue: 0,
      },
    );
  }

  return windowData;
}

function PropertySalesPieTooltip({ active, payload, total, countLabel }) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0]?.payload;
  if (!entry) return null;

  const pct = total > 0 ? Math.round((entry.value / total) * 100) : 0;

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs shadow-md">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: entry.fill }}
        />
        <span className="font-semibold text-[var(--text)]">{entry.name}</span>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-4 text-[var(--text-secondary)]">
        <span>{countLabel}:</span>
        <span className="font-semibold text-[var(--text)] tabular-nums">
          {new Intl.NumberFormat("en-US").format(entry.value)} ({pct}%)
        </span>
      </div>
    </div>
  );
}

function CurrencyTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs shadow-md">
      <p className="font-semibold text-[var(--text)]">{label}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((entry) => (
          <div
            key={entry.dataKey}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}:
            </span>
            <span className="font-semibold text-[var(--text)] tabular-nums">
              {formatPriceETB(entry.value)}
            </span>
          </div>
        ))}
        {row?.propertiesSold !== undefined && (
          <div className="flex items-center justify-between gap-4 border-t border-[var(--border)] pt-1 text-[var(--text-secondary)]">
            <span>Properties Sold:</span>
            <span className="font-semibold text-[var(--text)] tabular-nums">
              {row.propertiesSold}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { admin } = useAuth();
  const { t } = useLanguage();

  const [period, setPeriod] = useState("all_time");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [appliedFilter, setAppliedFilter] = useState({ period: "all_time" });
  const [rangeError, setRangeError] = useState("");

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async (filterParams) => {
    setLoading(true);
    setError("");
    try {
      const data = await dashboardApi.getOverview(filterParams);
      setDashboardData(data);
    } catch (err) {
      setError(extractApiError(err, "Failed to load dashboard overview."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    dashboardApi
      .getOverview({ period: "all_time" })
      .then((data) => {
        if (active) setDashboardData(data);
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

  const handleSelectPeriod = (nextPeriod) => {
    setPeriod(nextPeriod);
    setRangeError("");
    if (nextPeriod !== "custom") {
      const nextFilter = { period: nextPeriod };
      setAppliedFilter(nextFilter);
      loadDashboard(nextFilter);
    }
  };

  const handleApplyCustomRange = (event) => {
    event.preventDefault();
    setRangeError("");

    if (!customStart || !customEnd) {
      setRangeError("Please select both a start date and an end date.");
      return;
    }

    if (customStart > customEnd) {
      setRangeError("Start date cannot be after end date.");
      return;
    }

    const nextFilter = {
      period: "custom",
      startDate: customStart,
      endDate: customEnd,
    };
    setAppliedFilter(nextFilter);
    loadDashboard(nextFilter);
  };

  const overview = dashboardData?.overview || {};
  const monthlySales = dashboardData?.monthlySales || [];
  const yearlySales = dashboardData?.yearlySales || [];
  const recentInquiries = dashboardData?.recentNewInquiries || [];
  const filterMeta = dashboardData?.filter || {};

  const monthlyChartData = buildFourMonthWindow(monthlySales, filterMeta);

  const propertySalesBreakdown = [
    {
      key: "sold",
      name: t("status.sold"),
      value: overview.soldProperties ?? 0,
      fill: "#B48C58",
    },
    {
      key: "available",
      name: t("status.available"),
      value: overview.availableProperties ?? 0,
      fill: "#2E6F4E",
    },
    {
      key: "reserved",
      name: t("status.reserved"),
      value: overview.reservedProperties ?? 0,
      fill: "#3B6E8C",
    },
    {
      key: "inactive",
      name: t("status.inactive"),
      value: overview.inactiveProperties ?? 0,
      fill: "#737D82",
    },
  ];
  const propertyPieSlices = propertySalesBreakdown.filter(
    (item) => item.value > 0,
  );
  const totalBreakdownProperties = propertySalesBreakdown.reduce(
    (sum, item) => sum + item.value,
    0,
  );

  const fullName =
    [admin?.firstName, admin?.lastName].filter(Boolean).join(" ") ||
    "Administrator";

  const formatNumber = (val) => new Intl.NumberFormat("en-US").format(val ?? 0);

  const activeRangeText =
    filterMeta.startDate && filterMeta.endDate
      ? `${formatDate(filterMeta.startDate)} – ${formatDate(filterMeta.endDate)}`
      : t("dashboard.periodAllTime");

  const primaryKpis = [
    {
      label: t("dashboard.totalProperties"),
      value: formatNumber(overview.totalProperties),
      sub: `${formatNumber(overview.publishedProperties)} ${t("dashboard.publishedProperties")} · ${formatNumber(overview.inactiveProperties)} ${t("dashboard.inactiveProperties")}`,
      icon: Building2,
      tone: "default",
    },
    {
      label: t("dashboard.availableProperties"),
      value: formatNumber(overview.availableProperties),
      sub: `${formatNumber(overview.reservedProperties)} ${t("dashboard.reservedProperties")}`,
      icon: Home,
      tone: "default",
    },
    {
      label: t("dashboard.soldProperties"),
      value: formatNumber(overview.totalPropertiesSold),
      sub: `${formatNumber(overview.soldProperties)} all-time sold`,
      icon: BadgeCheck,
      tone: "default",
    },
    {
      label: t("dashboard.totalSalesRevenue"),
      value: formatPriceETB(overview.totalSalesRevenue ?? 0),
      sub: t("dashboard.salesRevenueNote"),
      icon: Banknote,
      tone: "primary",
    },
    {
      label: t("dashboard.totalCommissionRevenue"),
      value: formatPriceETB(overview.totalCommissionRevenue ?? 0),
      sub: t("dashboard.commissionRevenueNote"),
      icon: Coins,
      tone: "accent",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Page Header */}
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

      {/* Broker Session & Operational Summary */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3.5">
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

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-[var(--text-secondary)]">
              <Eye className="h-3.5 w-3.5 text-[var(--primary)]" />
              <span>{t("dashboard.totalViews")}:</span>
              <strong className="font-semibold text-[var(--text)] tabular-nums">
                {formatNumber(overview.totalViews)}
              </strong>
            </span>
            <Link
              href={DASHBOARD_ROUTES.INQUIRIES}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)]"
            >
              <MessageSquare className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{t("dashboard.newInquiries")}:</span>
              <strong className="font-semibold text-[var(--text)] tabular-nums">
                {formatNumber(dashboardData?.newInquiriesCount)}
              </strong>
            </Link>
            <Link
              href={DASHBOARD_ROUTES.NOTIFICATIONS}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-[var(--text-secondary)] transition-colors hover:border-[var(--accent)]"
            >
              <Bell className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{t("dashboard.unreadNotifications")}:</span>
              <strong className="font-semibold text-[var(--text)] tabular-nums">
                {formatNumber(dashboardData?.unreadNotificationsCount)}
              </strong>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Date Filter Bar */}
      <Card>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {PERIOD_OPTIONS.map((opt) => {
                const active = period === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => handleSelectPeriod(opt.key)}
                    className={cn(
                      "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                        : "border border-[var(--border)] bg-[var(--bg)] text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]",
                    )}
                  >
                    {t(opt.labelKey)}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <Calendar className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Active Range:</span>
              <span className="font-medium text-[var(--text)]">
                {activeRangeText}
              </span>
            </div>
          </div>

          {period === "custom" && (
            <form
              onSubmit={handleApplyCustomRange}
              className="flex flex-col gap-3 border-t border-[var(--border)] pt-3 sm:flex-row sm:items-end"
            >
              <div className="w-full sm:w-48">
                <label
                  htmlFor="dash-start-date"
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Start Date
                </label>
                <Input
                  id="dash-start-date"
                  type="date"
                  value={customStart}
                  onChange={(e) => {
                    setCustomStart(e.target.value);
                    setRangeError("");
                  }}
                />
              </div>
              <div className="w-full sm:w-48">
                <label
                  htmlFor="dash-end-date"
                  className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  End Date
                </label>
                <Input
                  id="dash-end-date"
                  type="date"
                  value={customEnd}
                  onChange={(e) => {
                    setCustomEnd(e.target.value);
                    setRangeError("");
                  }}
                />
              </div>
              <Button type="submit" size="md">
                {t("dashboard.applyRange")}
              </Button>
              {rangeError && (
                <p className="text-xs font-medium text-[var(--status-danger-fg)] sm:pb-2">
                  {rangeError}
                </p>
              )}
            </form>
          )}
        </CardContent>
      </Card>

      {error && (
        <Alert variant="danger" title="Error loading financial overview">
          <div className="flex items-center justify-between gap-4">
            <span>{error}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadDashboard(appliedFilter)}
            >
              {t("common.retry")}
            </Button>
          </div>
        </Alert>
      )}

      {/* 5 Overview KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {loading
          ? Array.from({ length: 5 }).map((_, idx) => (
              <Skeleton key={idx} className="h-32 w-full rounded-xl" />
            ))
          : primaryKpis.map((kpi) => {
              const Icon = kpi.icon;
              const isAccent = kpi.tone === "accent";
              const isPrimary = kpi.tone === "primary";

              return (
                <Card
                  key={kpi.label}
                  className={cn(
                    isAccent && "border-[var(--accent)]/50 bg-[var(--surface)]",
                    isPrimary && "border-[var(--primary)]/30",
                  )}
                >
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--text-secondary)]">
                        {kpi.label}
                      </span>
                      <span
                        className={cn(
                          "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                          isAccent
                            ? "bg-[var(--accent)]/15 text-[var(--accent)]"
                            : "bg-[var(--bg)] text-[var(--primary)]",
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                    </div>
                    <p
                      className={cn(
                        "mt-3 text-xl font-semibold tracking-tight tabular-nums",
                        isAccent
                          ? "text-[var(--accent)]"
                          : "text-[var(--text)]",
                      )}
                    >
                      {kpi.value}
                    </p>
                    <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                      {kpi.sub}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
      </div>

      {/* Charts Grid: Monthly Sales & Monthly Commission */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>{t("dashboard.monthlySalesChart")}</CardTitle>
            <CardDescription>{t("dashboard.salesRevenueNote")}</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-72 w-full rounded-lg" />
            ) : monthlyChartData.length === 0 ? (
              <EmptyState
                icon={TrendingUp}
                title={t("dashboard.noSalesData")}
                description={t("dashboard.noSalesDescription")}
              />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={monthlyChartData}
                    margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--border)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                      axisLine={{ stroke: "var(--border)" }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v) => formatCompactETB(v)}
                      tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                      width={56}
                    />
                    <Tooltip content={<CurrencyTooltip />} />
                    <Bar
                      dataKey="totalSalesRevenue"
                      name={t("dashboard.totalSalesRevenue")}
                      fill="#172B35"
                      maxBarSize={48}
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>{t("dashboard.monthlyCommissionChart")}</CardTitle>
            <CardDescription>
              {t("dashboard.commissionRevenueNote")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-72 w-full rounded-lg" />
            ) : monthlyChartData.length === 0 ? (
              <EmptyState
                icon={Coins}
                title={t("dashboard.noSalesData")}
                description={t("dashboard.noSalesDescription")}
              />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={monthlyChartData}
                    margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--border)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                      axisLine={{ stroke: "var(--border)" }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v) => formatCompactETB(v)}
                      tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                      width={56}
                    />
                    <Tooltip content={<CurrencyTooltip />} />
                    <Bar
                      dataKey="totalCommissionRevenue"
                      name={t("dashboard.totalCommissionRevenue")}
                      fill="#B48C58"
                      maxBarSize={48}
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Yearly Performance & Properties by Sales Status Pie Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>{t("dashboard.yearlyPerformanceChart")}</CardTitle>
            <CardDescription>
              Annual comparison of gross property sales revenue vs earned
              brokerage commission (ETB).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-72 w-full rounded-lg" />
            ) : yearlySales.length === 0 ? (
              <EmptyState
                icon={Banknote}
                title={t("dashboard.noSalesData")}
                description={t("dashboard.noSalesDescription")}
              />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={yearlySales}
                    margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="var(--border)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                      axisLine={{ stroke: "var(--border)" }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v) => formatCompactETB(v)}
                      tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                      width={56}
                    />
                    <Tooltip content={<CurrencyTooltip />} />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Bar
                      dataKey="totalSalesRevenue"
                      name={t("dashboard.totalSalesRevenue")}
                      fill="#172B35"
                      maxBarSize={48}
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="totalCommissionRevenue"
                      name={t("dashboard.totalCommissionRevenue")}
                      fill="#B48C58"
                      maxBarSize={48}
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-start justify-between gap-2">
            <div>
              <CardTitle>{t("dashboard.propertiesBySalesChart")}</CardTitle>
              <CardDescription>
                {t("dashboard.propertiesBySalesNote")}
              </CardDescription>
            </div>
            {!loading &&
              filterMeta.period &&
              filterMeta.period !== "all_time" && (
                <Badge variant="info" size="sm">
                  {t("dashboard.soldInSelectedPeriod")}:{" "}
                  {formatNumber(overview.totalPropertiesSold)}
                </Badge>
              )}
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-72 w-full rounded-lg" />
            ) : totalBreakdownProperties === 0 ? (
              <EmptyState
                icon={Building2}
                title={t("dashboard.noPropertiesData")}
              />
            ) : (
              <div className="space-y-4">
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={propertyPieSlices}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={84}
                        paddingAngle={propertyPieSlices.length > 1 ? 2 : 0}
                        stroke="var(--surface)"
                        strokeWidth={2}
                      />
                      <Tooltip
                        content={
                          <PropertySalesPieTooltip
                            total={totalBreakdownProperties}
                            countLabel={t("dashboard.propertiesCount")}
                          />
                        }
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-2 gap-2.5 border-t border-[var(--border)] pt-3">
                  {propertySalesBreakdown.map((item) => {
                    const pct =
                      totalBreakdownProperties > 0
                        ? Math.round(
                            (item.value / totalBreakdownProperties) * 100,
                          )
                        : 0;

                    return (
                      <div
                        key={item.key}
                        className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs"
                      >
                        <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: item.fill }}
                          />
                          <span className="truncate">{item.name}</span>
                        </span>
                        <span className="font-semibold text-[var(--text)] tabular-nums">
                          {formatNumber(item.value)}{" "}
                          <span className="font-normal text-[var(--text-secondary)]">
                            ({pct}%)
                          </span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Inquiries */}
      <Card>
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
  );
}
