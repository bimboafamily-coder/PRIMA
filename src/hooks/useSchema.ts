import { useEffect } from "react";
import { siteConfig } from "../config/site";

/**
 * Injects HousePainter JSON-LD structured data into <head>.
 * Uses schema.org/HousePainter for painting businesses.
 */
export function useSchema() {
  useEffect(() => {
    if (typeof document === "undefined") return;

    const { brand, services } = siteConfig;
    const brandAny = brand as Record<string, unknown>;

    const schema: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "HousePainter",
      name: brand.name,
      description: (brandAny.description as string) ?? brand.tagline ?? "",
      url: window.location.origin,
      telephone: brand.phone,
      email: brand.email,
      address: {
        "@type": "PostalAddress",
        addressCountry: "AU",
        addressRegion: "NSW",
        ...(brandAny.city ? { addressLocality: brandAny.city } : {}),
      },
      priceRange: "$$",
      areaServed: {
        "@type": "City",
        name: (brandAny.city as string) ?? "Sydney",
      },
      sameAs: [brand.instagram, brand.facebook, brand.twitter].filter(
        (url) => url && url !== "#"
      ),
    };

    // Add service catalog from preset
    if (services && services.length > 0) {
      schema.hasOfferCatalog = {
        "@type": "OfferCatalog",
        name: "Painting Services",
        itemListElement: services.map((s) => ({
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: s.title,
            description: s.description,
          },
        })),
      };
    }

    // Add opening hours if available
    const businessHours = (siteConfig as Record<string, unknown>).businessHours as
      | Array<{ days: string; open: string; close: string }>
      | undefined;

    if (businessHours && Array.isArray(businessHours)) {
      schema.openingHoursSpecification = businessHours.map((h) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: h.days,
        opens: h.open,
        closes: h.close,
      }));
    }

    // Remove existing schema if present
    const existingScript = document.head.querySelector('script[data-schema="business"]');
    if (existingScript) existingScript.remove();

    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.setAttribute("data-schema", "business");
    script.textContent = JSON.stringify(schema);
    document.head.appendChild(script);

    return () => {
      script.remove();
    };
  }, []);
}
