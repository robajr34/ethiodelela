"use client";

import { useMemo, useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import {
  Alert,
  Button,
  FormField,
  Input,
  Select,
  Textarea,
} from "@/components/ui";
import { buildCreateInquirySchema } from "@/features/inquiries/inquiry.schema";
import { useLanguage } from "@/hooks/useLanguage";
import inquiryApi from "@/services/inquiry.api";
import { extractApiError, extractApiFieldErrors } from "@/utils/format.utils";
import { validateWithSchema } from "@/utils/validation.utils";

export function InquiryForm({
  propertyId = "",
  properties = [],
  propertyStatus = "available",
  allowPropertySelection = false,
}) {
  const { t } = useLanguage();
  const [selectedPropertyId, setSelectedPropertyId] = useState(propertyId);
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    message: "",
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const schema = useMemo(() => buildCreateInquirySchema(t), [t]);
  const isIneligible =
    !allowPropertySelection && propertyStatus !== "available";

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (serverError) setServerError("");
    if (submitted) setSubmitted(false);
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

    const activePropertyId = allowPropertySelection
      ? selectedPropertyId
      : propertyId;

    const validation = validateWithSchema(schema, {
      property: activePropertyId,
      ...form,
    });

    if (!validation.success) {
      setErrors(validation.errors);
      return;
    }

    const payload = {
      property: validation.data.property,
      fullName: validation.data.fullName,
      phone: validation.data.phone,
      message: validation.data.message,
      ...(validation.data.email ? { email: validation.data.email } : {}),
    };

    setSubmitting(true);
    try {
      await inquiryApi.createInquiry(payload);
      toast.success(t("public.inquiryForm.submitSuccessToast"));
      setSubmitted(true);
      setForm({ fullName: "", phone: "", email: "", message: "" });
      setErrors({});
    } catch (error) {
      const message = extractApiError(
        error,
        t("public.inquiryForm.submitErrorDefault"),
      );
      setServerError(message);
      const fieldErrors = extractApiFieldErrors(error);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      }
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (isIneligible) {
    return (
      <Alert variant="warning" title={t("public.inquiryForm.closedTitle")}>
        {t("public.inquiryForm.closedMessage", {
          status: t(`status.${propertyStatus}`, propertyStatus),
        })}
      </Alert>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {submitted && (
        <Alert variant="success" title={t("public.inquiryForm.receivedTitle")}>
          {t("public.inquiryForm.receivedMessage")}
        </Alert>
      )}

      {serverError && <Alert variant="danger">{serverError}</Alert>}

      {allowPropertySelection && (
        <FormField
          id="inquiry-property"
          label={t("public.inquiryForm.propertyLabel")}
          required
          error={errors.property}
        >
          <Select
            id="inquiry-property"
            value={selectedPropertyId}
            onChange={(e) => {
              setSelectedPropertyId(e.target.value);
              if (errors.property) {
                setErrors((prev) => {
                  const next = { ...prev };
                  delete next.property;
                  return next;
                });
              }
            }}
            placeholder={t("public.inquiryForm.propertyPlaceholder")}
            emptyMessage={t("common.noOptionsAvailable")}
            error={Boolean(errors.property)}
            options={properties.map((item) => ({
              value: item._id,
              label: item.name,
            }))}
          />
        </FormField>
      )}

      <FormField
        id="inquiry-fullName"
        label={t("public.inquiryForm.fullNameLabel")}
        required
        error={errors.fullName}
      >
        <Input
          id="inquiry-fullName"
          value={form.fullName}
          onChange={handleChange("fullName")}
          error={Boolean(errors.fullName)}
          placeholder={t("public.inquiryForm.fullNamePlaceholder")}
        />
      </FormField>

      <FormField
        id="inquiry-phone"
        label={t("public.inquiryForm.phoneLabel")}
        required
        error={errors.phone}
      >
        <Input
          id="inquiry-phone"
          type="tel"
          value={form.phone}
          onChange={handleChange("phone")}
          error={Boolean(errors.phone)}
          placeholder={t("public.inquiryForm.phonePlaceholder")}
        />
      </FormField>

      <FormField
        id="inquiry-email"
        label={t("public.inquiryForm.emailLabel")}
        hint={t("common.optional")}
        error={errors.email}
      >
        <Input
          id="inquiry-email"
          type="email"
          value={form.email}
          onChange={handleChange("email")}
          error={Boolean(errors.email)}
          placeholder={t("public.inquiryForm.emailPlaceholder")}
        />
      </FormField>

      <FormField
        id="inquiry-message"
        label={t("public.inquiryForm.messageLabel")}
        required
        error={errors.message}
      >
        <Textarea
          id="inquiry-message"
          rows={4}
          value={form.message}
          onChange={handleChange("message")}
          error={Boolean(errors.message)}
          placeholder={t("public.inquiryForm.messagePlaceholder")}
        />
      </FormField>

      <Button
        type="submit"
        variant="primary"
        className="w-full"
        isLoading={submitting}
        leftIcon={<Send className="h-4 w-4" />}
      >
        {submitting
          ? t("public.inquiryForm.sending")
          : t("public.inquiryForm.send")}
      </Button>
    </form>
  );
}
