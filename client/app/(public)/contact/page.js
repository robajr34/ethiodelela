import { Mail, MapPin, Phone, UserRound } from "lucide-react";
import { BROKER_CONTACT, SITE_NAME, SITE_URL } from "@/constants/app.constants";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import { fetchPublicProperties } from "@/lib/server-api";
import { formatPhoneForTel } from "@/utils/format.utils";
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
  const phoneHref = formatPhoneForTel(BROKER_CONTACT.PHONE);

  return (
    <div className="bg-[#F7F7F5]">
      <div className="border-b border-[#E6E8E7] bg-[#FFFFFF]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <div className="space-y-2.5">
            <Breadcrumb
              items={[
                { label: "Home", href: PUBLIC_ROUTES.HOME },
                { label: "Contact" },
              ]}
            />
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B48C58]">
              Direct Brokerage Desk
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-[#172B35]">
              Contact the Broker
            </h1>
            <p className="max-w-2xl text-sm text-[#737D82]">
              Select a listed property and submit your inquiry below, or reach
              out using the direct brokerage desk details.
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <Card>
              <CardContent className="space-y-5 p-6">
                <div>
                  <h2 className="text-lg font-semibold text-[#202A30]">
                    Brokerage Desk
                  </h2>
                  <p className="mt-1 text-sm text-[#737D82]">
                    Direct communication with {SITE_NAME} — no intermediary call
                    centers.
                  </p>
                </div>

                <div className="space-y-4 text-sm">
                  {BROKER_CONTACT.FULL_NAME && (
                    <div className="flex items-start gap-3">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#172B35] text-[#B48C58]">
                        <UserRound className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-medium text-[#737D82]">
                          Full Name
                        </p>
                        <p className="font-medium text-[#202A30]">
                          {BROKER_CONTACT.FULL_NAME}
                        </p>
                      </div>
                    </div>
                  )}

                  {phoneHref && (
                    <div className="flex items-start gap-3">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#172B35] text-[#B48C58]">
                        <Phone className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-medium text-[#737D82]">
                          Phone
                        </p>
                        <a
                          href={`tel:${phoneHref}`}
                          className="font-medium text-[#202A30] hover:text-[#172B35] hover:underline"
                        >
                          {BROKER_CONTACT.PHONE}
                        </a>
                      </div>
                    </div>
                  )}

                  {BROKER_CONTACT.EMAIL && (
                    <div className="flex items-start gap-3">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#172B35] text-[#B48C58]">
                        <Mail className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-medium text-[#737D82]">
                          Email
                        </p>
                        <a
                          href={`mailto:${BROKER_CONTACT.EMAIL}`}
                          className="break-all font-medium text-[#202A30] hover:text-[#172B35] hover:underline"
                        >
                          {BROKER_CONTACT.EMAIL}
                        </a>
                      </div>
                    </div>
                  )}

                  {BROKER_CONTACT.OFFICE && (
                    <div className="flex items-start gap-3">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#172B35] text-[#B48C58]">
                        <MapPin className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-xs font-medium text-[#737D82]">
                          Office Location
                        </p>
                        <p className="font-medium text-[#202A30]">
                          {BROKER_CONTACT.OFFICE}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-7">
            <Card>
              <CardContent className="p-6">
                <InquiryForm properties={properties} allowPropertySelection />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
