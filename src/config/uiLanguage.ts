export type UiLanguage = "he" | "en";

/** Build-time UI language (`VITE_UI_LANGUAGE`). Default: en */
export function resolveUiLanguage(): UiLanguage {
  const raw = (
    import.meta.env.VITE_UI_LANGUAGE as string | undefined
  )?.trim()
    .toLowerCase();
  if (raw === "he") return "he";
  return "en";
}
