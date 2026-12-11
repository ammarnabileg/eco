import Image from "next/image"
import type { ReactNode } from "react"

import LocalizedClientLink from "@modules/common/components/localized-client-link"
import PlaceholderImage from "@modules/common/icons/placeholder-image"

// Soft backgrounds that vary from card to card. Product photos are shot on
// white; multiply blending drops that white into the tint.
const TINTS = ["bg-laly-teal-soft", "bg-laly-sand-soft", "bg-laly-green-soft", "bg-laly-teal-faint"]

const tintFor = (key: string) => {
  let sum = 0
  for (let i = 0; i < key.length; i++) sum += key.charCodeAt(i)
  return TINTS[sum % TINTS.length]
}

/** The image area of a product card, with brand, discount and tools on top. */
export default function CardMedia({
  href,
  image,
  tintKey,
  priority = false,
  brand,
  discount,
  tools,
}: {
  href: string
  image?: string | null
  // Any stable id: the same product always gets the same tint.
  tintKey: string
  priority?: boolean
  brand?: string | null
  discount?: number | string | null
  tools?: ReactNode
}) {
  return (
    <div className={`relative aspect-[4/3] rounded-[20px] overflow-hidden ${tintFor(tintKey)}`}>
      <LocalizedClientLink href={href} className="absolute inset-0 block" tabIndex={-1} aria-hidden="true">
        {image ? (
          <Image
            src={image}
            alt=""
            fill
            priority={priority}
            sizes="(max-width: 1024px) 50vw, 280px"
            className="object-contain p-5 mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.05]"
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center">
            <PlaceholderImage size={24} />
          </span>
        )}
      </LocalizedClientLink>
      {brand && (
        <span
          className="pointer-events-none absolute top-2.5 start-2.5 max-w-[55%] truncate rounded-full bg-white/90 px-2.5 py-1 font-latin text-[11px] font-bold text-laly-ink shadow-sm"
        >
          <bdi>{brand}</bdi>
        </span>
      )}
      {tools && <div className="absolute top-2 end-2">{tools}</div>}
      {discount ? (
        <span
          className="pointer-events-none absolute bottom-2.5 start-2.5 rounded-full bg-laly-red px-2 py-0.5 text-[11px] font-extrabold text-white"
        >
          <bdi>-{discount}%</bdi>
        </span>
      ) : null}
    </div>
  )
}
