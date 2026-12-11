import Image from "next/image"
import type { ReactNode } from "react"

import LocalizedClientLink from "@modules/common/components/localized-client-link"
import PlaceholderImage from "@modules/common/icons/placeholder-image"

// Soft backgrounds that vary from card to card. Product photos are shot on
// white; multiply blending drops that white into the tint.
// Stronger than the page tints so each card stands out on the light page.
const TINTS = ["bg-[#CFE6EA]", "bg-[#F7E6BC]", "bg-[#D3EEDF]", "bg-[#DCE3F0]"]

const tintFor = (key: string) => {
  let sum = 0
  for (let i = 0; i < key.length; i++) sum += key.charCodeAt(i)
  return TINTS[sum % TINTS.length]
}

// The small dip at the top centre of the card.
const NOTCH =
  "polygon(0 0,29% 0,32% .12%,35% .5%,38% 1.25%,42% 2.55%,46% 3.35%,50% 3.6%,54% 3.35%,58% 2.55%,62% 1.25%,65% .5%,68% .12%,71% 0,100% 0,100% 100%,0 100%)"

/**
 * A product card in one piece: the photo fills a tinted card, the brand and
 * the tools float at the top, a chip above the bottom bar, and the bar
 * holds the name, a subtitle and the price action.
 */
export default function CardShell({
  href,
  image,
  tintKey,
  priority = false,
  brand,
  tools,
  chip,
  title,
  subtitle,
  action,
}: {
  href: string
  image?: string | null
  // Any stable id: the same product always gets the same tint.
  tintKey: string
  priority?: boolean
  brand?: string | null
  tools?: ReactNode
  chip?: ReactNode
  title: string
  subtitle?: ReactNode
  action: ReactNode
}) {
  return (
    <div
      className={`group relative aspect-[3/4] overflow-hidden rounded-[14%/10.5%] transition-transform duration-300 hover:-translate-y-1 ${tintFor(tintKey)}`}
      style={{ clipPath: NOTCH }}
    >
      <LocalizedClientLink href={href} className="absolute inset-0 block" tabIndex={-1} aria-hidden="true">
        {image ? (
          <Image
            src={image}
            alt=""
            fill
            priority={priority}
            sizes="(max-width: 1024px) 50vw, 280px"
            className="object-contain px-[6%] pt-[17%] pb-[36%] mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.05]"
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center pb-[20%]">
            <PlaceholderImage size={24} />
          </span>
        )}
      </LocalizedClientLink>

      {brand && (
        <span className="pointer-events-none absolute top-[4%] start-[5%] hidden small:block max-w-[58%] truncate rounded-full bg-white/85 px-2.5 py-1 font-latin text-[11px] small:text-xs font-bold text-laly-ink">
          <bdi>{brand}</bdi>
        </span>
      )}
      {tools && <div className="absolute top-[3.5%] end-[4%]">{tools}</div>}

      {chip && (
        <span className="pointer-events-none absolute bottom-[31%] end-[6%] rounded-full bg-laly-deep px-2.5 py-1 text-[11px] font-bold text-white">
          {chip}
        </span>
      )}

      <div className="absolute bottom-[3.5%] inset-x-[4.5%] rounded-[18px] bg-white/90 p-1.5 ps-2.5 small:ps-3">
        <LocalizedClientLink href={href} className="block pe-1" data-testid="product-title">
          <b className="block truncate text-[12.5px] small:text-sm font-bold text-laly-ink" title={title}>
            <bdi>{title}</bdi>
          </b>
        </LocalizedClientLink>
        <div className="mt-1 flex items-center justify-between gap-1.5">
          <span className="min-w-0 truncate text-[11px] small:text-xs text-laly-mut">{subtitle}</span>
          {action}
        </div>
      </div>
    </div>
  )
}
