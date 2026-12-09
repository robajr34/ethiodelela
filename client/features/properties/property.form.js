"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Lock, Plus, RefreshCw, Trash2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import {
  IMAGE_UPLOAD_CONSTRAINTS,
  PROPERTY_STATUSES,
} from "@/constants/app.constants";
import { DASHBOARD_ROUTES } from "@/constants/routes.constants";
import {
  createPropertySchema,
  updatePropertySchema,
} from "@/features/properties/property.schema";
import { useLanguage } from "@/hooks/useLanguage";
import categoryApi from "@/services/category.api";
import propertyApi from "@/services/property.api";
import {
  extractApiError,
  extractApiFieldErrors,
} from "@/utils/format.utils";
import { validateWithSchema } from "@/utils/validation.utils";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  ConfirmDialog,
  FormField,
  ImageUploader,
  Input,
  Select,
  Textarea,
} from "@/components/ui";

const toInitialSpecRows = (specs) => {
  if (!specs || typeof specs !== "object") return [];
  return Object.entries(specs).map(([key, value], index) => ({
    id: `spec-${index}-${key}`,
    key,
    value: value === null || value === undefined ? "" : String(value),
  }));
};

const parseSpecValue = (raw) => {
  const trimmed = String(raw ?? "").trim();
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (trimmed !== "" && !Number.isNaN(Number(trimmed))) {
    return Number(trimmed);
  }
  return trimmed;
};

