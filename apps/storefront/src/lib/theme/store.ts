import type { Locale } from "@i18n/config"
import theme from "@theme/theme.json"

/** The store's name in a language, from the active theme's theme.json. */
export const storeName = (locale: Locale): string => theme.store[locale] ?? theme.store.ar
