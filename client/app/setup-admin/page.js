"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Building2, Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  LoadingSpinner,
} from "@/components/ui";
import { SITE_NAME } from "@/constants/app.constants";
import { AUTH_ROUTES, PUBLIC_ROUTES } from "@/constants/routes.constants";
import { useAdminSetup } from "@/features/auth/auth.hook";
import { useLanguage } from "@/hooks/useLanguage";

export default function SetupAdminPage() {
  const { t } = useLanguage();
  const {
    status,
    statusMessage,
    submitting,
    checkSetupStatus,
    submitInitialSetup,
  } = useAdminSetup();

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    setupSecret: "",
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showSecret, setShowSecret] = useState(false);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (serverError) setServerError("");
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError("");
    const result = await submitInitialSetup(form);
    if (!result.ok) {
      if (result.fieldErrors) setErrors(result.fieldErrors);
      if (result.serverError) setServerError(result.serverError);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F7F5] px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Link
            href={PUBLIC_ROUTES.HOME}
            className="inline-flex items-center gap-2.5 text-[#172B35]"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#172B35] text-[#B48C58]">
              <Building2 className="h-5 w-5" />
            </span>
            <span className="text-xl font-semibold tracking-tight">
              {SITE_NAME}
            </span>
          </Link>
          <Link
            href={PUBLIC_ROUTES.HOME}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#737D82] transition-colors hover:text-[#172B35]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to public listings</span>
          </Link>
        </div>

        <Card className="border-[#E6E8E7] shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#172B35] text-[#B48C58]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <CardTitle>{t("auth.setupTitle")}</CardTitle>
                <CardDescription>{t("auth.setupSubtitle")}</CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            {status === "checking" && (
              <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
                <LoadingSpinner size="lg" />
                <p className="text-sm text-[var(--text-secondary)]">
                  Checking administrator setup status...
                </p>
              </div>
            )}

            {status === "exists" && (
              <div className="space-y-4">
                <Alert variant="warning" title={t("auth.adminExistsTitle")}>
                  {statusMessage || t("auth.adminExistsMessage")}
                </Alert>
                <Link
                  href={AUTH_ROUTES.LOGIN}
                  className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-[var(--primary)] px-4 text-sm font-medium text-[var(--primary-foreground)] transition-colors hover:bg-[var(--primary-hover)]"
                >
                  {t("auth.goToLogin")}
                </Link>
              </div>
            )}

            {status === "error" && (
              <div className="space-y-4">
                <Alert variant="danger" title="Unable to Load Setup Status">
                  {statusMessage}
                </Alert>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={checkSetupStatus}
                >
                  {t("common.retry")}
                </Button>
              </div>
            )}

            {status === "required" && (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {serverError && <Alert variant="danger">{serverError}</Alert>}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField
                    id="firstName"
                    label={t("auth.firstName")}
                    required
                    error={errors.firstName}
                  >
                    <Input
                      id="firstName"
                      name="firstName"
                      autoComplete="given-name"
                      value={form.firstName}
                      onChange={handleChange("firstName")}
                      error={Boolean(errors.firstName)}
                      placeholder="Abebe"
                    />
                  </FormField>

                  <FormField
                    id="lastName"
                    label={t("auth.lastName")}
                    required
                    error={errors.lastName}
                  >
                    <Input
                      id="lastName"
                      name="lastName"
                      autoComplete="family-name"
                      value={form.lastName}
                      onChange={handleChange("lastName")}
                      error={Boolean(errors.lastName)}
                      placeholder="Kebede"
                    />
                  </FormField>
                </div>

                <FormField
                  id="email"
                  label={t("auth.email")}
                  required
                  error={errors.email}
                >
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={handleChange("email")}
                    error={Boolean(errors.email)}
                    placeholder="admin@ethiodelala.com"
                  />
                </FormField>

                <FormField
                  id="password"
                  label={t("auth.password")}
                  required
                  hint="Minimum 8 characters."
                  error={errors.password}
                >
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={handleChange("password")}
                    error={Boolean(errors.password)}
                    placeholder="At least 8 characters"
                    rightElement={
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        className="rounded p-1 text-[var(--text-secondary)] hover:text-[var(--text)]"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    }
                  />
                </FormField>

                <FormField
                  id="setupSecret"
                  label={t("auth.setupSecret")}
                  required
                  error={errors.setupSecret}
                >
                  <Input
                    id="setupSecret"
                    name="setupSecret"
                    type={showSecret ? "text" : "password"}
                    autoComplete="off"
                    value={form.setupSecret}
                    onChange={handleChange("setupSecret")}
                    error={Boolean(errors.setupSecret)}
                    leftElement={<KeyRound className="h-4 w-4" />}
                    placeholder="Enter server ADMIN_SETUP_SECRET"
                    rightElement={
                      <button
                        type="button"
                        onClick={() => setShowSecret((prev) => !prev)}
                        aria-label={
                          showSecret ? "Hide setup secret" : "Show setup secret"
                        }
                        className="rounded p-1 text-[var(--text-secondary)] hover:text-[var(--text)]"
                      >
                        {showSecret ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    }
                  />
                </FormField>

                <Button
                  type="submit"
                  variant="accent"
                  className="w-full"
                  isLoading={submitting}
                >
                  {submitting
                    ? t("auth.creatingAdmin")
                    : t("auth.createAdmin")}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
