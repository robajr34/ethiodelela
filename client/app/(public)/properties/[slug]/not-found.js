import Link from "next/link";
import { Building2, Home, Search } from "lucide-react";
import { PUBLIC_ROUTES } from "@/constants/routes.constants";
import { Button, EmptyState } from "@/components/ui";

export default function PropertyNotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <EmptyState
        icon={Building2}
        title="Property Listing Unavailable"
        description="This property may have been removed, deactivated, or the link you followed is no longer valid."
        action={
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link href={PUBLIC_ROUTES.PROPERTIES}>
              <Button
                variant="primary"
                size="md"
                leftIcon={<Search className="h-4 w-4" />}
              >
                Browse Available Properties
              </Button>
            </Link>
            <Link href={PUBLIC_ROUTES.HOME}>
              <Button
                variant="outline"
                size="md"
                leftIcon={<Home className="h-4 w-4" />}
              >
                Return Home
              </Button>
            </Link>
          </div>
        }
      />
    </div>
  );
}
