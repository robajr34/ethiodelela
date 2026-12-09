import { Router } from "express";
import dashboardController from "./dashboard.controller.js";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import validate from "../../middlewares/validate.middleware.js";
import { dashboardQueryValidator } from "./dashboard.validation.js";

const router = Router();

router.use(authenticate, authorize("admin"));

router.get(
  "/",
  validate({ query: dashboardQueryValidator }),
  dashboardController.getDashboardOverview,
);

router.get(
  "/overview",
  validate({ query: dashboardQueryValidator }),
  dashboardController.getDashboardOverview,
);

router.get(
  "/sales-overview",
  validate({ query: dashboardQueryValidator }),
  dashboardController.getSalesOverview,
);

router.get(
  "/monthly-revenue",
  validate({ query: dashboardQueryValidator }),
  dashboardController.getMonthlySalesRevenue,
);

router.get(
  "/yearly-revenue",
  validate({ query: dashboardQueryValidator }),
  dashboardController.getYearlySalesRevenue,
);

export default router;
