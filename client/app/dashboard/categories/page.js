"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Edit, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { DASHBOARD_ROUTES } from "@/constants/routes.constants";
import { updateCategorySchema } from "@/features/categories/category.schema";
import { useLanguage } from "@/hooks/useLanguage";
import categoryApi from "@/services/category.api";
import { formatDate } from "@/utils/date.utils";
import {
  extractApiError,
  extractApiFieldErrors,
} from "@/utils/format.utils";
import { validateWithSchema } from "@/utils/validation.utils";
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  Dialog,
  FormField,
  Input,
  Select,
  Textarea,
} from "@/components/ui";

export default function DashboardCategoriesPage() {
  const { t } = useLanguage();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editTarget, setEditTarget] = useState(null);
  const [editName, setEditName] = useState("");
  const [editParent, setEditParent] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editErrors, setEditErrors] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await categoryApi.getCategories();
      setCategories(list || []);
    } catch (err) {
      setError(extractApiError(err, "Failed to load categories."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) loadCategories();
    });
    return () => {
      cancelled = true;
    };
  }, [loadCategories]);

  const openEditDialog = (row) => {
    setEditTarget(row);
    setEditName(row.category || "");
    setEditParent(row.parent?._id || row.parent || "");
    setEditDescription(row.description || "");
    setEditErrors({});
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    if (!editTarget?._id) return;

    const payload = {
      category: editName.trim(),
      parent: editParent || null,
      description: editDescription.trim() || null,
    };

    const validation = validateWithSchema(updateCategorySchema, payload);
    if (!validation.success) {
      setEditErrors(validation.errors);
      return;
    }

    setSavingEdit(true);
    try {
      await categoryApi.updateCategory(editTarget._id, validation.data);
      toast.success(t("categories.updatedToast"));
      setEditTarget(null);
      await loadCategories();
    } catch (err) {
      const fieldErrors = extractApiFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setEditErrors(fieldErrors);
      }
      toast.error(extractApiError(err, "Failed to update category."));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?._id) return;
    setDeleting(true);
    try {
      await categoryApi.deleteCategory(deleteTarget._id);
      toast.success(t("categories.deletedToast"));
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to delete category."));
    } finally {
      setDeleting(false);
    }
  };

  const categoryMap = new Map(categories.map((cat) => [cat._id, cat.category]));

  const columns = [
    {
      key: "category",
      header: t("categories.name"),
      render: (row) => (
        <div>
          <p className="font-medium text-[var(--text)]">{row.category}</p>
          {row.description && (
            <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-secondary)]">
              {row.description}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "slug",
      header: t("categories.slug"),
      render: (row) => (
        <code className="rounded bg-[var(--surface-muted)] px-2 py-0.5 text-xs text-[var(--text-secondary)]">
          {row.slug || "—"}
        </code>
      ),
    },
    {
      key: "parent",
      header: t("categories.parent"),
      render: (row) => {
        const parentName =
          row.parent?.category ||
          (row.parent ? categoryMap.get(row.parent) : null);
        return (
          <span className="text-sm text-[var(--text-secondary)]">
            {parentName || t("common.none")}
          </span>
        );
      },
    },
    {
      key: "isActive",
      header: t("properties.status"),
      render: (row) => (
        <Badge
          variant={row.isActive !== false ? "available" : "inactive"}
          size="sm"
        >
          {row.isActive !== false
            ? t("categories.active")
            : t("categories.inactiveLabel")}
        </Badge>
      ),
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
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => openEditDialog(row)}
            aria-label={t("common.edit")}
          >
            <Edit className="h-4 w-4" />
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

  const parentOptions = categories
    .filter((cat) => cat._id !== editTarget?._id)
    .map((cat) => ({ value: cat._id, label: cat.category }));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text)]">
            {t("categories.title")}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {t("categories.subtitle")}
          </p>
        </div>
        <Link href={DASHBOARD_ROUTES.NEW_CATEGORY}>
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />}>
            {t("dashboard.addCategory")}
          </Button>
        </Link>
      </div>

      <Alert variant="info">{t("categories.backendNote")}</Alert>

      {error && (
        <Alert variant="danger" title="Error loading categories">
          {error}
        </Alert>
      )}

      <DataTable
        columns={columns}
        data={categories}
        isLoading={loading}
        emptyTitle={t("categories.emptyTitle")}
        emptyDescription={t("categories.emptyDescription")}
      />

      <Dialog
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={t("categories.editTitle")}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4" noValidate>
          <FormField
            label={t("categories.name")}
            htmlFor="edit-cat-name"
            required
            error={editErrors.category}
          >
            <Input
              id="edit-cat-name"
              value={editName}
              onChange={(e) => {
                setEditName(e.target.value);
                setEditErrors((prev) => ({ ...prev, category: undefined }));
              }}
              error={Boolean(editErrors.category)}
            />
          </FormField>

          <FormField
            label={t("categories.parent")}
            htmlFor="edit-cat-parent"
            error={editErrors.parent}
          >
            <Select
              id="edit-cat-parent"
              value={editParent}
              onChange={(e) => setEditParent(e.target.value)}
              placeholder={t("common.none")}
              options={parentOptions}
            />
          </FormField>

          <FormField
            label={t("categories.description")}
            htmlFor="edit-cat-desc"
            error={editErrors.description}
          >
            <Textarea
              id="edit-cat-desc"
              rows={3}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              error={Boolean(editErrors.description)}
            />
          </FormField>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditTarget(null)}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" isLoading={savingEdit}>
              {t("common.save")}
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={t("categories.deleteTitle")}
        description={t("categories.deleteConfirm")}
        confirmLabel={t("common.delete")}
        isLoading={deleting}
      />
    </div>
  );
}
