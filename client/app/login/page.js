"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Building2, Eye, EyeOff, LockKeyhole } from "lucide-react";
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
} from "@/components/ui";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import { SITE_NAME } from "@/constants/app.constants";
import { GuestOnlyGuard } from "@/features/auth/auth.guard";
import { useLoginForm } from "@/features/auth/auth.hook";
import { useLanguage } from "@/hooks/useLanguage";

export default function LoginPage() {
  const { t } = useLanguage();
  const { isSubmitting, serverError, clearServerError, submitLogin } =
    useLoginForm();

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (serverError) clearServerError();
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
    const result = await submitLogin(form);
    if (!result.ok && result.fieldErrors) {
      setErrors(result.fieldErrors);
    }
  };

  return (
    <GuestOnlyGuard>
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
              <span>{t("auth.backToPublic")}</span>
            </Link>
          </div>

          <Card className="border-[#E6E8E7] shadow-sm">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#172B35] text-[#B48C58]">
                  <LockKeyhole className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle>{t("auth.loginTitle")}</CardTitle>
                  <CardDescription>{t("auth.loginSubtitle")}</CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {serverError && <Alert variant="danger">{serverError}</Alert>}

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
                  error={errors.password}
                >
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={form.password}
                    onChange={handleChange("password")}
                    error={Boolean(errors.password)}
                    placeholder={t("auth.passwordPlaceholder")}
                    rightElement={
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword
                            ? t("auth.hidePassword")
                            : t("auth.showPassword")
                        }
                        className="rounded p-1 text-[var(--text-secondary)] hover:text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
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

                <Button
                  type="submit"
                  className="w-full"
                  isLoading={isSubmitting}
                >
                  {isSubmitting ? t("auth.signingIn") : t("auth.signIn")}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </GuestOnlyGuard>
  );
}
