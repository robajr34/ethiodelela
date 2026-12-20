"use client";

import { Check, ChevronDown, Globe } from "lucide-react";
import { SUPPORTED_LANGUAGES } from "@/constants/app.constants";
import { useLanguage } from "@/hooks/useLanguage";
import { cn } from "@/utils/cn";
import { Dropdown, DropdownItem, DropdownMenu } from "@/components/ui";

export function LanguageSwitcher({
  align = "right",
  compact = false,
  className,
}) {
  const { language, setLanguage, t } = useLanguage();

  const options = [
    {
      value: SUPPORTED_LANGUAGES.EN,
      label: t("settings.languageEn"),
      shortLabel: "EN",
    },
    {
      value: SUPPORTED_LANGUAGES.AM,
      label: t("settings.languageAm"),
      shortLabel: "አማ",
    },
  ];

  const currentOption =
    options.find((opt) => opt.value === language) || options[0];

  const buttonLabel = compact
    ? currentOption.shortLabel
    : language === SUPPORTED_LANGUAGES.AM
      ? "አማርኛ"
      : "English";

  return (
    <Dropdown
      align={align}
      className={className}
      trigger={
        <button
          type="button"
          aria-label={t("nav.selectLanguage")}
          aria-haspopup="menu"
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E6E8E7] bg-[#FFFFFF] text-sm font-medium text-[#202A30] transition-colors cursor-pointer",
            "hover:bg-[#F7F7F5] hover:border-[#D5D9D7]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2",
            compact ? "px-2.5" : "px-3",
          )}
        >
          <Globe className="h-4 w-4 shrink-0 text-[#B48C58]" />
          <span className="leading-none">{buttonLabel}</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#737D82]" />
        </button>
      }
    >
      <DropdownMenu>
        {options.map((option) => {
          const isSelected = option.value === language;
          return (
            <DropdownItem
              key={option.value}
              onClick={() => setLanguage(option.value)}
              className={cn(
                "justify-between",
                isSelected && "bg-[var(--surface-muted)] font-medium",
              )}
            >
              <span>{option.label}</span>
              {isSelected && (
                <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
              )}
            </DropdownItem>
          );
        })}
      </DropdownMenu>
    </Dropdown>
  );
}
