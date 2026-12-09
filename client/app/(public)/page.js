import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  FolderKanban,
  MapPin,
  PhoneCall,
  ShieldCheck,
} from "lucide-react";
import {
  BROKER_CONTACT,
  SITE_NAME,
  SITE_URL,
} from "@/constants/app.constants";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import {
  fetchFeaturedProperties,
  fetchPublicCategoriesResult,
  fetchPublicProperties,
} from "@/lib/server-api";
import { formatPhoneForTel } from "@/utils/format.utils";
import { PropertyCard } from "@/components/public/PropertyCard";
import { PublicHeroSearch } from "@/components/public/PublicHeroSearch";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `${SITE_NAME} — Ethiopian Property Brokerage`,
  description:
    "Discover verified homes, apartments, villas, and commercial properties across Ethiopia with direct single-broker guidance.",
  alternates: {
    canonical: SITE_URL,
  },
};

export default async function HomePage() {
  const [featured, categoriesResult, latestData] = await Promise.all([
    fetchFeaturedProperties(6),
    fetchPublicCategoriesResult(),
    fetchPublicProperties({ limit: 6, sort: "newest" }),
  ]);

  const categories = (categoriesResult.categories || []).filter(
    (cat) => cat.isActive !== false,
  );
  const categoriesError = Boolean(categoriesResult.error);
  const showcaseProperties =
    featured.length > 0 ? featured : latestData.properties || [];
  const brokerPhoneHref = formatPhoneForTel(BROKER_CONTACT.PHONE);

  return (
    <div className="bg-[#F7F7F5]">
      {/* Architectural Hero Section */}
      <section className="relative z-20 bg-[#172B35]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <Image
            src="/images/heroImage.png"
            alt={`Curated residential and commercial properties represented by ${SITE_NAME}`}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-[#172B35]/68" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 pb-12 pt-16 sm:px-6 sm:pb-16 sm:pt-24 lg:px-8 lg:pb-20 lg:pt-28">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-[#172B35]/60 px-4 py-1.5 text-xs font-medium tracking-wide text-[#F7F7F5] backdrop-blur-xs">
              <span className="h-2 w-2 rounded-full bg-[#B48C58]" />
              <span>Direct Ethiopian Property Brokerage</span>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-5xl sm:leading-[1.1] lg:text-[52px]">
              Verified Properties Across Ethiopia, Guided by One Trusted Broker.
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-[#F7F7F5]/90 sm:text-lg">
              Explore curated residential homes, condominiums, villas, and
              commercial spaces with transparent ETB pricing and direct,
              accountable communication.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={PUBLIC_ROUTES.PROPERTIES}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#B48C58] px-6 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#9F7948]"
              >
                <span>Browse All Properties</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={PUBLIC_ROUTES.CONTACT}
                className="inline-flex h-11 items-center justify-center rounded-lg border border-white/35 bg-white/10 px-6 text-sm font-medium text-white backdrop-blur-xs transition-colors hover:bg-white/20"
              >
                Speak With the Broker
              </Link>
            </div>
          </div>

          <div className="mt-10 sm:mt-14">
            <PublicHeroSearch
              categories={categories}
              categoriesError={categoriesError}
            />
          </div>
        </div>
      </section>

      {/* Brokerage Standards Bar */}
      <section className="border-b border-[#E6E8E7] bg-[#FFFFFF]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-[#E6E8E7] px-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3.5 py-5 sm:pr-6">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F7F7F5] text-[#B48C58]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#202A30]">
                Personally Inspected
              </p>
              <p className="text-xs text-[#737D82]">
                Every listing is verified directly before publication.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 py-5 sm:px-6">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F7F7F5] text-[#B48C58]">
              <MapPin className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#202A30]">
                Prime Neighborhoods
              </p>
              <p className="text-xs text-[#737D82]">
                Coverage across Addis Ababa sub-cities and regional hubs.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 py-5 sm:pl-6">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F7F7F5] text-[#B48C58]">
              <PhoneCall className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-[#202A30]">
                Direct Broker Desk
              </p>
              <p className="text-xs text-[#737D82]">
                {BROKER_CONTACT.FULL_NAME
                  ? `Speak with ${BROKER_CONTACT.FULL_NAME}`
                  : "Speak directly"}
                {brokerPhoneHref ? (
                  <>
                    {" "}
                    (
                    <a
                      href={`tel:${brokerPhoneHref}`}
                      className="font-medium text-[#172B35] hover:underline"
                    >
                      {BROKER_CONTACT.PHONE}
                    </a>
                    )
                  </>
                ) : null}{" "}
                without middlemen.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Properties */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B48C58]">
              Curated Portfolio
            </p>
            <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#172B35] sm:text-3xl">
              Featured Properties
            </h2>
          </div>
          <Link
            href={PUBLIC_ROUTES.PROPERTIES}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E8E7] bg-[#FFFFFF] px-4 py-2 text-sm font-medium text-[#172B35] transition-colors hover:border-[#B48C58] hover:text-[#223D49]"
          >
            <span>View all listings</span>
            <ArrowRight className="h-4 w-4 text-[#B48C58]" />
          </Link>
        </div>

        {showcaseProperties.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E6E8E7] bg-[#FFFFFF] p-12 text-center">
            <Building2 className="mx-auto h-10 w-10 text-[#B48C58] opacity-75" />
            <p className="mt-3 text-base font-semibold text-[#202A30]">
              New Listings Being Prepared
            </p>
            <p className="mt-1 text-sm text-[#737D82]">
              No public listings are published right now. Check back shortly or
              contact the broker directly.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {showcaseProperties.slice(0, 6).map((property, index) => (
              <PropertyCard
                key={property._id}
                property={property}
                priority={index === 0}
              />
            ))}
          </div>
        )}
      </section>

      {/* Property Categories */}
      {categories.length > 0 && (
        <section className="border-y border-[#E6E8E7] bg-[#FFFFFF]">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B48C58]">
                  Explore By Type
                </p>
                <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#172B35] sm:text-3xl">
                  Property Categories
                </h2>
              </div>
              <Link
                href={PUBLIC_ROUTES.CATEGORIES}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#172B35] transition-colors hover:text-[#B48C58]"
              >
                <span>All categories</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {categories.slice(0, 8).map((cat) => (
                <Link
                  key={cat._id}
                  href={PUBLIC_ROUTES.CATEGORY_DETAIL(cat.slug)}
                  className="group flex flex-col justify-between rounded-xl border border-[#E6E8E7] bg-[#F7F7F5] p-5 transition-all hover:border-[#B48C58] hover:bg-[#FFFFFF] hover:shadow-xs"
                >
                  <div>
                    <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-[#172B35] text-[#B48C58] transition-colors group-hover:bg-[#223D49]">
                      <FolderKanban className="h-4 w-4" />
                    </div>
                    <h3 className="text-base font-semibold text-[#202A30]">
                      {cat.category}
                    </h3>
                    {cat.description && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#737D82]">
                        {cat.description}
                      </p>
                    )}
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#172B35] group-hover:text-[#B48C58]">
                    <span>Browse listings</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Why Choose Us */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B48C58]">
            Why Abera Delela
          </p>
          <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#172B35] sm:text-3xl">
            Clear, Single-Point Brokerage Service
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#737D82]">
            Designed for buyers, renters, and property owners who value verified
            facts, transparent pricing, and direct personal service.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-[#E6E8E7] bg-[#FFFFFF] p-7 shadow-[0_1px_3px_rgba(23,43,53,0.04)]">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[#172B35] text-[#B48C58]">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <h3 className="mt-5 text-base font-semibold text-[#202A30]">
              Verified Listings Only
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#737D82]">
              Every property is reviewed and managed by one dedicated broker —
              no duplicate agent posts or unverified listings.
            </p>
          </div>

          <div className="rounded-xl border border-[#E6E8E7] bg-[#FFFFFF] p-7 shadow-[0_1px_3px_rgba(23,43,53,0.04)]">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[#172B35] text-[#B48C58]">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <h3 className="mt-5 text-base font-semibold text-[#202A30]">
              Transparent ETB Pricing
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#737D82]">
              Upfront ETB pricing, clear negotiability indicators, and accurate
              location details across neighborhoods.
            </p>
          </div>

          <div className="rounded-xl border border-[#E6E8E7] bg-[#FFFFFF] p-7 shadow-[0_1px_3px_rgba(23,43,53,0.04)]">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[#172B35] text-[#B48C58]">
              <PhoneCall className="h-5 w-5" />
            </span>
            <h3 className="mt-5 text-base font-semibold text-[#202A30]">
              Direct Inquiry Follow-Up
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#737D82]">
              Submit an inquiry in seconds without creating an account and hear
              back directly from the broker.
            </p>
          </div>
        </div>
      </section>

      {/* Contact Call to Action */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-[#172B35] px-6 py-10 text-white shadow-sm sm:flex-row sm:items-center sm:px-10 sm:py-12">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B48C58]">
              Schedule a Viewing
            </p>
            <h2 className="text-2xl font-semibold tracking-tight">
              Looking for a Specific Property in Ethiopia?
            </h2>
            <p className="max-w-xl text-sm text-[#E6E8E7]/85">
              Reach out directly to schedule a property tour or discuss
              availability, pricing, and title documentation.
            </p>
          </div>
          <Link
            href={PUBLIC_ROUTES.CONTACT}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-[#B48C58] px-6 text-sm font-medium text-white transition-colors hover:bg-[#9F7948]"
          >
            <span>Contact the Broker</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
