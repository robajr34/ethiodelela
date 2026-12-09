import dashboardService from "./dashboard.service.js";
import sendResponse from "../../utils/apiResponse.js";

const getDashboardOverview = async (req, res, next) => {
  try {
    const query = req.validated?.query ?? req.query;
    const data = await dashboardService.getDashboardOverview(query);

    return sendResponse(
      res,
      200,
      "Dashboard financial overview retrieved successfully.",
      data,
    );
  } catch (error) {
    next(error);
  }
};

const getSalesOverview = async (req, res, next) => {
  try {
    const query = req.validated?.query ?? req.query;
    const data = await dashboardService.getSalesOverview(query);

    return sendResponse(
      res,
      200,
      "Sales overview retrieved successfully.",
      data,
    );
  } catch (error) {
    next(error);
  }
};

const getMonthlySalesRevenue = async (req, res, next) => {
  try {
    const query = req.validated?.query ?? req.query;
    const data = await dashboardService.getMonthlySalesRevenue(query);

    return sendResponse(
      res,
      200,
      "Monthly sales revenue retrieved successfully.",
      data,
    );
  } catch (error) {
    next(error);
  }
};

const getYearlySalesRevenue = async (req, res, next) => {
  try {
    const query = req.validated?.query ?? req.query;
    const data = await dashboardService.getYearlySalesRevenue(query);

    return sendResponse(
      res,
      200,
      "Yearly sales revenue retrieved successfully.",
      data,
    );
  } catch (error) {
    next(error);
  }
};

const dashboardController = {
  getDashboardOverview,
  getSalesOverview,
  getMonthlySalesRevenue,
  getYearlySalesRevenue,
};

export default dashboardController;
