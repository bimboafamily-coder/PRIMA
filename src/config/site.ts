/**
 * Site configuration.
 *
 * FIREBASE SETUP:
 * Replace `firebase-applet-config.json` in the project root with your own config.
 * Get it from: Firebase Console → Project Settings → Your apps → SDK setup.
 *
 * ADMIN ACCESS:
 * Set VITE_ADMIN_EMAIL to the Google account email that should have admin access.
 *
 * TENANT ID:
 * Set VITE_CLIENT_ID to scope data in Firestore (e.g. "brushcraft-painting").
 */
import { env } from "@/config/env";
import { paintingPresetEn } from "@/config/presets/painting.en";
import type { BusinessNiche, NichePreset, SiteConfig } from "@/types/site";
import type { UiLanguage } from "@/config/uiLanguage";

const ACTIVE_NICHE: BusinessNiche = "painting";

const PRESETS: Record<BusinessNiche, Record<UiLanguage, NichePreset>> = {
  painting: {
    he: paintingPresetEn, // Hebrew not used — fallback to English
    en: paintingPresetEn,
  },
};

export const siteConfig: SiteConfig = {
  ...PRESETS[ACTIVE_NICHE][env.uiLanguage],
  adminEmail: env.adminEmail || "jarzac84@gmail.com",
  adminEmails: [
    "jarzac84@gmail.com",
    "ligilubor@gmail.com",
  ],
  integrations: {
    leadWebhookUrl: env.leadWebhookUrl,
    analyticsId: env.analyticsId,
  },
};
