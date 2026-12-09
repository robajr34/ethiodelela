import { format } from "date-fns";
import dashboardRepository from "./dashboard.repository.js";
import { parseValidatedDate } from "./dashboard.validation.js";
import AppError from "../../utils/appError.js";

const utcMonthRange = (year, monthIndex) => {
  const startDate = new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0, 0));
  const endDate = new Date(Date.UTC(year, monthIndex + 1, 0, 23, 59, 59, 999));
  return { startDate, endDate };
};

const utcYearRange = (year) => {
  const startDate = new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0));
  const endDate = new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));
  return { startDate, endDate };
};

export const resolveDateRange = (query = {}, now = new Date()) => {
  const period =
    query.period ||
    (query.startDate || query.endDate ? "custom" : "all_time");

  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth();

  switch (period) {
    case "this_month": {
      const { startDate, endDate } = utcMonthRange(currentYear, currentMonth);
      return { period, startDate, endDate };
    }

    case "last_month": {
      const targetYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      const targetMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const { startDate, endDate } = utcMonthRange(targetYear, targetMonth);
      return { period, startDate, endDate };
    }

    case "this_year": {
      const { startDate, endDate } = utcYearRange(currentYear);
      return { period, startDate, endDate };
    }

    case "last_year": {
      const { startDate, endDate } = utcYearRange(currentYear - 1);
      return { period, startDate, endDate };
    }

    case "custom": {
      const startDate = parseValidatedDate(query.startDate, "start");
      const endDate = parseValidatedDate(query.endDate, "end");

      if (!startDate || !endDate || startDate.getTime() > endDate.getTime()) {
        throw new AppError("Invalid custom date range.", 400, {
          code: "INVALID_DATE_RANGE",
        });
      }

      return { period, startDate, endDate };
    }

    case "all_time":
    default:
      return { period: "all_time", startDate: null, endDate: null };
  }
};

const formatFilterMeta = ({ period, startDate, endDate }) => ({
  period,
  startDate: startDate ? startDate.toISOString() : null,
  endDate: endDate ? endDate.toISOString() : null,
});

const formatMonthlyEntry = (entry) => {
  const monthDate = new Date(entry.year, entry.month - 1, 15, 12, 0, 0);
  const paddedMonth = String(entry.month).padStart(2, "0");

  return {
    year: entry.year,
    month: entry.month,
    monthKey: `${entry.year}-${paddedMonth}`,
    label: format(monthDate, "MMM yyyy"),
    propertiesSold: entry.propertiesSold ?? 0,
    totalSalesRevenue: entry.totalSalesRevenue ?? 0,
    totalCommissionRevenue: entry.totalCommissionRevenue ?? 0,
  };
};

const formatYearlyEntry = (entry) => ({
  year: entry.year,
  label: String(entry.year),
  propertiesSold: entry.propertiesSold ?? 0,
  totalSalesRevenue: entry.totalSalesRevenue ?? 0,
  totalCommissionRevenue: entry.totalCommissionRevenue ?? 0,
});

const getDashboardOverview = async (query = {}) => {
  const dateRange = resolveDateRange(query);

  const [inventory, analytics] = await Promise.all([
    dashboardRepository.getInventoryMetrics(),
    dashboardRepository.getFullSalesAnalytics(dateRange),
  ]);

  return {
    filter: formatFilterMeta(dateRange),
    overview: {
      ...inventory,
      ...analytics.summary,
    },
    monthlySales: analytics.monthlySales.map(formatMonthlyEntry),
    yearlySales: analytics.yearlySales.map(formatYearlyEntry),
  };
};

const getSalesOverview = async (query = {}) => {
  const dateRange = resolveDateRange(query);

  const [inventory, summary] = await Promise.all([
    dashboardRepository.getInventoryMetrics(),
    dashboardRepository.getFilteredSalesSummary(dateRange),
  ]);

  return {
    filter: formatFilterMeta(dateRange),
    overview: {
      ...inventory,
      ...summary,
    },
  };
};

const getMonthlySalesRevenue = async (query = {}) => {
  const dateRange = resolveDateRange(query);
  const monthlySales = await dashboardRepository.getMonthlySalesAggregation(
    dateRange,
  );

  return {
    filter: formatFilterMeta(dateRange),
    monthlySales: monthlySales.map(formatMonthlyEntry),
  };
};

const getYearlySalesRevenue = async (query = {}) => {
  const dateRange = resolveDateRange(query);
  const yearlySales = await dashboardRepository.getYearlySalesAggregation(
    dateRange,
  );

  return {
    filter: formatFilterMeta(dateRange),
    yearlySales: yearlySales.map(formatYearlyEntry),
  };
};

const dashboardService = {
  getDashboardOverview,
  getSalesOverview,
  getMonthlySalesRevenue,
  getYearlySalesRevenue,
};

export default dashboardService;
