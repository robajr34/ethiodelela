import Link from "next/link";
import { Building2, Mail, MapPin, Phone } from "lucide-react";
import {
  BROKER_CONTACT,
  SITE_DESCRIPTION,
  SITE_NAME,
} from "@/constants/app.constants";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";

export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div className="space-y-3">
            <Link
              href={PUBLIC_ROUTES.HOME}
              className="inline-flex items-center gap-2.5 text-[var(--primary)]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)]">
                <Building2 className="h-4 w-4" />
              </span>
              <span className="text-base font-semibold">{SITE_NAME}</span>
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-[var(--text-secondary)]">
              {SITE_DESCRIPTION}
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Navigation
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href={PUBLIC_ROUTES.PROPERTIES}
                  className="text-[var(--text)] transition-colors hover:text-[var(--accent)]"
                >
                  Browse Properties
                </Link>
              </li>
              <li>
                <Link
                  href={PUBLIC_ROUTES.CATEGORIES}
                  className="text-[var(--text)] transition-colors hover:text-[var(--accent)]"
                >
                  Property Categories
                </Link>
              </li>
              <li>
                <Link
                  href={PUBLIC_ROUTES.ABOUT}
                  className="text-[var(--text)] transition-colors hover:text-[var(--accent)]"
                >
                  About the Brokerage
                </Link>
              </li>
              <li>
                <Link
                  href={PUBLIC_ROUTES.CONTACT}
                  className="text-[var(--text)] transition-colors hover:text-[var(--accent)]"
                >
                  Contact Broker
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Broker Office
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-[var(--text-secondary)]">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span>{BROKER_CONTACT.OFFICE}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <a
                  href={`tel:${BROKER_CONTACT.PHONE.replace(/\s+/g, "")}`}
                  className="hover:text-[var(--text)]"
                >
                  {BROKER_CONTACT.PHONE}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <a
                  href={`mailto:${BROKER_CONTACT.EMAIL}`}
                  className="hover:text-[var(--text)]"
                >
                  {BROKER_CONTACT.EMAIL}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[var(--border)] pt-6 text-xs text-[var(--text-secondary)] sm:flex-row">
          <p>
            © {new Date().getFullYear()} {SITE_NAME}. All rights reserved.
          </p>
          <p>Direct single-broker real estate service in Ethiopia.</p>
        </div>
      </div>
    </footer>
  );
}
