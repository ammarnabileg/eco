import { storeDescription, storefrontOrigin, storeName } from "../store-identity"

describe("store identity", () => {
  const saved = { ...process.env }
  afterEach(() => {
    process.env = { ...saved }
  })

  it("keeps Laly's name and description when nothing is set", () => {
    delete process.env.STORE_NAME
    delete process.env.STORE_NAME_AR
    delete process.env.STORE_DESCRIPTION
    expect(storeName()).toBe("Laly")
    expect(storeName("ar")).toBe("Laly")
    expect(storeDescription()).toBe("an electronics store in Kuwait")
  })

  it("uses the deployment's own name, with Arabic falling back to the English one", () => {
    process.env.STORE_NAME = " Acme "
    delete process.env.STORE_NAME_AR
    expect(storeName()).toBe("Acme")
    expect(storeName("ar")).toBe("Acme")
    process.env.STORE_NAME_AR = "أكمي"
    expect(storeName("ar")).toBe("أكمي")
    expect(storeName("en")).toBe("Acme")
  })

  it("takes the first storefront address without a trailing slash", () => {
    process.env.STOREFRONT_URL = "https://www.acme.kw/, https://acme.kw"
    expect(storefrontOrigin()).toBe("https://www.acme.kw")
    process.env.STOREFRONT_URL = ""
    expect(storefrontOrigin()).toBe("")
  })
})
