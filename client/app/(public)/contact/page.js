import { Mail, MapPin, Phone } from "lucide-react";
import { BROKER_CONTACT, SITE_NAME, SITE_URL } from "@/constants/app.constants";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import { fetchPublicProperties } from "@/lib/server-api";
import { InquiryForm } from "@/features/inquiries/inquiry.form";
import { Breadcrumb, Card, CardContent } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Contact",
  description: `Contact ${SITE_NAME} to schedule a viewing or inquire about any available Ethiopian property.`,
  alternates: {
    canonical: `${SITE_URL}${PUBLIC_ROUTES.CONTACT}`,
  },
};

export default async function ContactPage() {
  const data = await fetchPublicProperties({ limit: 50, sort: "newest" });
  const properties = data?.properties || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-2">
        <Breadcrumb
          items={[
            { label: "Home", href: PUBLIC_ROUTES.HOME },
            { label: "Contact" },
          ]}
        />
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--primary)]">
          Contact the Broker
        </h1>
        <p className="max-w-2xl text-sm text-[var(--text-secondary)]">
          Select a listed property and submit your inquiry below, or reach out using the direct brokerage desk details.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <Card>
            <CardContent className="space-y-5 p-6">
              <div>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  Brokerage Desk
                </h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Direct communication with {SITE_NAME} — no intermediary call centers.
                </p>
              </div>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg)] text-[var(--primary)]">
                    <Phone className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-[var(--text-secondary)]">
                      Phone
                    </p>
                    <a
                      href={`tel:${BROKER_CONTACT.PHONE.replace(/\s+/g, "")}`}
                      className="font-medium text-[var(--text-primary)] hover:text-[var(--primary)]"
                    >
                      {BROKER_CONTACT.PHONE}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg)] text-[var(--primary)]">
                    <Mail className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-[var(--text-secondary)]">
                      Email
                    </p>
                    <a
                      href={`mailto:${BROKER_CONTACT.EMAIL}`}
                      className="font-medium text-[var(--text-primary)] hover:text-[var(--primary)]"
                    >
                      {BROKER_CONTACT.EMAIL}
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg)] text-[var(--primary)]">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-[var(--text-secondary)]">
                      Office Location
                    </p>
                    <p className="font-medium text-[var(--text-primary)]">
                      {BROKER_CONTACT.OFFICE}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-7">
          <InquiryForm properties={properties} allowPropertySelection />
        </div>
      </div>
    </div>
  );
}
