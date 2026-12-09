"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { DASHBOARD_ROUTES } from "@/constants/routes.constants";
import { PropertyForm } from "@/features/properties/property.form";
import { useLanguage } from "@/hooks/useLanguage";
import propertyApi from "@/services/property.api";
import { extractApiError } from "@/utils/format.utils";
import { Alert, Breadcrumb, Skeleton } from "@/components/ui";

export default function EditPropertyPage() {
  const { id } = useParams();
  const { t } = useLanguage();

  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return undefined;
    let active = true;
    propertyApi
      .getAdminPropertyById(id)
      .then((data) => {
        if (active) setProperty(data);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, "Failed to load property."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="space-y-2">
        <Breadcrumb
          items={[
            { label: t("nav.dashboard"), href: DASHBOARD_ROUTES.ROOT },
            { label: t("nav.properties"), href: DASHBOARD_ROUTES.PROPERTIES },
            { label: property?.name || t("properties.editTitle") },
          ]}
        />
        <h1 className="text-2xl font-semibold text-[var(--text)]">
          {t("properties.editTitle")}
        </h1>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      ) : error ? (
        <Alert variant="danger" title="Error loading property">
          {error}
        </Alert>
      ) : property ? (
        <PropertyForm mode="edit" initialProperty={property} />
      ) : null}
    </div>
  );
}
