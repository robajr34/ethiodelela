import { z } from "zod";

export const DASHBOARD_PERIODS = [
  "this_month",
  "last_month",
  "this_year",
  "last_year",
  "all_time",
  "custom",
];

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export const parseValidatedDate = (rawValue, boundary = "start") => {
  if (typeof rawValue !== "string") return null;
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  const dateOnlyMatch = DATE_ONLY_REGEX.exec(trimmed);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);

    if (month < 1 || month > 12 || day < 1 || day > 31) {
      return null;
    }

    const hours = boundary === "end" ? 23 : 0;
    const minutes = boundary === "end" ? 59 : 0;
    const seconds = boundary === "end" ? 59 : 0;
    const ms = boundary === "end" ? 999 : 0;

    const candidate = new Date(
      Date.UTC(year, month - 1, day, hours, minutes, seconds, ms),
    );

    if (
      candidate.getUTCFullYear() !== year ||
      candidate.getUTCMonth() !== month - 1 ||
      candidate.getUTCDate() !== day
    ) {
      return null;
    }

    return candidate;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
};

export const dashboardQueryValidator = z
  .object({
    period: z
      .enum(DASHBOARD_PERIODS, {
        message: `Period must be one of: ${DASHBOARD_PERIODS.join(", ")}.`,
      })
      .optional(),
    startDate: z.string().trim().min(1, "Start date cannot be empty.").optional(),
    endDate: z.string().trim().min(1, "End date cannot be empty.").optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const effectivePeriod =
      data.period ||
      (data.startDate || data.endDate ? "custom" : "all_time");

    let parsedStart = null;
    let parsedEnd = null;

    if (data.startDate !== undefined) {
      parsedStart = parseValidatedDate(data.startDate, "start");
      if (!parsedStart) {
        ctx.addIssue({
          code: "custom",
          path: ["startDate"],
          message: "Invalid startDate. Use YYYY-MM-DD or an ISO-8601 date.",
        });
      }
    }

    if (data.endDate !== undefined) {
      parsedEnd = parseValidatedDate(data.endDate, "end");
      if (!parsedEnd) {
        ctx.addIssue({
          code: "custom",
          path: ["endDate"],
          message: "Invalid endDate. Use YYYY-MM-DD or an ISO-8601 date.",
        });
      }
    }

    if (effectivePeriod === "custom" && !data.startDate && !data.endDate) {
      ctx.addIssue({
        code: "custom",
        path: ["startDate"],
        message: "Custom date range requires startDate and endDate.",
      });
    }

    if (effectivePeriod === "custom" && (!data.startDate || !data.endDate)) {
      if (!data.startDate && data.endDate) {
        ctx.addIssue({
          code: "custom",
          path: ["startDate"],
          message: "startDate is required for a custom date range.",
        });
      }
      if (data.startDate && !data.endDate) {
        ctx.addIssue({
          code: "custom",
          path: ["endDate"],
          message: "endDate is required for a custom date range.",
        });
      }
    }

    if (parsedStart && parsedEnd && parsedStart.getTime() > parsedEnd.getTime()) {
      ctx.addIssue({
        code: "custom",
        path: ["startDate"],
        message: "startDate cannot be after endDate.",
      });
    }
  });
