"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DASHBOARD_ROUTES } from "@/constants/routes.constants";
import { createCategorySchema } from "@/features/categories/category.schema";
import { useLanguage } from "@/hooks/useLanguage";
import categoryApi from "@/services/category.api";
import {
  extractApiError,
  extractApiFieldErrors,
} from "@/utils/format.utils";
import { validateWithSchema } from "@/utils/validation.utils";
import {
  Alert,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  Select,
  Textarea,
} from "@/components/ui";

export default function NewCategoryPage() {
  const router = useRouter();
  const { t } = useLanguage();

  const [categories, setCategories] = useState([]);
  const [name, setName] = useState("");
  const [parent, setParent] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    categoryApi
      .getCategories()
      .then((list) => {
        if (active) setCategories(list || []);
      })
      .catch((err) => {
        if (active) {
          toast.error(extractApiError(err, "Failed to load parent categories."));
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError("");

    const payload = {
      category: name.trim(),
      parent: parent || null,
      description: description.trim() || null,
    };

    const validation = validateWithSchema(createCategorySchema, payload);
    if (!validation.success) {
      setErrors(validation.errors);
      return;
    }

    setSubmitting(true);
    try {
      await categoryApi.createCategory(validation.data);
      toast.success(t("categories.createdToast"));
      router.push(DASHBOARD_ROUTES.CATEGORIES);
    } catch (err) {
      const fieldErrors = extractApiFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      }
      const message = extractApiError(err, "Failed to create category.");
      setServerError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2">
        <Breadcrumb
          items={[
            { label: t("nav.dashboard"), href: DASHBOARD_ROUTES.ROOT },
            { label: t("nav.categories"), href: DASHBOARD_ROUTES.CATEGORIES },
            { label: t("categories.newTitle") },
          ]}
        />
        <h1 className="text-2xl font-semibold text-[var(--text)]">
          {t("categories.newTitle")}
        </h1>
      </div>

      {serverError && (
        <Alert variant="danger" title="Error creating category">
          {serverError}
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t("categories.newTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <FormField
              label={t("categories.name")}
              htmlFor="cat-name"
              required
              error={errors.category}
            >
              <Input
                id="cat-name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrors((prev) => ({ ...prev, category: undefined }));
                }}
                placeholder="Residential Villas"
                error={Boolean(errors.category)}
              />
            </FormField>

            <FormField
              label={t("categories.parent")}
              htmlFor="cat-parent"
              error={errors.parent}
            >
              <Select
                id="cat-parent"
                value={parent}
                onChange={(e) => setParent(e.target.value)}
                placeholder={t("common.none")}
                options={categories.map((cat) => ({
                  value: cat._id,
                  label: cat.category,
                }))}
              />
            </FormField>

            <FormField
              label={t("categories.description")}
              htmlFor="cat-description"
              error={errors.description}
            >
              <Textarea
                id="cat-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional category summary for visitors..."
                error={Boolean(errors.description)}
              />
            </FormField>

            <div className="flex justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(DASHBOARD_ROUTES.CATEGORIES)}
              >
                {t("common.cancel")}
              </Button>
              <Button type="submit" isLoading={submitting}>
                {t("common.create")}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
