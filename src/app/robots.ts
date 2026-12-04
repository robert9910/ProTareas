import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.protareas.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/about", "/terms", "/privacy", "/register", "/login"],
      disallow: ["/api/", "/auth/", "/dashboard", "/tasks", "/messages", "/profile", "/settings", "/admin", "/reset-password"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
