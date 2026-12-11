import type { Locale } from "@i18n/config"
import type { SpecGroup, SpecRow } from "@lib/util/catalog"
import { localize } from "@lib/util/localize"

const MAX = 4
// Long values (lists, sentences) belong in the full table, not a small card.
const MAX_VALUE = 26

/**
 * Up to four headline specs as cards under the buy buttons. Filterable specs
 * come first (the template marks the ones shoppers compare on), then the
 * rest in table order. The full table stays in the Specifications tab.
 */
export default function KeySpecs({ groups, locale }: { groups: SpecGroup[]; locale: Locale }) {
  const rows = groups.flatMap((g) => g.rows)
  const fits = (r: SpecRow) => {
    const value = localize(r, "value", locale)
    return !!value && value.length <= MAX_VALUE
  }
  const picked = [...rows.filter((r) => r.filterable && fits(r)), ...rows.filter((r) => !r.filterable && fits(r))].slice(0, MAX)
  if (picked.length < 2) return null

  return (
    <dl className="grid grid-cols-2 small:grid-cols-4 gap-2" data-testid="key-specs">
      {picked.map((row) => (
        <div key={row.key} className="rounded-[14px] bg-laly-bg border border-laly-line px-3 py-2.5 min-w-0">
          <dt className="text-[11.5px] text-laly-mut truncate">{localize(row, "label", locale)}</dt>
          <dd dir="auto" className="mt-0.5 text-[13.5px] font-extrabold text-laly-ink line-clamp-2 leading-snug">
            {localize(row, "value", locale)}
          </dd>
        </div>
      ))}
    </dl>
  )
}
