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
import CardShell from "@modules/laly/components/product-card/media"
import { PRICE_PILL, PRICE_PILL_ICON } from "@modules/laly/components/product-card/pill"
import { categoryName } from "@lib/util/category-name"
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
  const category = product.categories?.[0]
  const discount = onSale ? cheapestPrice?.percentage_diff : null

  const linkPill = (label: string, icon: "chat" | "arrowr", text?: string) => (
    <LocalizedClientLink
      href={href}
      aria-label={label}
      title={label}
      className={`${text ? PRICE_PILL : "shrink-0 p-1 rounded-full text-white"} bg-laly-teal hover:bg-laly-teal-d`}
    >
      {text && (
        <span className="whitespace-nowrap" data-testid="price">
          {text}
        </span>
      )}
      <span className={PRICE_PILL_ICON}>
        <Icon name={icon} size={14} className={icon === "arrowr" ? "rtl:-scale-x-100" : undefined} />
      </span>
    </LocalizedClientLink>
  )

  const price = cheapestPrice?.calculated_price
  const action = onRequest
    ? linkPill(t("layout.request_quote"), "chat")
    : onlyVariant && price
      ? <AddToCartButton variantId={onlyVariant.id} disabled={!isInStock(onlyVariant)} price={price} />
      : linkPill(t("layout.choose_options"), "arrowr", price)

  const subtitle = onRequest ? (
    <span className="font-bold text-laly-teal" data-testid="price-on-request">
      {t("layout.price_on_request")}
    </span>
  ) : onSale && cheapestPrice ? (
    <span className="line-through" data-testid="original-price">
      {cheapestPrice.original_price}
    </span>
  ) : category ? (
    // Too squeezed to read next to the price on phones.
    <span className="hidden small:inline">{categoryName(category, locale)}</span>
  ) : null

  const chip = !inStock
    ? t("layout.unavailable")
    : discount
      ? <bdi>-{discount}%</bdi>
      : null

  return (
    <article className="h-full flex flex-col gap-1.5" data-testid="product-wrapper">
      <CardShell
        href={href}
        image={image}
        tintKey={product.id}
        priority={priority}
        brand={brandName}
        tools={<ProductToolButtons productId={product.id} />}
        chip={chip}
        title={product.title}
        subtitle={subtitle}
        action={action}
      />
      {onSale && offerEndsAt && (
        <div className="px-1">
          <Countdown endsAt={offerEndsAt} variant="chip" />
        </div>
      )}
      {!onRequest && instalment && cheapestPrice && (
        <div className="px-1">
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
        </div>
      )}
    </article>
  )
}
