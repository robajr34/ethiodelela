"use client";

import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import { useLanguage } from "@/hooks/useLanguage";
import { Breadcrumb } from "@/components/ui";

export function PropertiesPageHeader() {
  const { t } = useLanguage();

  return (
    <div className="border-b border-[#E6E8E7] bg-[#FFFFFF]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="space-y-2.5">
          <Breadcrumb
            items={[
              { label: t("nav.home"), href: PUBLIC_ROUTES.HOME },
              { label: t("nav.properties") },
            ]}
          />
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B48C58]">
            {t("public.propertiesPage.eyebrow")}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-[#172B35]">
            {t("public.propertiesPage.title")}
          </h1>
          <p className="max-w-2xl text-sm text-[#737D82]">
            {t("public.propertiesPage.subtitle")}
          </p>
        </div>
      </div>
    </div>
  );
}
