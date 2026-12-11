import type { HeroSlide } from "@lib/data/content"
import type { HttpTypes } from "@medusajs/types"

/**
 * The theme contract: the components every theme must provide, and the props
 * the core passes them. A theme only draws; cart, checkout, payments, search,
 * translations and data loading stay in the core and are not overridable.
 *
 * Bump THEME_CONTRACT_VERSION when a slot is added or a prop changes, and say
 * what changed in docs/THEMES.md: every theme declares the version it targets.
 */
export const THEME_CONTRACT_VERSION = 3

export type LogoProps = {
  // White wordmark for dark backgrounds (mobile header).
  inverted?: boolean
  withTagline?: boolean
}

export type ProductCardProps = {
  product: HttpTypes.StoreProduct
  priority?: boolean
  // End of the sale price list this product is in, for a real countdown.
  offerEndsAt?: string
}

export type HeroProps = {
  // Hero slides from the admin's store content.
  slides: HeroSlide[]
}

// Per-language overrides of core translation keys: { ar: { pages: { key: "…" } } }.
export type ThemeMessages = Partial<Record<"ar" | "en", Record<string, Record<string, string>>>>

type Slot<P> = (props: P) => React.ReactNode | Promise<React.ReactNode>

export type ThemeSlots = {
  Logo: Slot<LogoProps>
  ProductCard: Slot<ProductCardProps>
  // The whole site header, desktop and mobile. Search, cart, language
  // switch and mobile bar are core components the header places.
  Header: Slot<Record<string, never>>
  Hero: Slot<HeroProps>
  Footer: Slot<Record<string, never>>
}