export function PropertyForm({ mode = "create", initialProperty = null }) {
  const router = useRouter();
  const { t } = useLanguage();
  const isEdit = mode === "edit" && Boolean(initialProperty?._id);

  const [categories, setCategories] = useState([]);
  const [name, setName] = useState(initialProperty?.name || "");
  const [category, setCategory] = useState(
    initialProperty?.category?._id || initialProperty?.category || ""
  );
  const [price, setPrice] = useState(
    initialProperty?.price !== undefined ? String(initialProperty.price) : ""
  );
  const [discount, setDiscount] = useState(
    initialProperty?.discount !== undefined
      ? String(initialProperty.discount)
      : "0"
  );
  const [commissionAmount, setCommissionAmount] = useState(
    initialProperty?.commissionAmount !== undefined &&
      initialProperty?.commissionAmount !== null
      ? String(initialProperty.commissionAmount)
      : ""
  );
  const [isNegotiable, setIsNegotiable] = useState(
    Boolean(initialProperty?.isNegotiable)
  );
  const [isFeatured, setIsFeatured] = useState(
    Boolean(initialProperty?.isFeatured)
  );
  const [description, setDescription] = useState(
    initialProperty?.description || ""
  );

  const [region, setRegion] = useState(initialProperty?.location?.region || "");
  const [city, setCity] = useState(initialProperty?.location?.city || "");
  const [subCity, setSubCity] = useState(
    initialProperty?.location?.subCity || ""
  );
  const [area, setArea] = useState(initialProperty?.location?.area || "");
  const [specificLocation, setSpecificLocation] = useState(
    initialProperty?.location?.specificLocation || ""
  );

  const [specRows, setSpecRows] = useState(() =>
    toInitialSpecRows(initialProperty?.specifications)
  );
  const [features, setFeatures] = useState(
    initialProperty?.additionalFeatures || []
  );
  const [featureInput, setFeatureInput] = useState("");

  const [status, setStatus] = useState(
    initialProperty?.status || PROPERTY_STATUSES.AVAILABLE
  );
  const [existingImages, setExistingImages] = useState(
    initialProperty?.images || []
  );
  const [pendingFiles, setPendingFiles] = useState([]);

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [replacingPublicId, setReplacingPublicId] = useState(null);
  const [removeTargetPublicId, setRemoveTargetPublicId] = useState(null);
  const [removingImage, setRemovingImage] = useState(false);

  const replaceInputRef = useRef(null);
  const replaceTargetRef = useRef(null);

  useEffect(() => {
    let active = true;
    categoryApi
      .getCategories()
      .then((list) => {
        if (active) setCategories(list || []);
      })
      .catch((err) => {
        if (active) {
          toast.error(extractApiError(err, "Failed to load categories."));
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const clearFieldError = (field) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleAddSpecRow = () => {
    setSpecRows((prev) => [
      ...prev,
      { id: `spec-${Date.now()}-${prev.length}`, key: "", value: "" },
    ]);
  };

  const handleSpecChange = (id, field, value) => {
    setSpecRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const handleRemoveSpecRow = (id) => {
    setSpecRows((prev) => prev.filter((row) => row.id !== id));
  };

  const handleAddFeature = () => {
    const trimmed = featureInput.trim();
    if (!trimmed) return;
    if (features.length >= 30) {
      toast.error("Maximum 30 additional features are allowed.");
      return;
    }
    if (!features.includes(trimmed)) {
      setFeatures((prev) => [...prev, trimmed]);
    }
    setFeatureInput("");
  };

  const handleRemoveFeature = (feature) => {
    setFeatures((prev) => prev.filter((item) => item !== feature));
  };

  const buildPayload = () => {
    const specifications = {};
    for (const row of specRows) {
      const k = row.key.trim();
      if (k && row.value.trim() !== "") {
        specifications[k] = parseSpecValue(row.value);
      }
    }

    const payload = {
      name: name.trim(),
      category,
      price: Number(price),
      isNegotiable,
      discount: discount === "" ? 0 : Number(discount),
      commissionAmount:
        commissionAmount.trim() === "" ? Number.NaN : Number(commissionAmount),
      isFeatured,
      description: description.trim() || undefined,
      specifications,
      location: {
        region: region.trim(),
        city: city.trim(),
        subCity: subCity.trim() || undefined,
        area: area.trim() || undefined,
        specificLocation: specificLocation.trim() || undefined,
      },
      additionalFeatures: features,
    };

    return payload;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setServerError("");

    if (isEdit && status === PROPERTY_STATUSES.SOLD) {
      toast.error(t("properties.soldLockedNotice"));
      return;
    }

    if (commissionAmount.trim() === "") {
      setErrors((prev) => ({
        ...prev,
        commissionAmount: "Brokerage commission amount is required (enter 0 or greater).",
      }));
      toast.error("Please review the highlighted form fields.");
      return;
    }

    const payload = buildPayload();
    const schema = isEdit ? updatePropertySchema : createPropertySchema;
    const validation = validateWithSchema(schema, payload);
    if (!validation.success) {
      setErrors(validation.errors);
      toast.error("Please review the highlighted form fields.");
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        await propertyApi.updateProperty(initialProperty._id, validation.data);
        toast.success(t("properties.updatedToast"));
        router.push(DASHBOARD_ROUTES.PROPERTIES);
      } else {
        const created = await propertyApi.createProperty(validation.data);
        if (created?._id && pendingFiles.length > 0) {
          try {
            await propertyApi.uploadPropertyImages(created._id, pendingFiles);
          } catch (uploadErr) {
            toast.error(
              extractApiError(
                uploadErr,
                "Property created, but image upload failed."
              )
            );
            router.push(DASHBOARD_ROUTES.EDIT_PROPERTY(created._id));
            return;
          }
        }
        toast.success(t("properties.createdToast"));
        router.push(DASHBOARD_ROUTES.PROPERTIES);
      }
    } catch (err) {
      const fieldErrors = extractApiFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      }
      const message = extractApiError(err, "Failed to save property.");
      setServerError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (nextStatus) => {
    if (!isEdit || nextStatus === status) return;
    setUpdatingStatus(true);
    try {
      const updated = await propertyApi.updatePropertyStatus(
        initialProperty._id,
        nextStatus
      );
      setStatus(updated?.status || nextStatus);
      toast.success(t("properties.statusUpdatedToast"));
    } catch (err) {
      toast.error(extractApiError(err, "Failed to update property status."));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleUploadNewImages = async () => {
    if (!isEdit || pendingFiles.length === 0) return;
    setUploadingImages(true);
    try {
      const updated = await propertyApi.uploadPropertyImages(
        initialProperty._id,
        pendingFiles
      );
      setExistingImages(updated?.images || updated || existingImages);
      setPendingFiles([]);
      toast.success(t("properties.imagesUploadedToast"));
    } catch (err) {
      toast.error(extractApiError(err, "Failed to upload images."));
    } finally {
      setUploadingImages(false);
    }
  };

  const triggerReplaceImage = (publicId) => {
    replaceTargetRef.current = publicId;
    replaceInputRef.current?.click();
  };

  const handleReplaceFileSelected = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    const targetPublicId = replaceTargetRef.current;
    if (!file || !targetPublicId || !isEdit) return;

    if (!IMAGE_UPLOAD_CONSTRAINTS.ACCEPTED_MIME_TYPES.includes(file.type)) {
      toast.error("Unsupported format. Allowed: JPEG, JPG, PNG, WEBP.");
      return;
    }
    if (file.size > IMAGE_UPLOAD_CONSTRAINTS.MAX_SIZE_BYTES) {
      toast.error("Image exceeds the 5 MB size limit.");
      return;
    }

    setReplacingPublicId(targetPublicId);
    try {
      const updated = await propertyApi.replacePropertyImage(
        initialProperty._id,
        targetPublicId,
        file
      );
      if (Array.isArray(updated?.images)) {
        setExistingImages(updated.images);
      } else {
        const refreshed = await propertyApi.getAdminPropertyById(initialProperty._id);
        setExistingImages(refreshed?.images || []);
      }
      toast.success(t("properties.imageReplacedToast"));
    } catch (err) {
      toast.error(extractApiError(err, "Failed to replace image."));
    } finally {
      setReplacingPublicId(null);
      replaceTargetRef.current = null;
    }
  };

  const handleConfirmRemoveImage = async () => {
    if (!removeTargetPublicId || !isEdit) return;
    setRemovingImage(true);
    try {
      const updated = await propertyApi.removePropertyImage(
        initialProperty._id,
        removeTargetPublicId
      );
      if (Array.isArray(updated?.images)) {
        setExistingImages(updated.images);
      } else {
        setExistingImages((prev) =>
          prev.filter((img) => img.publicId !== removeTargetPublicId)
        );
      }
      toast.success(t("properties.imageRemovedToast"));
      setRemoveTargetPublicId(null);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to remove image."));
    } finally {
      setRemovingImage(false);
    }
  };

  const isSoldLocked = isEdit && status === PROPERTY_STATUSES.SOLD;

  return (
    <div className="space-y-6">
      {serverError && (
        <Alert variant="danger" title="Submission Error">
          {serverError}
        </Alert>
      )}

      {isSoldLocked && (
        <Alert variant="warning" title={t("status.sold")}>
          {t("properties.soldLockedNotice")}
        </Alert>
      )}

      {isEdit && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle>{t("properties.updateStatus")}</CardTitle>
            <Badge variant={status}>{t(`status.${status}`)}</Badge>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            {Object.values(PROPERTY_STATUSES).map((st) => (
              <Button
                key={st}
                type="button"
                size="sm"
                variant={status === st ? "primary" : "outline"}
                disabled={updatingStatus || status === st}
                onClick={() => handleStatusChange(st)}
              >
                {t(`status.${st}`)}
              </Button>
            ))}
          </CardContent>
        </Card>
      )}

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        <Card>
          <CardHeader>
            <CardTitle>
              {isEdit ? t("properties.editTitle") : t("properties.newTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <FormField
                label={t("properties.name")}
                htmlFor="prop-name"
                required
                error={errors.name}
                className="md:col-span-2"
              >
                <Input
                  id="prop-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearFieldError("name");
                  }}
                  placeholder="Modern 3-Bedroom Villa in Bole"
                  error={Boolean(errors.name)}
                />
              </FormField>

              <FormField
                label={t("properties.category")}
                htmlFor="prop-category"
                required
                error={errors.category}
              >
                <Select
                  id="prop-category"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    clearFieldError("category");
                  }}
                  placeholder="Select category"
                  error={Boolean(errors.category)}
                  options={categories.map((cat) => ({
                    value: cat._id,
                    label: cat.category,
                  }))}
                />
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField
                  label={t("properties.price")}
                  htmlFor="prop-price"
                  required
                  error={errors.price}
                >
                  <Input
                    id="prop-price"
                    type="number"
                    min="1"
                    value={price}
                    onChange={(e) => {
                      setPrice(e.target.value);
                      clearFieldError("price");
                    }}
                    placeholder="12500000"
                    error={Boolean(errors.price)}
                  />
                </FormField>

                <FormField
                  label={t("properties.discount")}
                  htmlFor="prop-discount"
                  error={errors.discount}
                >
                  <Input
                    id="prop-discount"
                    type="number"
                    min="0"
                    max="100"
                    value={discount}
                    onChange={(e) => {
                      setDiscount(e.target.value);
                      clearFieldError("discount");
                    }}
                    error={Boolean(errors.discount)}
                  />
                </FormField>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--accent)]/35 bg-[var(--accent)]/5 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                  <Lock className="h-3.5 w-3.5" />
                  <span>{t("properties.commissionInternalBadge")}</span>
                </div>
              </div>
              <FormField
                label={t("properties.commission")}
                htmlFor="prop-commission"
                required
                hint={t("properties.commissionHint")}
                error={errors.commissionAmount}
              >
                <Input
                  id="prop-commission"
                  type="number"
                  min="0"
                  step="any"
                  disabled={isSoldLocked}
                  value={commissionAmount}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    if (nextVal !== "" && Number(nextVal) < 0) return;
                    setCommissionAmount(nextVal);
                    clearFieldError("commissionAmount");
                  }}
                  placeholder="150000"
                  error={Boolean(errors.commissionAmount)}
                />
              </FormField>
            </div>

            <div className="flex flex-wrap gap-6">
              <Checkbox
                id="prop-negotiable"
                checked={isNegotiable}
                onChange={(e) => setIsNegotiable(e.target.checked)}
                label={t("properties.negotiable")}
              />
              <Checkbox
                id="prop-featured"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                label={t("properties.featured")}
              />
            </div>

            <FormField
              label={t("properties.description")}
              htmlFor="prop-description"
              error={errors.description}
            >
              <Textarea
                id="prop-description"
                rows={4}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  clearFieldError("description");
                }}
                placeholder="Describe property highlights, surroundings, finish quality, and utility access..."
                error={Boolean(errors.description)}
              />
            </FormField>
          </CardContent>
        </Card>

        {/* Location */}
        <Card>
          <CardHeader>
            <CardTitle>Location</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              label={t("properties.region")}
              htmlFor="prop-region"
              required
              error={errors["location.region"]}
            >
              <Input
                id="prop-region"
                value={region}
                onChange={(e) => {
                  setRegion(e.target.value);
                  clearFieldError("location.region");
                }}
                placeholder="Addis Ababa"
                error={Boolean(errors["location.region"])}
              />
            </FormField>

            <FormField
              label={t("properties.city")}
              htmlFor="prop-city"
              required
              error={errors["location.city"]}
            >
              <Input
                id="prop-city"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  clearFieldError("location.city");
                }}
                placeholder="Addis Ababa"
                error={Boolean(errors["location.city"])}
              />
            </FormField>

            <FormField
              label={t("properties.subCity")}
              htmlFor="prop-subcity"
              error={errors["location.subCity"]}
            >
              <Input
                id="prop-subcity"
                value={subCity}
                onChange={(e) => setSubCity(e.target.value)}
                placeholder="Bole"
              />
            </FormField>

            <FormField
              label={t("properties.area")}
              htmlFor="prop-area"
              error={errors["location.area"]}
            >
              <Input
                id="prop-area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="CMC / Atlas"
              />
            </FormField>

            <FormField
              label={t("properties.specificLocation")}
              htmlFor="prop-specific"
              error={errors["location.specificLocation"]}
              className="sm:col-span-2"
            >
              <Input
                id="prop-specific"
                value={specificLocation}
                onChange={(e) => setSpecificLocation(e.target.value)}
                placeholder="Near main paved road, 200m from roundabout"
              />
            </FormField>
          </CardContent>
        </Card>

        {/* Specifications & Features */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle>{t("properties.specifications")}</CardTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddSpecRow}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              {t("properties.addSpecification")}
            </Button>
          </CardHeader>
          <CardContent className="space-y-6">
            {specRows.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">
                No specifications added yet (e.g. Bedrooms, Bathrooms, AreaSqm, Furnished).
              </p>
            ) : (
              <div className="space-y-3">
                {specRows.map((row) => (
                  <div
                    key={row.id}
                    className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center"
                  >
                    <div className="sm:col-span-5">
                      <Input
                        value={row.key}
                        onChange={(e) =>
                          handleSpecChange(row.id, "key", e.target.value)
                        }
                        placeholder={t("properties.specKey")}
                      />
                    </div>
                    <div className="sm:col-span-6">
                      <Input
                        value={row.value}
                        onChange={(e) =>
                          handleSpecChange(row.id, "value", e.target.value)
                        }
                        placeholder={t("properties.specValue")}
                      />
                    </div>
                    <div className="sm:col-span-1 sm:flex sm:justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveSpecRow(row.id)}
                        aria-label="Remove specification"
                      >
                        <Trash2 className="h-4 w-4 text-[var(--status-danger-fg)]" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-[var(--border)] pt-5">
              <p className="mb-3 text-sm font-semibold text-[var(--text)]">
                {t("properties.additionalFeatures")}
              </p>
              <div className="flex gap-2">
                <Input
                  value={featureInput}
                  onChange={(e) => setFeatureInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddFeature();
                    }
                  }}
                  placeholder={t("properties.featurePlaceholder")}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddFeature}
                >
                  {t("properties.addFeature")}
                </Button>
              </div>
              {features.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {features.map((feat) => (
                    <span
                      key={feat}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1 text-xs font-medium text-[var(--text)]"
                    >
                      {feat}
                      <button
                        type="button"
                        onClick={() => handleRemoveFeature(feat)}
                        className="cursor-pointer text-[var(--text-secondary)] hover:text-[var(--status-danger-fg)]"
                        aria-label={`Remove ${feat}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Property Images */}
        <Card>
          <CardHeader>
            <CardTitle>{t("properties.imagesTitle")}</CardTitle>
            <p className="text-sm text-[var(--text-secondary)]">
              {t("properties.imagesSubtitle")}
            </p>
          </CardHeader>
          <CardContent className="space-y-5">
            {isEdit && existingImages.length > 0 && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {existingImages.map((img, index) => (
                  <div
                    key={img.publicId || img.url || index}
                    className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]"
                  >
                    <div className="relative aspect-[4/3]">
                      <Image
                        src={img.url}
                        alt={`Property image ${index + 1}`}
                        fill
                        sizes="(max-width: 768px) 50vw, 25vw"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1 border-t border-[var(--border)] bg-[var(--surface)] p-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        isLoading={replacingPublicId === img.publicId}
                        onClick={() => triggerReplaceImage(img.publicId)}
                        leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                        className="px-2 text-xs"
                      >
                        {t("properties.replaceImage")}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setRemoveTargetPublicId(img.publicId)}
                        aria-label={t("properties.removeImage")}
                        className="px-2 text-[var(--status-danger-fg)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <input
              ref={replaceInputRef}
              type="file"
              accept={IMAGE_UPLOAD_CONSTRAINTS.ACCEPTED_MIME_TYPES.join(",")}
              className="hidden"
              onChange={handleReplaceFileSelected}
            />

            <ImageUploader
              files={pendingFiles}
              onFilesChange={setPendingFiles}
              existingCount={existingImages.length}
              onValidationError={(msg) => toast.error(msg)}
              disabled={submitting || uploadingImages}
            />

            {isEdit && pendingFiles.length > 0 && (
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  isLoading={uploadingImages}
                  onClick={handleUploadNewImages}
                  leftIcon={<Upload className="h-4 w-4" />}
                >
                  {t("properties.uploadImages")} ({pendingFiles.length})
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(DASHBOARD_ROUTES.PROPERTIES)}
          >
            {t("common.cancel")}
          </Button>
          <Button type="submit" isLoading={submitting} disabled={isSoldLocked}>
            {isEdit ? t("common.update") : t("common.create")}
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={Boolean(removeTargetPublicId)}
        onClose={() => setRemoveTargetPublicId(null)}
        onConfirm={handleConfirmRemoveImage}
        title={t("properties.removeImage")}
        description="Remove this image permanently from Cloudinary and the property listing?"
        confirmLabel={t("common.delete")}
        isLoading={removingImage}
      />
    </div>
  );
}
