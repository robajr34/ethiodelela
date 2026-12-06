"use client";

import { SUPPORTED_LANGUAGES, THEME_OPTIONS } from "@/constants/app.constants";
import { DASHBOARD_ROUTES } from "@/constants/routes.constants";
import { ChangePasswordCard } from "@/features/auth/auth.change-password";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import { useTheme } from "@/hooks/useTheme";
import { formatDateTime } from "@/utils/date.utils";
import {
  Avatar,
  Breadcrumb,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  RadioGroup,
} from "@/components/ui";

export default function DashboardSettingsPage() {
  const { admin } = useAuth();
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();

  const fullName =
    [admin?.firstName, admin?.lastName].filter(Boolean).join(" ") ||
    "Administrator";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-2">
        <Breadcrumb
          items={[
            { label: t("nav.dashboard"), href: DASHBOARD_ROUTES.ROOT },
            { label: t("nav.settings") },
          ]}
        />
        <h1 className="text-2xl font-semibold text-[var(--text)]">
          {t("settings.title")}
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          {t("settings.subtitle")}
        </p>
      </div>

      {/* Admin Profile */}
      <Card>
        <CardHeader>
          <CardTitle>{t("settings.accountTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <Avatar name={fullName} size="lg" />
            <div>
              <p className="text-base font-semibold text-[var(--text)]">
                {fullName}
              </p>
              <p className="text-sm text-[var(--text-secondary)]">
                {admin?.email}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Role: {admin?.role || "admin"} · {t("dashboard.lastLogin")}:{" "}
                {formatDateTime(admin?.lastLoginAt)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Theme & Language Preferences (exclusively here) */}
      <Card>
        <CardHeader>
          <CardTitle>{t("settings.appearanceTitle")}</CardTitle>
          <CardDescription>{t("settings.savedLocalNote")}</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="space-y-2.5">
            <p className="text-sm font-medium text-[var(--text)]">
              {t("settings.themeLabel")}
            </p>
            <RadioGroup
              name="dashboard-theme"
              value={theme}
              onChange={setTheme}
              options={[
                { value: THEME_OPTIONS.LIGHT, label: t("settings.themeLight") },
                { value: THEME_OPTIONS.DARK, label: t("settings.themeDark") },
                {
                  value: THEME_OPTIONS.SYSTEM,
                  label: t("settings.themeSystem"),
                },
              ]}
            />
          </div>

          <div className="space-y-2.5">
            <p className="text-sm font-medium text-[var(--text)]">
              {t("settings.languageLabel")}
            </p>
            <RadioGroup
              name="dashboard-language"
              value={language}
              onChange={setLanguage}
              options={[
                {
                  value: SUPPORTED_LANGUAGES.EN,
                  label: t("settings.languageEn"),
                },
                {
                  value: SUPPORTED_LANGUAGES.AM,
                  label: t("settings.languageAm"),
                },
              ]}
            />
          </div>
        </CardContent>
      </Card>

      {/* Password Change */}
      <ChangePasswordCard />
    </div>
  );
}
