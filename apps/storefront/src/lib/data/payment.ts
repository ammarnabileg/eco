"use server"

import { sdk } from "@lib/config"
import { getAuthHeaders, getCacheOptions } from "./cookies"
import { HttpTypes } from "@medusajs/types"

// The system "manual" provider takes orders without any payment. Customers
// never see it in production unless ALLOW_MANUAL_PAYMENT=true.
const manualAllowed = () =>
  process.env.NODE_ENV !== "production" || process.env.ALLOW_MANUAL_PAYMENT === "true"

export const listCartPaymentMethods = async (regionId: string) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  const next = {
    ...(await getCacheOptions("payment_providers")),
  }

  return sdk.client
    .fetch<HttpTypes.StorePaymentProviderListResponse>(
      `/store/payment-providers`,
      {
        method: "GET",
        query: { region_id: regionId },
        headers,
        next,
        cache: "force-cache",
      }
    )
    .then(({ payment_providers }) =>
      payment_providers
        .filter((p) => manualAllowed() || !p.id.startsWith("pp_system_default"))
        .sort((a, b) => {
        return a.id > b.id ? 1 : -1
      })
    )
    .catch(() => {
      return null
    })
}
