"use client"

import type { Hit } from "instantsearch.js"
import { useEffect, useRef, useState } from "react"
import { useHits, useInstantSearch } from "react-instantsearch"

import { intlLocale } from "@i18n/config"
import { useLocale, useT } from "@i18n/client"
import { getListingBnpl } from "@lib/data/bnpl"
import { BnplListing, EMPTY_BNPL_LISTING, bnplOffer } from "@lib/data/bnpl-offer"
import { convertToLocale } from "@lib/util/money"
import BnplLine from "@modules/laly/components/product-card/bnpl-line"
import CardShell from "@modules/laly/components/product-card/media"
import { PRICE_PILL, PRICE_PILL_ICON } from "@modules/laly/components/product-card/pill"
import Icon from "@modules/laly/components/icon"
import ProductToolButtons from "@modules/tools/components/product-tools"
import useSearchSettled from "@lib/hooks/use-search-settled"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import SkeletonProductGrid from "@modules/skeletons/templates/skeleton-product-grid"
import SearchPagination from "./pagination"
import HitPrice, { HitPricing, getHitPricing } from "./price"

type ProductHit = Hit<
  {
    title: string | null
    handle: string | null
    thumbnail: string | null
    brand?: string | null
    price_on_request?: boolean | null
  } & HitPricing
>

type StoreHitsProps = {
  hitsPerPage: number
  currencyCode: string
}

const HitCard = ({
  hit,
  currencyCode,
  priority,
  bnpl,
}: {
  hit: ProductHit
  currencyCode: string
  priority: boolean
  bnpl: BnplListing
}) => {
  const t = useT()
  const locale = intlLocale(useLocale())
  const href = `/products/${hit.handle}`
  const pricing = hit.price_on_request ? null : getHitPricing(hit, currencyCode)
  const discount = pricing?.discount
  // A price range has no single instalment amount: no line then.
  const instalment =
    pricing && !pricing.isRange
      ? bnplOffer(bnpl, hit.objectID, pricing.min_price, currencyCode)
      : null

  const priceText =
    pricing && !pricing.isRange
      ? convertToLocale({ amount: pricing.min_price, currency_code: pricing.currency_code, locale })
      : null
  const label = hit.price_on_request ? t("layout.request_quote") : t("layout.choose_options")
  const action = (
    <LocalizedClientLink
      href={href}
      aria-label={label}
      title={label}
      className={`${priceText ? PRICE_PILL : "shrink-0 p-1 rounded-full text-white"} bg-laly-teal hover:bg-laly-teal-d`}
    >
      {priceText && (
        <span className="whitespace-nowrap" data-testid="price">
          {priceText}
        </span>
      )}
      <span className={PRICE_PILL_ICON}>
        <Icon
          name={hit.price_on_request ? "chat" : "arrowr"}
          size={14}
          className={hit.price_on_request ? undefined : "rtl:-scale-x-100"}
        />
      </span>
    </LocalizedClientLink>
  )
  const subtitle = hit.price_on_request ? (
    <span className="font-bold text-laly-teal" data-testid="price-on-request">
      {t("catalog.price_on_request")}
    </span>
  ) : pricing?.isRange ? (
    <HitPrice hit={hit} currencyCode={currencyCode} />
  ) : pricing?.original_price ? (
    <span className="line-through" data-testid="original-price">
      {convertToLocale({ amount: pricing.original_price, currency_code: pricing.currency_code, locale })}
    </span>
  ) : null

  return (
    <article className="h-full flex flex-col gap-1.5" data-testid="product-wrapper">
      <CardShell
        href={href}
        image={hit.thumbnail}
        tintKey={hit.objectID}
        priority={priority}
        brand={hit.brand}
        tools={<ProductToolButtons productId={hit.objectID} />}
        chip={discount ? <bdi>-{discount}%</bdi> : null}
        title={hit.title ?? ""}
        subtitle={subtitle}
        action={action}
      />
      {instalment && pricing && (
        <div className="px-1">
          <BnplLine
            gateway={instalment.gateway}
            text={t("catalog.bnpl_card", {
              count: instalment.instalments,
              amount: convertToLocale({
                amount: instalment.amount,
                currency_code: pricing.currency_code,
                locale,
              }),
            })}
            providerLabel={t(`catalog.bnpl_with_${instalment.gateway}`)}
          />
        </div>
      )}
    </article>
  )
}

const StoreHits = ({ hitsPerPage, currencyCode }: StoreHitsProps) => {
  const t = useT()
  const { items } = useHits<ProductHit>()
  const { status, error, indexUiState } = useInstantSearch()
  const { isSearching, hasNoResultsYet } = useSearchSettled()

  const { page, ...refinements } = indexUiState
  const currentPage = page ?? 1
  const refinementKey = JSON.stringify(refinements)

  const settled = useRef({ page: currentPage, refinementKey })

  useEffect(() => {
    if (!isSearching) {
      settled.current = { page: currentPage, refinementKey }
    }
  }, [isSearching, currentPage, refinementKey])

  const isPagingOnly =
    refinementKey === settled.current.refinementKey &&
    currentPage !== settled.current.page

  const showSkeleton = hasNoResultsYet || (isSearching && isPagingOnly)

  // Instalment eligibility for the whole page of hits in one request,
  // refreshed when the page of results changes.
  const pageIds = items
    .filter((h) => h.handle && !h.price_on_request)
    .map((h) => h.objectID)
    .join(",")
  const [bnpl, setBnpl] = useState<BnplListing>(EMPTY_BNPL_LISTING)
  useEffect(() => {
    if (!pageIds) return
    let current = true
    getListingBnpl(pageIds.split(","))
      .then((listing) => current && setBnpl(listing))
      .catch(() => undefined)
    return () => {
      current = false
    }
  }, [pageIds])

  if (status === "error") {
    return (
      <p
        className="py-16 text-center text-sm font-bold text-laly-red"
        data-testid="products-error"
      >
        {t("catalog.load_error")}
        {error?.message ? (
          <>
            {": "}
            <span dir="ltr">{error.message}</span>
          </>
        ) : (
          "."
        )}
      </p>
    )
  }

  return (
    <>
      {showSkeleton ? (
        <SkeletonProductGrid numberOfProducts={hitsPerPage} />
      ) : !items.length ? (
        <div
          className="py-16 px-4 text-center bg-white border border-laly-line rounded-card"
          data-testid="no-products"
        >
          <p className="text-base font-extrabold text-laly-ink">
            {t("catalog.no_matches")}
          </p>
          <p className="mt-1 text-sm text-laly-mut">
            {t("catalog.no_matches_hint")}
          </p>
        </div>
      ) : (
        <ul
          className="grid grid-cols-2 w-full small:grid-cols-3 medium:grid-cols-4 gap-3 small:gap-4"
          data-testid="products-list"
        >
          {items.map((hit, index) =>
            hit.handle ? (
              <li key={hit.objectID}>
                <HitCard
                  hit={hit}
                  currencyCode={currencyCode}
                  priority={index < 4}
                  bnpl={bnpl}
                />
              </li>
            ) : null
          )}
        </ul>
      )}
      <SearchPagination />
    </>
  )
}

export default StoreHits
