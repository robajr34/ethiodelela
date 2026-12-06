import { SITE_URL } from "@/constants/app.constants";

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/properties", "/categories", "/about", "/contact"],
        disallow: ["/login", "/setup-admin", "/dashboard"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
