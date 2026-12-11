import { getCardBnpl } from "@lib/data/bnpl-batch"
import { bnplOffer } from "@lib/data/bnpl-offer"
import { convertToLocale } from "@lib/util/money"
import { isPriceOnRequest, productBrand } from "@lib/util/catalog"
import { getProductPrice } from "@lib/util/get-product-price"
import { HttpTypes } from "@medusajs/types"
import type { ProductCardProps } from "@lib/theme/contract"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import AddToCartButton from "@modules/laly/components/add-to-cart-button"
import Countdown from "@modules/laly/components/countdown"
import Icon from "@modules/laly/components/icon"
import CardMedia from "@modules/laly/components/product-card/media"
import { intlLocale } from "@i18n/config"
import BnplLine from "@modules/laly/components/product-card/bnpl-line"
import { getLocale, getT } from "@i18n/server"
import ProductToolButtons from "@modules/tools/components/product-tools"

const isInStock = (variant?: HttpTypes.StoreProductVariant) =>
  !!variant &&
  (!variant.manage_inventory ||
    variant.allow_backorder ||
    (variant.inventory_quantity ?? 0) > 0)

export default async function ProductCard({
  product,
  priority = false,
  offerEndsAt,
}: ProductCardProps) {
  const onRequest = isPriceOnRequest(product)
  const [t, locale, bnpl] = await Promise.all([
    getT(),
    getLocale(),
    // Batched with the other cards on the page: one request per page.
    onRequest ? null : getCardBnpl(product.id),
  ])
  const { cheapestPrice } = getProductPrice({ product, locale: intlLocale(locale) })
  const instalment =
    bnpl && cheapestPrice
      ? bnplOffer(bnpl, product.id, cheapestPrice.calculated_price_number, cheapestPrice.currency_code)
      : null
  const variants = product.variants ?? []
  const onlyVariant = variants.length === 1 ? variants[0] : undefined
  const inStock = variants.some(isInStock)
  const onSale = cheapestPrice?.price_type === "sale"
  const metaBrand = (product.metadata as Record<string, unknown> | null)?.brand
  const brandName =
    productBrand(product)?.name ??
    (typeof metaBrand === "string" ? metaBrand : undefined)
  const image = product.thumbnail || product.images?.[0]?.url
  const href = `/products/${product.handle}`

  const action = onRequest ? (
    <LocalizedClientLink
      href={href}
      aria-label={t("layout.request_quote")}
      title={t("layout.request_quote")}
      className="w-9 h-9 small:w-10 small:h-10 shrink-0 rounded-full flex items-center justify-center bg-laly-teal-soft text-laly-teal hover:bg-laly-teal hover:text-white transition-colors"
    >
      <Icon name="chat" size={18} />
    </LocalizedClientLink>
  ) : onlyVariant ? (
    <AddToCartButton variantId={onlyVariant.id} disabled={!isInStock(onlyVariant)} compact />
  ) : (
    <LocalizedClientLink
      href={href}
      aria-label={t("layout.choose_options")}
      title={t("layout.choose_options")}
      className="w-9 h-9 small:w-10 small:h-10 shrink-0 rounded-full flex items-center justify-center bg-laly-teal-soft text-laly-teal hover:bg-laly-teal hover:text-white transition-colors"
    >
      <Icon name="arrowr" size={18} className="rtl:-scale-x-100" />
    </LocalizedClientLink>
  )

  return (
    <article
      className="group h-full flex flex-col bg-white border border-laly-line rounded-card p-2.5 small:p-3 transition-shadow hover:shadow-laly"
      data-testid="product-wrapper"
    >
      <CardMedia
        href={href}
        image={image}
        tintKey={product.id}
        priority={priority}
        brand={brandName}
        discount={onSale ? cheapestPrice?.percentage_diff : null}
        tools={<ProductToolButtons productId={product.id} />}
      />

      <div className="flex flex-col flex-1 pt-3 px-1">
        <h3 className="text-[13.5px] small:text-sm font-bold leading-snug line-clamp-2 min-h-[2.6em]">
          <LocalizedClientLink
            href={href}
            className="hover:text-laly-teal"
            data-testid="product-title"
          >
            <bdi>{product.title}</bdi>
          </LocalizedClientLink>
        </h3>

        <div className="mt-1.5 flex items-center gap-2 flex-wrap">
          <span
            className={`flex items-center gap-1 text-[11.5px] font-bold ${
              inStock ? "text-laly-green" : "text-laly-faint"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                inStock ? "bg-laly-green" : "bg-laly-faint"
              }`}
            />
            {inStock ? t("layout.in_stock") : t("layout.unavailable")}
          </span>
          {onSale && offerEndsAt && (
            <Countdown endsAt={offerEndsAt} variant="chip" />
          )}
        </div>

        <div className="mt-auto pt-3 flex items-end justify-between gap-2">
          {onRequest ? (
            <p
              className="text-sm font-extrabold text-laly-teal"
              data-testid="price-on-request"
            >
              {t("layout.price_on_request")}
            </p>
          ) : cheapestPrice ? (
            <div className="flex flex-col min-w-0">
              {onSale && (
                <span
                  className="text-xs text-laly-faint line-through"
                  data-testid="original-price"
                >
                  {cheapestPrice.original_price}
                </span>
              )}
              <span
                className="text-[15px] small:text-[17px] font-extrabold text-laly-ink whitespace-nowrap"
                data-testid="price"
              >
                {cheapestPrice.calculated_price}
              </span>
            </div>
          ) : (
            <span />
          )}
          {action}
        </div>
        {!onRequest && instalment && cheapestPrice && (
          <BnplLine
            gateway={instalment.gateway}
            text={t("catalog.bnpl_card", {
              count: instalment.instalments,
              amount: convertToLocale({
                amount: instalment.amount,
                currency_code: cheapestPrice.currency_code,
                locale: intlLocale(locale),
              }),
            })}
            providerLabel={t(`catalog.bnpl_with_${instalment.gateway}`)}
          />
        )}
      </div>
    </article>
  )
}
