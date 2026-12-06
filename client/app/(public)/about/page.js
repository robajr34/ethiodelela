import Link from "next/link";
import { Building2, CheckCircle2, MapPin, ShieldCheck } from "lucide-react";
import { BROKER_CONTACT, SITE_NAME, SITE_URL } from "@/constants/app.constants";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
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
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-2">
        <Breadcrumb
          items={[
            { label: "Home", href: PUBLIC_ROUTES.HOME },
            { label: "About" },
          ]}
        />
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--primary)]">
          About {SITE_NAME}
        </h1>
        <p className="max-w-2xl text-base text-[var(--text-secondary)]">
          An Ethiopian property brokerage built for clarity, direct communication, and verified listings.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <Card key={pillar.title}>
              <CardContent className="p-6">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--bg)] text-[var(--primary)]">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="mt-4 text-lg font-semibold text-[var(--text-primary)]">
                  {pillar.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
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
            <h2 className="text-2xl font-semibold text-[var(--primary)]">
              How Our Brokerage Works
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Instead of an open classifieds feed filled with duplicate listings, {SITE_NAME} operates as a direct brokerage desk. Property details, location specifications, and availability statuses are maintained centrally so buyers and tenants get reliable information from the first click.
            </p>
            <ul className="space-y-2 text-sm text-[var(--text-primary)]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span>Verified specifications, clear pricing, and real availability status</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span>No visitor account required to browse listings or send inquiries</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span>Office desk in {BROKER_CONTACT.OFFICE}</span>
              </li>
            </ul>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                Ready to discuss a property?
              </p>
              <h3 className="mt-1 text-lg font-semibold text-[var(--text-primary)]">
                Browse active listings or message the broker directly
              </h3>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                Phone: {BROKER_CONTACT.PHONE} · Email: {BROKER_CONTACT.EMAIL}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href={PUBLIC_ROUTES.PROPERTIES}>
                <Button>Explore Properties</Button>
              </Link>
              <Link href={PUBLIC_ROUTES.CONTACT}>
                <Button variant="outline">Contact Broker</Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
