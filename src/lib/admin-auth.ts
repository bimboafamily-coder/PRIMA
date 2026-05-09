import type { User } from "firebase/auth";
import { siteConfig } from "../config/site";

export function normalizeEmail(email: string | null | undefined): string {
  return (email ?? "").trim().toLowerCase();
}

/**
 * Admin gate: user must be signed in and email must match
 * siteConfig.adminEmail or be in siteConfig.adminEmails list.
 */
export function isAdminUser(user: User | null): boolean {
  if (!user?.email) return false;
  const userEmail = normalizeEmail(user.email);

  const primary = normalizeEmail(siteConfig.adminEmail);
  if (primary && userEmail === primary) return true;

  const list = (siteConfig as Record<string, unknown>).adminEmails;
  if (Array.isArray(list)) {
    return list.some((e) => normalizeEmail(e as string) === userEmail);
  }

  return false;
}
