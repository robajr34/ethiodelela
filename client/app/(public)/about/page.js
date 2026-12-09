import Link from "next/link";
import {
  Building2,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Award,
  UserRound,
} from "lucide-react";
import { BROKER_CONTACT, SITE_NAME, SITE_URL } from "@/constants/app.constants";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import { formatPhoneForTel } from "@/utils/format.utils";
import { Breadcrumb, Button, Card, CardContent } from "@/components/ui";

export const metadata = {
  title: "About",
  description: `Learn how ${SITE_NAME} connects property buyers, renters, and owners directly through a dedicated Ethiopian brokerage.`,
  alternates: {
    canonical: `${SITE_URL}${PUBLIC_ROUTES.ABOUT}`,
  },
};

const PILLARS = [
  {
    icon: Award,
    title: "15+ Years of Experience",
    description:
      "Delivering trusted expertise and proven results through over 15 years of experience in the Ethiopian real estate market.",
  },
  {
    icon: ShieldCheck,
    title: "Single-Broker Accountability",
    description:
      "Every property on EthioDelala is curated and reviewed by one dedicated brokerage rather than unverified third-party reposters.",
  },
  {
    icon: MapPin,
    title: "Local Market Knowledge",
    description:
      "Focused coverage across Addis Ababa sub-cities and major Ethiopian urban centers with transparent ETB pricing.",
  },
  {
    icon: Building2,
    title: "Direct Inquiry Workflow",
    description:
      "Submit an inquiry directly from any listing without creating an account and receive prompt follow-up from the broker.",
  },
];

export default function AboutPage() {
  const phoneHref = formatPhoneForTel(BROKER_CONTACT.PHONE);

  return (
    <div className="bg-[#F7F7F5]">
      <div className="border-b border-[#E6E8E7] bg-[#FFFFFF]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <div className="space-y-2.5">
            <Breadcrumb
              items={[
                { label: "Home", href: PUBLIC_ROUTES.HOME },
                { label: "About" },
              ]}
            />
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B48C58]">
              Our Brokerage Philosophy
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-[#172B35]">
              About {SITE_NAME}
            </h1>
            <p className="max-w-2xl text-base text-[#737D82]">
              An Ethiopian property brokerage built for clarity, direct
              communication, and verified listings.
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Card key={pillar.title}>
                <CardContent className="p-6">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#172B35] text-[#B48C58]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h2 className="mt-4 text-lg font-semibold text-[#202A30]">
                    {pillar.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#737D82]">
                    {pillar.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card className="mt-10">
          <CardContent className="grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-2 lg:items-center">
            <div className="space-y-4">
              <h2 className="text-2xl font-semibold text-[#172B35]">
                How Our Brokerage Works
              </h2>
              <p className="text-sm leading-relaxed text-[#737D82]">
                Instead of an open classifieds feed filled with duplicate
                listings, {SITE_NAME} operates as a direct brokerage desk.
                Property details, location specifications, and availability
                statuses are maintained centrally so buyers and tenants get
                reliable information from the first click.
              </p>
              <ul className="space-y-2.5 text-sm text-[#202A30]">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B48C58]" />
                  <span>
                    Verified specifications, clear pricing, and real
                    availability status
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B48C58]" />
                  <span>
                    No visitor account required to browse listings or send
                    inquiries
                  </span>
                </li>
                {BROKER_CONTACT.OFFICE && (
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#B48C58]" />
                    <span>Office desk in {BROKER_CONTACT.OFFICE}</span>
                  </li>
                )}
              </ul>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#223D49] bg-[#172B35] p-6 text-white">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B48C58]">
                  Ready to discuss a property?
                </p>
                <h3 className="mt-1.5 text-lg font-semibold text-white">
                  Browse active listings or message the broker directly
                </h3>
                <div className="mt-3 space-y-1.5 text-sm text-[#E6E8E7]/85">
                  {BROKER_CONTACT.FULL_NAME && (
                    <p className="flex items-center gap-2">
                      <UserRound className="h-4 w-4 shrink-0 text-[#B48C58]" />
                      <span>{BROKER_CONTACT.FULL_NAME}</span>
                    </p>
                  )}
                  {phoneHref && (
                    <p className="flex items-center gap-2">
                      <Phone className="h-4 w-4 shrink-0 text-[#B48C58]" />
                      <a
                        href={`tel:${phoneHref}`}
                        className="hover:text-white hover:underline"
                      >
                        {BROKER_CONTACT.PHONE}
                      </a>
                    </p>
                  )}
                  {BROKER_CONTACT.EMAIL && (
                    <p className="flex items-center gap-2">
                      <Mail className="h-4 w-4 shrink-0 text-[#B48C58]" />
                      <a
                        href={`mailto:${BROKER_CONTACT.EMAIL}`}
                        className="break-all hover:text-white hover:underline"
                      >
                        {BROKER_CONTACT.EMAIL}
                      </a>
                    </p>
                  )}
                  {BROKER_CONTACT.OFFICE && (
                    <p className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0 text-[#B48C58]" />
                      <span>{BROKER_CONTACT.OFFICE}</span>
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href={PUBLIC_ROUTES.PROPERTIES}>
                  <Button variant="accent">Explore Properties</Button>
                </Link>
                <Link href={PUBLIC_ROUTES.CONTACT}>
                  <Button
                    variant="outline"
                    className="border-white/30 bg-white/10 text-white hover:bg-white/20"
                  >
                    Contact Broker
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
