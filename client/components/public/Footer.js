"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Mail, MapPin, Phone, ShieldPlus, UserRound} from "lucide-react";
import { BROKER_CONTACT, SITE_NAME } from "@/constants/app.constants";
import { AUTH_ROUTES, PUBLIC_ROUTES } from "@/constants/routes.constants";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import authApi from "@/services/auth.api";
import { formatPhoneForTel } from "@/utils/format.utils";

const ADMIN_CONFIGURED_STORAGE_KEY = "ethiodelala_admin_configured";

export function Footer() {
  const { isAuthenticated, isInitializing } = useAuth();
  const { t } = useLanguage();
  const [setupRequired, setSetupRequired] = useState(false);

  useEffect(() => {
    if (isInitializing || isAuthenticated) {
      return undefined;
    }

    if (
      typeof window !== "undefined" &&
      window.sessionStorage?.getItem(ADMIN_CONFIGURED_STORAGE_KEY) === "1"
    ) {
      return undefined;
    }

    let active = true;
    authApi
      .getSetupStatus()
      .then((data) => {
        if (active) {
          setSetupRequired(Boolean(data?.setupRequired));
        }
      })
      .catch((error) => {
        if (
          typeof window !== "undefined" &&
          error?.response?.status === 403
        ) {
          window.sessionStorage?.setItem(ADMIN_CONFIGURED_STORAGE_KEY, "1");
        }
        if (active) {
          setSetupRequired(false);
        }
      });

    const onAdminCreated = () => {
      if (typeof window !== "undefined") {
        window.sessionStorage?.setItem(ADMIN_CONFIGURED_STORAGE_KEY, "1");
      }
      if (active) setSetupRequired(false);
    };
    window.addEventListener("ethiodelala:admin-created", onAdminCreated);

    return () => {
      active = false;
      window.removeEventListener("ethiodelala:admin-created", onAdminCreated);
    };
  }, [isAuthenticated, isInitializing]);

  const showCreateAdminLink = !isAuthenticated && setupRequired;
  const phoneHref = formatPhoneForTel(BROKER_CONTACT.PHONE);

  return (
    <footer className="border-t border-[#223D49] bg-[#172B35] text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <Link
              href={PUBLIC_ROUTES.HOME}
              className="inline-flex items-center gap-3 text-white"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#223D49] border border-[#B48C58]/30">
                <Building2 className="h-4 w-4 text-[#B48C58]" />
              </span>
              <div>
                <span className="block text-base font-semibold tracking-tight">
                  {SITE_NAME}
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#B48C58]">
                  {t("public.footer.brandSubtitle")}
                </span>
              </div>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-[#E6E8E7]/75">
              {t("public.siteDescription")}
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B48C58]">
              {t("public.footer.exploreTitle")}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href={PUBLIC_ROUTES.PROPERTIES}
                  className="text-[#E6E8E7]/85 transition-colors hover:text-[#B48C58]"
                >
                  {t("public.footer.browseProperties")}
                </Link>
              </li>
              <li>
                <Link
                  href={PUBLIC_ROUTES.CATEGORIES}
                  className="text-[#E6E8E7]/85 transition-colors hover:text-[#B48C58]"
                >
                  {t("public.footer.propertyCategories")}
                </Link>
              </li>
              <li>
                <Link
                  href={PUBLIC_ROUTES.ABOUT}
                  className="text-[#E6E8E7]/85 transition-colors hover:text-[#B48C58]"
                >
                  {t("public.footer.aboutBrokerage")}
                </Link>
              </li>
              <li>
                <Link
                  href={PUBLIC_ROUTES.CONTACT}
                  className="text-[#E6E8E7]/85 transition-colors hover:text-[#B48C58]"
                >
                  {t("public.footer.contactBroker")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B48C58]">
              {t("public.footer.officeTitle")}
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-[#E6E8E7]/85">
              {BROKER_CONTACT.FULL_NAME && (
                <li className="flex items-start gap-2.5">
                  <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-[#B48C58]" />
                  <span>{BROKER_CONTACT.FULL_NAME}</span>
                </li>
              )}
              {BROKER_CONTACT.OFFICE && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#B48C58]" />
                  <span>{BROKER_CONTACT.OFFICE}</span>
                </li>
              )}
              {phoneHref && (
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-[#B48C58]" />
                  <a
                    href={`tel:${phoneHref}`}
                    className="transition-colors hover:text-white hover:underline"
                  >
                    {BROKER_CONTACT.PHONE}
                  </a>
                </li>
              )}
              {BROKER_CONTACT.EMAIL && (
                <li className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-[#B48C58]" />
                  <a
                    href={`mailto:${BROKER_CONTACT.EMAIL}`}
                    className="break-all transition-colors hover:text-white hover:underline"
                  >
                    {BROKER_CONTACT.EMAIL}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-[#223D49] pt-6 text-xs text-[#E6E8E7]/65 sm:flex-row">
          <p>
            {t("public.footer.copyright", { year: new Date().getFullYear() })}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <span>{t("public.footer.serviceLine")}</span>
            {showCreateAdminLink && (
              <Link
                href={AUTH_ROUTES.SETUP_ADMIN}
                className="inline-flex items-center gap-1.5 font-medium text-[#B48C58] transition-colors hover:text-white hover:underline"
              >
                <ShieldPlus className="h-3.5 w-3.5" />
                <span>{t("public.footer.createAdminAccount")}</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
