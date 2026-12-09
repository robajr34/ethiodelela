import Property from "../properties/property.model.js";

const safePriceExpr = {
  $cond: [
    {
      $and: [
        { $isNumber: "$price" },
        { $gt: ["$price", 0] },
        { $lt: ["$price", 1e15] },
      ],
    },
    "$price",
    0,
  ],
};

const safeCommissionExpr = {
  $cond: [
    {
      $and: [
        { $isNumber: "$commissionAmount" },
        { $gte: ["$commissionAmount", 0] },
        { $lt: ["$commissionAmount", 1e15] },
      ],
    },
    "$commissionAmount",
    0,
  ],
};

const buildSoldDateMatch = ({ startDate, endDate } = {}) => {
  const soldAtFilter = { $type: "date" };

  if (startDate instanceof Date) {
    soldAtFilter.$gte = startDate;
  }

  if (endDate instanceof Date) {
    soldAtFilter.$lte = endDate;
  }

  return {
    status: "sold",
    soldAt: soldAtFilter,
  };
};

const getInventoryMetrics = async () => {
  const result = await Property.aggregate([
    {
      $group: {
        _id: null,
        totalProperties: { $sum: 1 },
        availableProperties: {
          $sum: { $cond: [{ $eq: ["$status", "available"] }, 1, 0] },
        },
        reservedProperties: {
          $sum: { $cond: [{ $eq: ["$status", "reserved"] }, 1, 0] },
        },
        inactiveProperties: {
          $sum: { $cond: [{ $eq: ["$status", "inactive"] }, 1, 0] },
        },
        publishedProperties: {
          $sum: { $cond: [{ $ne: ["$status", "inactive"] }, 1, 0] },
        },
        soldProperties: {
          $sum: { $cond: [{ $eq: ["$status", "sold"] }, 1, 0] },
        },
        totalViews: { $sum: { $ifNull: ["$statistics.views", 0] } },
        totalFavorites: { $sum: { $ifNull: ["$statistics.favorites", 0] } },
        totalInquiries: { $sum: { $ifNull: ["$statistics.inquiries", 0] } },
      },
    },
    {
      $project: {
        _id: 0,
        totalProperties: 1,
        availableProperties: 1,
        reservedProperties: 1,
        inactiveProperties: 1,
        publishedProperties: 1,
        soldProperties: 1,
        totalViews: 1,
        totalFavorites: 1,
        totalInquiries: 1,
      },
    },
  ]);

  return (
    result[0] || {
      totalProperties: 0,
      availableProperties: 0,
      reservedProperties: 0,
      inactiveProperties: 0,
      publishedProperties: 0,
      soldProperties: 0,
      totalViews: 0,
      totalFavorites: 0,
      totalInquiries: 0,
    }
  );
};

const getFilteredSalesSummary = async (dateRange = {}) => {
  const match = buildSoldDateMatch(dateRange);

  const result = await Property.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalPropertiesSold: { $sum: 1 },
        totalSalesRevenue: { $sum: safePriceExpr },
        totalCommissionRevenue: { $sum: safeCommissionExpr },
      },
    },
    {
      $project: {
        _id: 0,
        totalPropertiesSold: 1,
        totalSalesRevenue: 1,
        totalCommissionRevenue: 1,
      },
    },
  ]);

  return (
    result[0] || {
      totalPropertiesSold: 0,
      totalSalesRevenue: 0,
      totalCommissionRevenue: 0,
    }
  );
};

const getMonthlySalesAggregation = async (dateRange = {}) => {
  const match = buildSoldDateMatch(dateRange);

  return await Property.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          year: { $year: { date: "$soldAt", timezone: "UTC" } },
          month: { $month: { date: "$soldAt", timezone: "UTC" } },
        },
        propertiesSold: { $sum: 1 },
        totalSalesRevenue: { $sum: safePriceExpr },
        totalCommissionRevenue: { $sum: safeCommissionExpr },
      },
    },
    { $sort: { "_id.year": 1, "_id.month": 1 } },
    {
      $project: {
        _id: 0,
        year: "$_id.year",
        month: "$_id.month",
        propertiesSold: 1,
        totalSalesRevenue: 1,
        totalCommissionRevenue: 1,
      },
    },
  ]);
};

const getYearlySalesAggregation = async (dateRange = {}) => {
  const match = buildSoldDateMatch(dateRange);

  return await Property.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          year: { $year: { date: "$soldAt", timezone: "UTC" } },
        },
        propertiesSold: { $sum: 1 },
        totalSalesRevenue: { $sum: safePriceExpr },
        totalCommissionRevenue: { $sum: safeCommissionExpr },
      },
    },
    { $sort: { "_id.year": 1 } },
    {
      $project: {
        _id: 0,
        year: "$_id.year",
        propertiesSold: 1,
        totalSalesRevenue: 1,
        totalCommissionRevenue: 1,
      },
    },
  ]);
};

const getFullSalesAnalytics = async (dateRange = {}) => {
  const match = buildSoldDateMatch(dateRange);

  const [facetResult] = await Property.aggregate([
    { $match: match },
    {
      $facet: {
        summary: [
          {
            $group: {
              _id: null,
              totalPropertiesSold: { $sum: 1 },
              totalSalesRevenue: { $sum: safePriceExpr },
              totalCommissionRevenue: { $sum: safeCommissionExpr },
            },
          },
          { $project: { _id: 0 } },
        ],
        monthlySales: [
          {
            $group: {
              _id: {
                year: { $year: { date: "$soldAt", timezone: "UTC" } },
                month: { $month: { date: "$soldAt", timezone: "UTC" } },
              },
              propertiesSold: { $sum: 1 },
              totalSalesRevenue: { $sum: safePriceExpr },
              totalCommissionRevenue: { $sum: safeCommissionExpr },
            },
          },
          { $sort: { "_id.year": 1, "_id.month": 1 } },
          {
            $project: {
              _id: 0,
              year: "$_id.year",
              month: "$_id.month",
              propertiesSold: 1,
              totalSalesRevenue: 1,
              totalCommissionRevenue: 1,
            },
          },
        ],
        yearlySales: [
          {
            $group: {
              _id: {
                year: { $year: { date: "$soldAt", timezone: "UTC" } },
              },
              propertiesSold: { $sum: 1 },
              totalSalesRevenue: { $sum: safePriceExpr },
              totalCommissionRevenue: { $sum: safeCommissionExpr },
            },
          },
          { $sort: { "_id.year": 1 } },
          {
            $project: {
              _id: 0,
              year: "$_id.year",
              propertiesSold: 1,
              totalSalesRevenue: 1,
              totalCommissionRevenue: 1,
            },
          },
        ],
      },
    },
  ]);

  return {
    summary: facetResult?.summary?.[0] || {
      totalPropertiesSold: 0,
      totalSalesRevenue: 0,
      totalCommissionRevenue: 0,
    },
    monthlySales: facetResult?.monthlySales || [],
    yearlySales: facetResult?.yearlySales || [],
  };
};

const dashboardRepository = {
  getInventoryMetrics,
  getFilteredSalesSummary,
  getMonthlySalesAggregation,
  getYearlySalesAggregation,
  getFullSalesAnalytics,
};

export default dashboardRepository;
