import HeroCarousel from "./carousel"

// The secondary button opens the installation page and its booking form.
import type { HeroProps } from "@lib/theme/contract"

export default function Hero({ slides }: HeroProps) {
  if (!slides.length) {
    return null
  }
  return <HeroCarousel slides={slides} installHref="/installation" />
}
