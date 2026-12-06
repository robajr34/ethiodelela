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
import { SITE_NAME, SITE_URL } from "@/constants/app.constants";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import {
  fetchFeaturedProperties,
  fetchPublicCategories,
  fetchPublicProperties,
} from "@/lib/server-api";
import { buildPropertySlug, formatLocation, formatPriceETB } from "@/utils/format.utils";
import { PropertyCard } from "@/components/public/PropertyCard";
import { PublicHeroSearch } from "@/components/public/PublicHeroSearch";
import { Badge } from "@/components/ui";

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
  const [featured, categories, latestData] = await Promise.all([
    fetchFeaturedProperties(6),
    fetchPublicCategories(),
    fetchPublicProperties({ limit: 6, sort: "newest" }),
  ]);

  const showcaseProperties =
    featured.length > 0 ? featured : latestData.properties || [];
  const heroSpotlight = showcaseProperties[0] || null;
  const heroImageUrl = heroSpotlight?.images?.[0]?.url || null;

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3.5 py-1 text-xs font-medium text-[var(--primary)]">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                <span>Direct Ethiopian Property Brokerage</span>
              </div>

              <h1 className="text-3xl font-semibold tracking-tight text-[var(--primary)] sm:text-5xl sm:leading-[1.12]">
                Verified Properties Across Ethiopia, Guided by One Trusted Broker.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)]">
                Explore curated residential homes, condominiums, villas, and commercial spaces with transparent pricing and direct, accountable communication.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={PUBLIC_ROUTES.PROPERTIES}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-[var(--primary)] px-5 text-sm font-medium text-[var(--primary-foreground)] transition-colors hover:bg-[var(--primary-hover)]"
                >
                  <span>Browse All Properties</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={PUBLIC_ROUTES.CONTACT}
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)]"
                >
                  Speak With the Broker
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              {heroSpotlight ? (
                <Link
                  href={PUBLIC_ROUTES.PROPERTY_DETAIL(buildPropertySlug(heroSpotlight))}
                  className="group block overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg)]"
                >
                  <div className="relative aspect-[16/10] w-full bg-[var(--surface-muted)]">
                    {heroImageUrl ? (
                      <Image
                        src={heroImageUrl}
                        alt={heroSpotlight.name}
                        fill
                        priority
                        sizes="(max-width: 1024px) 100vw, 42vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[var(--text-secondary)]">
                        <Building2 className="h-12 w-12 opacity-40" />
                      </div>
                    )}
                    <div className="absolute left-3 top-3">
                      <Badge variant="accent">Spotlight Listing</Badge>
                    </div>
                  </div>
                  <div className="space-y-1.5 p-5">
                    <p className="text-base font-semibold text-[var(--text)] line-clamp-1">
                      {heroSpotlight.name}
                    </p>
                    <p className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        {formatLocation(heroSpotlight.location)}
                      </span>
                    </p>
                    <p className="pt-1 text-base font-semibold text-[var(--primary)]">
                      {formatPriceETB(heroSpotlight.price)}
                    </p>
                  </div>
                </Link>
              ) : (
                <div className="flex aspect-[16/10] flex-col items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-8 text-center">
                  <Building2 className="h-12 w-12 text-[var(--accent)]" />
                  <p className="mt-4 text-base font-semibold text-[var(--primary)]">
                    Curated Listings Coming Soon
                  </p>
                  <p className="mt-1 max-w-xs text-sm text-[var(--text-secondary)]">
                    Every property published here is personally inspected and represented directly by the EthioDelala broker.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-10">
            <PublicHeroSearch categories={categories} />
          </div>
        </div>
      </section>

      {/* Featured Properties */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              Featured Selection
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-[var(--primary)]">
              Featured Properties
            </h2>
          </div>
          <Link
            href={PUBLIC_ROUTES.PROPERTIES}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--primary)] hover:text-[var(--accent)]"
          >
            <span>View all listings</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {showcaseProperties.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
            No public listings are published right now. Check back shortly or contact the broker directly.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {showcaseProperties.slice(0, 6).map((property, index) => (
              <PropertyCard
                key={property._id}
                property={property}
                priority={index === 0 && !heroSpotlight}
              />
            ))}
          </div>
        )}
      </section>

      {/* Property Categories */}
      {categories.length > 0 && (
        <section className="border-y border-[var(--border)] bg-[var(--surface)]">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                  Explore By Type
                </p>
                <h2 className="mt-1 text-2xl font-semibold text-[var(--primary)]">
                  Property Categories
                </h2>
              </div>
              <Link
                href={PUBLIC_ROUTES.CATEGORIES}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--primary)] hover:text-[var(--accent)]"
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
                  className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] p-5 transition-colors hover:border-[var(--accent)]"
                >
                  <div>
                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--primary)]/10 text-[var(--primary)]">
                      <FolderKanban className="h-4 w-4" />
                    </div>
                    <h3 className="text-base font-semibold text-[var(--text)]">
                      {cat.category}
                    </h3>
                    {cat.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">
                        {cat.description}
                      </p>
                    )}
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)]">
                    <span>Browse listings</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Why Choose Us */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Why EthioDelala
          </p>
          <h2 className="mt-1 text-2xl font-semibold text-[var(--primary)]">
            Clear, Single-Point Brokerage Service
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <ShieldCheck className="h-6 w-6 text-[var(--accent)]" />
            <h3 className="mt-4 text-base font-semibold text-[var(--text)]">
              Verified Listings Only
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Every property is reviewed and managed by one dedicated broker — no duplicate agent posts or unverified listings.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <CheckCircle2 className="h-6 w-6 text-[var(--accent)]" />
            <h3 className="mt-4 text-base font-semibold text-[var(--text)]">
              Transparent Pricing
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Upfront ETB pricing, clear negotiability indicators, and accurate location details across neighborhoods.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <PhoneCall className="h-6 w-6 text-[var(--accent)]" />
            <h3 className="mt-4 text-base font-semibold text-[var(--text)]">
              Direct Inquiry Follow-Up
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Submit an inquiry in seconds without creating an account and hear back directly from the broker.
            </p>
          </div>
        </div>
      </section>

      {/* Contact Call to Action */}
      <section className="border-t border-[var(--border)] bg-[var(--primary)] text-[var(--primary-foreground)]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-14 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold">
              Looking for a Specific Property in Ethiopia?
            </h2>
            <p className="max-w-xl text-sm opacity-85">
              Reach out directly to schedule a viewing or discuss availability, pricing, and documentation.
            </p>
          </div>
          <Link
            href={PUBLIC_ROUTES.CONTACT}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-[var(--accent)] px-5 text-sm font-medium text-[var(--accent-foreground)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <span>Contact the Broker</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
