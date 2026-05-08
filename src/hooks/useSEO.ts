import { useEffect } from "react";
import { siteConfig } from "../config/site";

function setMetaByName(name: string, content: string) {
  let el = document.head.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute("name", name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setMetaByProperty(property: string, content: string) {
  let el = document.head.querySelector(
    `meta[property="${property}"]`,
  ) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute("property", property);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setCanonical(href: string) {
  let link = document.head.querySelector(
    'link[rel="canonical"]',
  ) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  link.setAttribute("href", href);
}

function setHreflang(hreflang: string, href: string) {
  let link = document.head.querySelector(
    `link[rel="alternate"][hreflang="${hreflang}"]`,
  ) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "alternate");
    link.setAttribute("hreflang", hreflang);
    document.head.appendChild(link);
  }
  link.setAttribute("href", href);
}

/**
 * Resolves the OG image URL from brand config or fallback.
 */
function resolveOgImageUrl(origin: string): string {
  const { brand } = siteConfig;
  const ogImage = (brand as Record<string, unknown>).ogImage as string | undefined;
  if (ogImage?.trim()) {
    if (ogImage.startsWith("http://") || ogImage.startsWith("https://")) return ogImage;
    const path = ogImage.startsWith("/") ? ogImage : `/${ogImage}`;
    return `${origin}${path}`;
  }
  return `${origin}/images/og-image.jpg`;
}

/**
 * Syncs document meta tags from siteConfig.brand.
 * Hardcoded for en_AU (Australian English).
 */
export function syncDocumentMetaFromSiteConfig() {
  if (typeof document === "undefined") return;

  const { brand } = siteConfig;
  const shareTitle = `${brand.name} | ${brand.tagline}`;
  const shareDescription = (brand as Record<string, unknown>).description as string ?? brand.tagline ?? "";

  document.title = brand.name;
  setMetaByName("description", shareDescription);

  const origin = window.location.origin;
  const canonicalUrl = `${origin}/`;
  const ogImageUrl = resolveOgImageUrl(origin);

  setCanonical(canonicalUrl);
  setMetaByProperty("og:url", canonicalUrl);
  setMetaByProperty("og:title", shareTitle);
  setMetaByProperty("og:description", shareDescription);
  setMetaByProperty("og:type", "website");
  setMetaByProperty("og:image", ogImageUrl);
  setMetaByProperty("og:image:width", "1200");
  setMetaByProperty("og:image:height", "630");

  setMetaByName("twitter:card", "summary_large_image");
  setMetaByName("twitter:title", shareTitle);
  setMetaByName("twitter:description", shareDescription);
  setMetaByName("twitter:image", ogImageUrl);

  // Australia — English only
  setMetaByProperty("og:locale", "en_AU");
  setHreflang("en", canonicalUrl);
  setHreflang("x-default", canonicalUrl);

  document.documentElement.setAttribute("lang", "en");
}

/**
 * React hook — applies SEO meta tags on mount.
 */
export function useSEO() {
  useEffect(() => {
    syncDocumentMetaFromSiteConfig();
  }, []);
}
