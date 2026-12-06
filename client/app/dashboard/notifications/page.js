"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Check } from "lucide-react";
import { toast } from "sonner";
import { PAGINATION_DEFAULTS } from "@/constants/app.constants";
import { DASHBOARD_ROUTES } from "@/constants/routes.constants";
import { useLanguage } from "@/hooks/useLanguage";
import notificationApi from "@/services/notification.api";
import { formatDateTime, formatRelativeTime } from "@/utils/date.utils";
import { extractApiError } from "@/utils/format.utils";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Pagination,
  Select,
  Skeleton,
} from "@/components/ui";

export default function DashboardNotificationsPage() {
  const { t } = useLanguage();

  const [notifications, setNotifications] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: PAGINATION_DEFAULTS.LIMIT,
    totalPages: 0,
  });
  const [readFilter, setReadFilter] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await notificationApi.getNotifications({
        page,
        limit: PAGINATION_DEFAULTS.LIMIT,
        isRead: readFilter || undefined,
      });
      setNotifications(data?.notifications || []);
      setPagination(
        data?.pagination || {
          total: 0,
          page,
          limit: PAGINATION_DEFAULTS.LIMIT,
          totalPages: 0,
        }
      );
    } catch (err) {
      setError(extractApiError(err, "Failed to load notifications."));
    } finally {
      setLoading(false);
    }
  }, [page, readFilter]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadNotifications();
    });
    return () => {
      cancelled = true;
    };
  }, [loadNotifications]);

  const handleMarkAsRead = async (notificationId) => {
    try {
      await notificationApi.markAsRead(notificationId);
      toast.success(t("notifications.markedReadToast"));
      window.dispatchEvent(new Event("ethiodelala:notifications-updated"));
      await loadNotifications();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to mark notification as read."));
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await notificationApi.markAllAsRead();
      toast.success(t("notifications.allReadToast"));
      window.dispatchEvent(new Event("ethiodelala:notifications-updated"));
      await loadNotifications();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to mark all as read."));
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text)]">
            {t("notifications.title")}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {t("notifications.subtitle")}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          isLoading={markingAll}
          onClick={handleMarkAllRead}
          leftIcon={<CheckCheck className="h-4 w-4" />}
        >
          {t("notifications.markAllRead")}
        </Button>
      </div>

      <div className="flex items-center gap-3">
        <div className="w-48">
          <Select
            value={readFilter}
            onChange={(e) => {
              setReadFilter(e.target.value);
              setPage(1);
            }}
            placeholder={t("common.all")}
            options={[
              { value: "false", label: t("status.unread") },
              { value: "true", label: t("status.read") },
            ]}
          />
        </div>
      </div>

      {error && (
        <Alert variant="danger" title="Error loading notifications">
          {error}
        </Alert>
      )}

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={t("notifications.empty")}
          description={t("notifications.emptyDescription")}
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => {
            const inquiry = item.inquiry;
            return (
              <Card
                key={item._id}
                className={
                  !item.isRead ? "border-l-4 border-l-[var(--accent)]" : ""
                }
              >
                <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={item.isRead ? "neutral" : "accent"}
                        size="sm"
                      >
                        {item.isRead ? t("status.read") : t("status.unread")}
                      </Badge>
                      <span className="text-sm font-semibold text-[var(--text)]">
                        {inquiry?.fullName || t("notifications.newInquiry")}
                      </span>
                      {inquiry?.property?.name && (
                        <span className="text-xs text-[var(--text-secondary)]">
                          · {inquiry.property.name}
                        </span>
                      )}
                    </div>

                    {inquiry?.message && (
                      <p className="line-clamp-2 text-sm text-[var(--text-secondary)]">
                        {inquiry.message}
                      </p>
                    )}

                    <p className="text-xs text-[var(--text-secondary)]">
                      {inquiry?.phone ? `${inquiry.phone} · ` : ""}
                      {formatRelativeTime(item.createdAt)} (
                      {formatDateTime(item.createdAt)})
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Link href={DASHBOARD_ROUTES.INQUIRIES}>
                      <Button type="button" variant="outline" size="sm">
                        {t("notifications.viewInquiries")}
                      </Button>
                    </Link>
                    {!item.isRead && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => handleMarkAsRead(item._id)}
                        leftIcon={<Check className="h-3.5 w-3.5" />}
                      >
                        {t("notifications.markRead")}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={setPage}
        previousLabel={t("common.previous")}
        nextLabel={t("common.next")}
      />
    </div>
  );
}
