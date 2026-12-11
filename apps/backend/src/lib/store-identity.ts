// The store this deployment serves. Each client has its own backend, so the
// name and description come from that deployment's environment; the defaults
// are Laly's, which keeps the existing store unchanged without new variables.
export function storeName(locale: "ar" | "en" = "en"): string {
  const en = process.env.STORE_NAME?.trim() || "Laly"
  return locale === "ar" ? process.env.STORE_NAME_AR?.trim() || en : en
}

// One line for the AI prompts: what the store sells and where.
export function storeDescription(): string {
  return process.env.STORE_DESCRIPTION?.trim() || "an electronics store in Kuwait"
}

// First storefront address, for links in messages and outgoing request headers.
export function storefrontOrigin(): string {
  return (process.env.STOREFRONT_URL ?? "").split(",")[0].trim().replace(/\/$/, "")
}
