"use client";

import { useCallback } from "react";
import { Phone } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";
import { Button } from "./Button";
import { formatPhoneForTel } from "@/utils/format.utils";

export function CallNowButton({ phone, size = "sm", className }) {
  const { t } = useLanguage();
  const number = formatPhoneForTel(phone);
  const telHref = number ? `tel:${number}` : null;

  const handleClick = useCallback(
    (event) => {
      event.preventDefault();
      event.stopPropagation();
      window.location.href = telHref;
    },
    [telHref]
  );

  if (!number) return null;

  return (
    <Button
      variant="outline"
      size={size}
      onClick={handleClick}
      leftIcon={<Phone className="h-4 w-4" />}
      className={className}
    >
      {t("common.callNow")}
    </Button>
  );
}
