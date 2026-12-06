"use client";

import { DASHBOARD_ROUTES } from "@/constants/routes.constants";
import { PropertyForm } from "@/features/properties/property.form";
import { useLanguage } from "@/hooks/useLanguage";
import { Breadcrumb } from "@/components/ui";

export default function NewPropertyPage() {
  const { t } = useLanguage();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="space-y-2">
        <Breadcrumb
          items={[
            { label: t("nav.dashboard"), href: DASHBOARD_ROUTES.ROOT },
            { label: t("nav.properties"), href: DASHBOARD_ROUTES.PROPERTIES },
            { label: t("properties.newTitle") },
          ]}
        />
        <h1 className="text-2xl font-semibold text-[var(--text)]">
          {t("properties.newTitle")}
        </h1>
      </div>

      <PropertyForm mode="create" />
    </div>
  );
}
