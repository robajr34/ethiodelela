"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Edit, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  PAGINATION_DEFAULTS,
  PROPERTY_STATUSES,
} from "@/constants/app.constants";
import { DASHBOARD_ROUTES } from "@/constants/routes.constants";
import { useLanguage } from "@/hooks/useLanguage";
import categoryApi from "@/services/category.api";
import propertyApi from "@/services/property.api";
import { formatDate } from "@/utils/date.utils";
import {
  extractApiError,
  formatLocation,
  formatPriceETB,
} from "@/utils/format.utils";
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  Pagination,
  Select,
} from "@/components/ui";

export default function DashboardPropertiesPage() {
  const { t } = useLanguage();

  const [properties, setProperties] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: PAGINATION_DEFAULTS.LIMIT,
    totalPages: 0,
  });

  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProperties = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await propertyApi.getAdminProperties({
        page,
        limit: PAGINATION_DEFAULTS.LIMIT,
        status: statusFilter || undefined,
        category: categoryFilter || undefined,
      });
      setProperties(data?.properties || []);
      setPagination(
        data?.pagination || {
          total: 0,
          page,
          limit: PAGINATION_DEFAULTS.LIMIT,
          totalPages: 0,
        }
      );
    } catch (err) {
      setError(extractApiError(err, "Failed to load properties."));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, categoryFilter]);

  useEffect(() => {
    let active = true;
    categoryApi
      .getCategories()
      .then((list) => {
        if (active) setCategories(list || []);
      })
      .catch((err) => {
        if (active) {
          toast.error(extractApiError(err, "Failed to load category filter options."));
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadProperties();
    });
    return () => {
      cancelled = true;
    };
  }, [loadProperties]);

  const handleQuickMarkSold = async (row) => {
    try {
      await propertyApi.updatePropertyStatus(row._id, PROPERTY_STATUSES.SOLD);
      toast.success(t("properties.statusUpdatedToast"));
      await loadProperties();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to update status."));
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?._id) return;
    setDeleting(true);
    try {
      await propertyApi.deleteProperty(deleteTarget._id);
      toast.success(t("properties.deletedToast"));
      setDeleteTarget(null);
      await loadProperties();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to delete property."));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: "name",
      header: t("properties.name"),
      render: (row) => (
        <div className="min-w-[180px]">
          <Link
            href={DASHBOARD_ROUTES.EDIT_PROPERTY(row._id)}
            className="font-medium text-[var(--text)] hover:text-[var(--primary)] hover:underline"
          >
            {row.name}
          </Link>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {formatLocation(row.location)}
          </p>
        </div>
      ),
    },
    {
      key: "category",
      header: t("properties.category"),
      render: (row) => (
        <span className="text-sm text-[var(--text-secondary)]">
          {row.category?.category || "—"}
        </span>
      ),
    },
    {
      key: "price",
      header: t("properties.price"),
      render: (row) => (
        <span className="font-medium text-[var(--text)] whitespace-nowrap tabular-nums">
          {formatPriceETB(row.price)}
        </span>
      ),
    },
    {
      key: "commissionAmount",
      header: "Commission",
      render: (row) => (
        <span className="text-xs font-medium text-[var(--accent)] whitespace-nowrap tabular-nums">
          {formatPriceETB(row.commissionAmount ?? 0)}
        </span>
      ),
    },
    {
      key: "status",
      header: t("properties.status"),
      render: (row) => (
        <Badge variant={row.status} size="sm">
          {t(`status.${row.status}`)}
        </Badge>
      ),
    },
    {
      key: "views",
      header: t("properties.views"),
      render: (row) => row.statistics?.views ?? 0,
    },
    {
      key: "createdAt",
      header: "Created",
      render: (row) => (
        <span className="text-xs text-[var(--text-secondary)] whitespace-nowrap">
          {formatDate(row.createdAt)}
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
          {row.status !== PROPERTY_STATUSES.SOLD && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleQuickMarkSold(row)}
            >
              {t("properties.markSold")}
            </Button>
          )}
          <Link href={DASHBOARD_ROUTES.EDIT_PROPERTY(row._id)}>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={t("common.edit")}
            >
              <Edit className="h-4 w-4" />
            </Button>
          </Link>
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text)]">
            {t("properties.title")}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {t("properties.subtitle")}
          </p>
        </div>
        <Link href={DASHBOARD_ROUTES.NEW_PROPERTY}>
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />}>
            {t("dashboard.addProperty")}
          </Button>
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="w-48">
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            placeholder={`${t("properties.status")}: ${t("common.all")}`}
            options={Object.values(PROPERTY_STATUSES).map((st) => ({
              value: st,
              label: t(`status.${st}`),
            }))}
          />
        </div>
        <div className="w-56">
          <Select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            placeholder={`${t("properties.category")}: ${t("common.all")}`}
            options={categories.map((cat) => ({
              value: cat._id,
              label: cat.category,
            }))}
          />
        </div>
        {(statusFilter || categoryFilter) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setStatusFilter("");
              setCategoryFilter("");
              setPage(1);
            }}
          >
            {t("common.clearFilters")}
          </Button>
        )}
      </div>

      {error && (
        <Alert variant="danger" title="Error loading properties">
          {error}
        </Alert>
      )}

      <DataTable
        columns={columns}
        data={properties}
        isLoading={loading}
        emptyTitle={t("properties.emptyTitle")}
        emptyDescription={t("properties.emptyDescription")}
      />

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        onPageChange={setPage}
        previousLabel={t("common.previous")}
        nextLabel={t("common.next")}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={t("properties.deleteTitle")}
        description={t("properties.deleteConfirm")}
        confirmLabel={t("common.delete")}
        isLoading={deleting}
      />
    </div>
  );
}
