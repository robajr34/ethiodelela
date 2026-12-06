"use client";

import { useState } from "react";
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
import { createInquirySchema } from "@/features/inquiries/inquiry.schema";
import inquiryApi from "@/services/inquiry.api";
import { extractApiError, extractApiFieldErrors } from "@/utils/format.utils";
import { validateWithSchema } from "@/utils/validation.utils";

export function InquiryForm({
  propertyId = "",
  properties = [],
  propertyStatus = "available",
  allowPropertySelection = false,
}) {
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

    const validation = validateWithSchema(createInquirySchema, {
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
      toast.success("Inquiry submitted. The broker will contact you soon.");
      setSubmitted(true);
      setForm({ fullName: "", phone: "", email: "", message: "" });
      setErrors({});
    } catch (error) {
      const message = extractApiError(error, "Failed to submit inquiry.");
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
      <Alert variant="warning" title="Inquiries Closed">
        This property is currently marked as <strong>{propertyStatus}</strong>{" "}
        and is not accepting new inquiries.
      </Alert>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {submitted && (
        <Alert variant="success" title="Inquiry Received">
          Thank you for reaching out. Your inquiry has been forwarded directly
          to the EthioDelala broker.
        </Alert>
      )}

      {serverError && <Alert variant="danger">{serverError}</Alert>}

      {allowPropertySelection && (
        <FormField
          id="inquiry-property"
          label="Property"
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
            placeholder="Select a property"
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
        label="Full Name"
        required
        error={errors.fullName}
      >
        <Input
          id="inquiry-fullName"
          value={form.fullName}
          onChange={handleChange("fullName")}
          error={Boolean(errors.fullName)}
          placeholder="Abebe Kebede"
        />
      </FormField>

      <FormField
        id="inquiry-phone"
        label="Phone Number"
        required
        error={errors.phone}
      >
        <Input
          id="inquiry-phone"
          type="tel"
          value={form.phone}
          onChange={handleChange("phone")}
          error={Boolean(errors.phone)}
          placeholder="+251911223344"
        />
      </FormField>

      <FormField
        id="inquiry-email"
        label="Email Address"
        hint="Optional"
        error={errors.email}
      >
        <Input
          id="inquiry-email"
          type="email"
          value={form.email}
          onChange={handleChange("email")}
          error={Boolean(errors.email)}
          placeholder="you@example.com"
        />
      </FormField>

      <FormField
        id="inquiry-message"
        label="Message"
        required
        error={errors.message}
      >
        <Textarea
          id="inquiry-message"
          rows={4}
          value={form.message}
          onChange={handleChange("message")}
          error={Boolean(errors.message)}
          placeholder="Ask about availability, viewing times, or pricing details..."
        />
      </FormField>

      <Button
        type="submit"
        variant="primary"
        className="w-full"
        isLoading={submitting}
        leftIcon={<Send className="h-4 w-4" />}
      >
        {submitting ? "Sending Inquiry..." : "Send Inquiry"}
      </Button>
    </form>
  );
}
