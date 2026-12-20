"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import { useLanguage } from "@/hooks/useLanguage";
import { Alert, Button } from "@/components/ui";

export function PropertyDetailErrorState({ message, onRetry }) {
  const router = useRouter();
  const { t } = useLanguage();

  const handleRetry = () => {
    if (typeof onRetry === "function") {
      onRetry();
      return;
    }
    router.refresh();
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <Alert variant="danger" title={t("public.propertyDetail.errorTitle")}>
        <p>{message || t("public.propertyDetail.errorDefault")}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleRetry}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            {t("common.tryAgain")}
          </Button>
          <Link href={PUBLIC_ROUTES.PROPERTIES}>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
            >
              {t("public.propertyDetail.backToProperties")}
            </Button>
          </Link>
        </div>
      </Alert>
    </div>
  );
}
