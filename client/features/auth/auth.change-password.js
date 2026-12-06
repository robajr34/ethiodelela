"use client";

import { useState } from "react";
import { Eye, EyeOff, KeyRound } from "lucide-react";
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
import { useChangePassword } from "@/features/auth/auth.hook";
import { useLanguage } from "@/hooks/useLanguage";

export function ChangePasswordCard() {
  const { t } = useLanguage();
  const {
    isSubmitting,
    serverError,
    clearServerError,
    submitChangePassword,
  } = useChangePassword();

  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);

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
    const result = await submitChangePassword(form);
    if (!result.ok && result.fieldErrors) {
      setErrors(result.fieldErrors);
    }
  };

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[var(--accent)]" />
          <CardTitle>{t("auth.changePassword")}</CardTitle>
        </div>
        <CardDescription>
          Changing your password invalidates active sessions and requires a fresh sign-in.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {serverError && <Alert variant="danger">{serverError}</Alert>}

          <FormField
            id="currentPassword"
            label={t("auth.currentPassword")}
            required
            error={errors.currentPassword}
          >
            <Input
              id="currentPassword"
              type={showCurrent ? "text" : "password"}
              autoComplete="current-password"
              value={form.currentPassword}
              onChange={handleChange("currentPassword")}
              error={Boolean(errors.currentPassword)}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowCurrent((prev) => !prev)}
                  aria-label={showCurrent ? "Hide password" : "Show password"}
                  className="rounded p-1 text-[var(--text-secondary)] hover:text-[var(--text)]"
                >
                  {showCurrent ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              }
            />
          </FormField>

          <FormField
            id="newPassword"
            label={t("auth.newPassword")}
            required
            hint="Use 8 to 72 characters."
            error={errors.newPassword}
          >
            <Input
              id="newPassword"
              type={showNext ? "text" : "password"}
              autoComplete="new-password"
              value={form.newPassword}
              onChange={handleChange("newPassword")}
              error={Boolean(errors.newPassword)}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowNext((prev) => !prev)}
                  aria-label={showNext ? "Hide password" : "Show password"}
                  className="rounded p-1 text-[var(--text-secondary)] hover:text-[var(--text)]"
                >
                  {showNext ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              }
            />
          </FormField>

          <FormField
            id="confirmPassword"
            label="Confirm New Password"
            required
            error={errors.confirmPassword}
          >
            <Input
              id="confirmPassword"
              type={showNext ? "text" : "password"}
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={handleChange("confirmPassword")}
              error={Boolean(errors.confirmPassword)}
            />
          </FormField>

          <div className="pt-2">
            <Button type="submit" isLoading={isSubmitting}>
              {t("auth.changePassword")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
