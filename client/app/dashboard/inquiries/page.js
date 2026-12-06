"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Mail, Phone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  INQUIRY_STATUSES,
  PAGINATION_DEFAULTS,
} from "@/constants/app.constants";
import { DASHBOARD_ROUTES } from "@/constants/routes.constants";
import { useLanguage } from "@/hooks/useLanguage";
import inquiryApi from "@/services/inquiry.api";
import { formatDateTime, formatRelativeTime } from "@/utils/date.utils";
import { extractApiError } from "@/utils/format.utils";
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  Dialog,
  Pagination,
  Select,
} from "@/components/ui";

const STATUS_BADGE_MAP = {
  new: "info",
  contacted: "reserved",
  closed: "available",
  spam: "danger",
};

export default function DashboardInquiriesPage() {
  const { t } = useLanguage();

  const [inquiries, setInquiries] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: PAGINATION_DEFAULTS.LIMIT,
    totalPages: 0,
  });
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedInquiry, setSelectedInquiry] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadInquiries = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await inquiryApi.getInquiries({
        page,
        limit: PAGINATION_DEFAULTS.LIMIT,
        status: statusFilter || undefined,
      });
      setInquiries(data?.inquiries || []);
      setPagination(
        data?.pagination || {
          total: 0,
          page,
          limit: PAGINATION_DEFAULTS.LIMIT,
          totalPages: 0,
        }
      );
    } catch (err) {
      setError(extractApiError(err, "Failed to load inquiries."));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadInquiries();
    });
    return () => {
      cancelled = true;
    };
  }, [loadInquiries]);

  const handleStatusChange = async (inquiryId, nextStatus) => {
    setUpdatingStatus(true);
    try {
      const updated = await inquiryApi.updateInquiryStatus(inquiryId, nextStatus);
      toast.success(t("inquiries.statusUpdatedToast"));
      if (selectedInquiry?._id === inquiryId) {
        setSelectedInquiry(updated);
      }
      await loadInquiries();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to update inquiry status."));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?._id) return;
    setDeleting(true);
    try {
      await inquiryApi.deleteInquiry(deleteTarget._id);
      toast.success(t("inquiries.deletedToast"));
      if (selectedInquiry?._id === deleteTarget._id) {
        setSelectedInquiry(null);
      }
      setDeleteTarget(null);
      window.dispatchEvent(new Event("ethiodelala:notifications-updated"));
      await loadInquiries();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to delete inquiry."));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: "fullName",
      header: t("inquiries.sender"),
      render: (row) => (
        <div>
          <p className="font-medium text-[var(--text)]">{row.fullName}</p>
          <p className="text-xs text-[var(--text-secondary)]">
            {row.phone}
            {row.email ? ` · ${row.email}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "property",
      header: t("inquiries.property"),
      render: (row) =>
        row.property?._id ? (
          <Link
            href={DASHBOARD_ROUTES.EDIT_PROPERTY(row.property._id)}
            className="text-sm font-medium text-[var(--primary)] hover:underline"
          >
            {row.property.name}
          </Link>
        ) : (
          <span className="text-sm text-[var(--text-secondary)]">—</span>
        ),
    },
    {
      key: "message",
      header: t("inquiries.message"),
      render: (row) => (
        <p className="max-w-xs line-clamp-2 text-xs text-[var(--text-secondary)]">
          {row.message}
        </p>
      ),
    },
    {
      key: "status",
      header: t("properties.status"),
      render: (row) => (
        <Badge variant={STATUS_BADGE_MAP[row.status] || "neutral"} size="sm">
          {t(`status.${row.status}`)}
        </Badge>
      ),
    },
    {
      key: "createdAt",
      header: t("inquiries.received"),
      render: (row) => (
        <span className="text-xs text-[var(--text-secondary)] whitespace-nowrap">
          {formatRelativeTime(row.createdAt)}
        </span>
      ),
    },
    {
      key: "actions",
      header: t("common.actions"),
      headerClassName: "text-right",
      cellClassName: "text-right",
      render: (row) => (
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSelectedInquiry(row)}
            leftIcon={<Eye className="h-3.5 w-3.5" />}
          >
            Inspect
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setDeleteTarget(row)}
            aria-label={t("common.delete")}
          >
            <Trash2 className="h-4 w-4 text-[var(--status-danger-fg)]" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--text)]">
          {t("inquiries.title")}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {t("inquiries.subtitle")}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="w-52">
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            placeholder={`${t("properties.status")}: ${t("common.all")}`}
            options={Object.values(INQUIRY_STATUSES).map((st) => ({
              value: st,
              label: t(`status.${st}`),
            }))}
          />
        </div>
        {statusFilter && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setStatusFilter("");
              setPage(1);
            }}
          >
            {t("common.clearFilters")}
          </Button>
        )}
      </div>

      {error && (
        <Alert variant="danger" title="Error loading inquiries">
          {error}
        </Alert>
      )}

      <DataTable
        columns={columns}
        data={inquiries}
        isLoading={loading}
        emptyTitle={t("inquiries.emptyTitle")}
        emptyDescription={t("inquiries.emptyDescription")}
      />

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={setPage}
        previousLabel={t("common.previous")}
        nextLabel={t("common.next")}
      />

      <Dialog
        open={Boolean(selectedInquiry)}
        onClose={() => setSelectedInquiry(null)}
        title={t("inquiries.detailTitle")}
        maxWidth="max-w-xl"
      >
        {selectedInquiry && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div>
                <p className="text-base font-semibold text-[var(--text)]">
                  {selectedInquiry.fullName}
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  {formatDateTime(selectedInquiry.createdAt)}
                </p>
              </div>
              <Badge
                variant={STATUS_BADGE_MAP[selectedInquiry.status] || "neutral"}
              >
                {t(`status.${selectedInquiry.status}`)}
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  {t("inquiries.phone")}
                </p>
                <a
                  href={`tel:${String(selectedInquiry.phone).replace(/\s+/g, "")}`}
                  className="mt-0.5 inline-flex items-center gap-1.5 font-medium text-[var(--primary)] hover:underline"
                >
                  <Phone className="h-3.5 w-3.5" />
                  {selectedInquiry.phone}
                </a>
              </div>
              <div>
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  {t("inquiries.email")}
                </p>
                {selectedInquiry.email ? (
                  <a
                    href={`mailto:${selectedInquiry.email}`}
                    className="mt-0.5 inline-flex items-center gap-1.5 font-medium text-[var(--primary)] hover:underline"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    {selectedInquiry.email}
                  </a>
                ) : (
                  <p className="mt-0.5 text-[var(--text-secondary)]">—</p>
                )}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                {t("inquiries.property")}
              </p>
              {selectedInquiry.property?._id ? (
                <Link
                  href={DASHBOARD_ROUTES.EDIT_PROPERTY(
                    selectedInquiry.property._id
                  )}
                  className="mt-0.5 inline-block font-medium text-[var(--primary)] hover:underline"
                >
                  {selectedInquiry.property.name}
                </Link>
              ) : (
                <p className="mt-0.5 text-[var(--text-secondary)]">—</p>
              )}
            </div>

            <div>
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                {t("inquiries.message")}
              </p>
              <div className="mt-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)]/40 p-3.5 whitespace-pre-line text-[var(--text)]">
                {selectedInquiry.message}
              </div>
            </div>

            <div className="border-t border-[var(--border)] pt-4">
              <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                {t("inquiries.updateStatus")}
              </p>
              <div className="flex flex-wrap gap-2">
                {Object.values(INQUIRY_STATUSES).map((st) => (
                  <Button
                    key={st}
                    type="button"
                    size="sm"
                    variant={selectedInquiry.status === st ? "primary" : "outline"}
                    disabled={updatingStatus || selectedInquiry.status === st}
                    onClick={() => handleStatusChange(selectedInquiry._id, st)}
                  >
                    {t(`status.${st}`)}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )}
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={t("inquiries.deleteTitle")}
        description={t("inquiries.deleteConfirm")}
        confirmLabel={t("common.delete")}
        isLoading={deleting}
      />
    </div>
  );
}
