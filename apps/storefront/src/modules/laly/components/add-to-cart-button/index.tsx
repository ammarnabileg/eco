"use client"

import { useParams } from "next/navigation"
import { useState, useTransition } from "react"

import { addToCart } from "@lib/data/cart"
import Icon from "@modules/laly/components/icon"
import { PRICE_PILL, PRICE_PILL_ICON } from "@modules/laly/components/product-card/pill"
import { useT } from "@i18n/client"

export default function AddToCartButton({
  variantId,
  disabled,
  compact = false,
  price,
}: {
  variantId?: string
  disabled?: boolean
  // A round icon-only button (product cards); the label stays for screen readers.
  compact?: boolean
  // With a price: the card's price pill, price text plus a round cart icon.
  price?: string
}) {
  const t = useT()
  const { countryCode } = useParams() as { countryCode: string }
  const [isPending, startTransition] = useTransition()
  const [state, setState] = useState<"idle" | "added" | "error">("idle")

  const handleClick = () => {
    if (!variantId) {
      return
    }
    startTransition(async () => {
      try {
        await addToCart({ variantId, quantity: 1, countryCode })
        setState("added")
      } catch {
        setState("error")
      }
      setTimeout(() => setState("idle"), 2000)
    })
  }

  const label = disabled
    ? t("layout.out_of_stock")
    : isPending
      ? t("layout.adding")
      : state === "added"
        ? t("layout.added")
        : state === "error"
          ? t("layout.try_again")
          : t("layout.add_to_cart")

  if (price) {
    const done = state === "added"
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled || isPending || !variantId}
        aria-live="polite"
        aria-label={`${label} · ${price}`}
        title={label}
        className={`${PRICE_PILL} ${
          done ? "bg-laly-green" : disabled ? "bg-laly-faint" : "bg-laly-teal hover:bg-laly-teal-d"
        } disabled:cursor-not-allowed`}
        data-testid="add-product-button"
      >
        <span className="whitespace-nowrap" data-testid="price">{price}</span>
        <span className={PRICE_PILL_ICON}>
          <Icon name={done ? "check" : "cart"} size={14} />
        </span>
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || isPending || !variantId}
      aria-live="polite"
      aria-label={compact ? label : undefined}
      title={compact ? label : undefined}
      className={`${
        compact ? "w-9 h-9 small:w-10 small:h-10 shrink-0 rounded-full" : "w-full h-10 rounded-btn gap-2 text-[13px] font-bold"
      } flex items-center justify-center transition-colors disabled:cursor-not-allowed ${
        state === "added"
          ? "bg-laly-green text-white"
          : disabled
            ? "bg-laly-line text-laly-faint"
            : compact
              ? "bg-laly-teal text-white hover:bg-laly-teal-d"
              : "bg-laly-teal-soft text-laly-teal hover:bg-laly-teal hover:text-white"
      }`}
      data-testid="add-product-button"
    >
      <Icon name={state === "added" ? "check" : "cart"} size={compact ? 18 : 17} />
      {!compact && label}
    </button>
  )
}
