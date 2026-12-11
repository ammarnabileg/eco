# Themes

A theme is the look of a storefront: colours, radius, shadow, fonts, and a few
components (header, logo, home hero, product card, footer). Everything else — cart, checkout,
payments, instalments, search, translations, order tracking, data loading — is
the **core** and is the same for every store. A theme draws; it does not decide
what a customer can buy, pay or see about an order.

One theme per build. `STORE_THEME=<name>` picks the folder under
`apps/storefront/src/themes/`; changing it means a new build and deploy. There
is no uploading of theme code into a running site: theme code runs on the
server, and accepting it from an admin form would let anyone with an admin
login run code next to the store's payment keys and customer data.

## Folder layout

```text
src/themes/<name>/
├── theme.json              # name, label, version, contract, design tokens
├── index.ts                # type-checks the components against the contract
├── fonts.ts                # font CSS imports (bundled, no Google requests)
├── messages.ts             # store-specific wording that replaces core text keys
└── components/
    ├── header.tsx          # no props — the whole header, desktop and mobile
    ├── logo.tsx            # LogoProps
    ├── hero/index.tsx      # HeroProps — home page hero (a slot may be a file or a folder)
    ├── product-card.tsx    # ProductCardProps
    └── footer.tsx          # no props
```

The props for each component are in `src/lib/theme/contract.ts`. The core
imports them as `@theme/components/<slot>`.

### theme.json

| Field | Meaning |
|---|---|
| `name` | Must equal the folder name. Lowercase letters, digits, dashes. |
| `store` | The store's name per language, `{ "ar": "…", "en": "…" }`. Fills `{store}` in every core text (titles, copyright, SEO descriptions) and the browser-tab suffix. |
| `version` | `1.0.0` style. Bump it on every release you hand over. |
| `contract` | Contract version the theme targets. Currently `3`. |
| `tokens.colors` | Every key of the `laly` theme, as `#RRGGBB`. Used as Tailwind classes `bg-laly-teal`, `text-laly-ink`, … The `laly-` prefix is the token namespace for every theme, so class names never change between themes. |
| `tokens.radius` | `card` and `btn` → `rounded-card`, `rounded-btn`. |
| `tokens.shadow` | `shadow-laly`. |
| `tokens.fonts` | `sans` (Arabic + UI) and `latin` (`font-latin`). Load the files in `fonts.ts`. |

### messages.ts

Core text lives in `src/i18n/messages/<lang>/<namespace>.json` and says
`{store}` wherever the store's name goes. A theme replaces individual keys
with wording that is true for that store only, e.g. an SEO description that
names its product lines:

```ts
const messages: ThemeMessages = {
  ar: { pages: { home_title: "Acme — كل حاجة للمطبخ في الكويت" } },
  en: { pages: { home_title: "Acme — everything for your kitchen in Kuwait" } },
}
```

Never write claims there that the business has not confirmed (warranty,
delivery times, "authorized dealer", stock). `pnpm theme new` starts a theme
with no overrides, so a copy of `laly` never inherits Laly's wording.

Two gradients are built from the colour tokens: `bg-laly-deep-grad` (dark
surfaces: mobile header, page banners) and `bg-laly-hero` (home hero). The
on-dark text colour is `text-laly-on-deep`, text on the sand accent is
`text-laly-on-sand`, long-form body text is `text-laly-body`.

Colours that belong to other brands stay fixed whatever the theme: WhatsApp
green, the KNET / Taly / Deema marks.

Colour tokens also feed the Medusa UI variables used by the older starter
pages (account, checkout), so those follow the theme too.

## Rules (enforced by `pnpm theme check`)

A theme may import from `@lib/*`, `@modules/*`, `@i18n/*`, React and Next. It
may **not**: import Node modules, read `process.env`, call `fetch`, declare
server actions, use `eval`/`new Function`/dynamic `import()`/`require`, inject
raw HTML or `<script>` tags, touch customer/cart/order/payment data functions,
or load CSS from the internet. Allowed files: `.ts .tsx .json .css .md .svg
.png .jpg .jpeg .webp .avif .woff2`, each under 2 MB, no symlinks.

These checks catch mistakes and obvious abuse. They are **not** a sandbox: a
determined developer can get around a pattern check. Review every theme diff
before committing it, the same as any pull request.

All user-facing text goes through the translation files (`useT` / `getT`), not
hard-coded strings, and layouts use logical classes (`ms-`, `pe-`, `start-`) so
Arabic (RTL) and English (LTR) both work.

## Commands (from `apps/storefront`)

```bash
pnpm theme new acme --from laly     # start a theme by copying an existing one
STORE_THEME=acme pnpm dev           # run it locally
pnpm theme check acme               # rules + type-check against the contract
pnpm theme pack acme                # dist/themes/acme-<version>.tar.gz (theme + docs)
pnpm theme pack acme --kit          # the storefront source with the theme inside, to run it
pnpm theme install ~/acme-1.2.0.tar.gz [--force]
```

`install` refuses archives with links, absolute paths or `..`, requires exactly
one `theme/<name>/` folder, validates and type-checks it, and only then copies
it into `src/themes/`. It never replaces `laly` without `--force`. It does not
commit or deploy: review `git diff`, commit, then deploy with the new
`STORE_THEME`.

## Working with an outside developer

1. Commit first, then `pnpm theme pack <name> --kit` and send the archive. It
   holds this file, the contract, and the storefront source as last committed
   with the theme in `src/themes/<name>/` (no backend, no `.env`, no keys —
   those are never in git). The command warns about uncommitted changes.
2. Give them a **staging** backend URL and a publishable key for it. Never a
   production admin login or secret key.
3. They edit only `storefront/apps/storefront/src/themes/<name>/`, bump the
   version, and send back `pnpm theme pack <name>`.
4. You run `pnpm theme install <file>`, review, commit, deploy.

## A new store for a new client

Each client gets its own backend, database, payment accounts and domain — never
a shared Medusa with Laly. The storefront code is shared; the client gets a
theme folder and builds with `STORE_THEME=<client>`.

```bash
pnpm new-client acme --name "Acme" --name-ar "أكمي" \
  --domain www.acme.com.kw --api-domain api.acme.com.kw \
  --description "a kitchenware store in Kuwait"
```

This creates the theme (with the store name set and no Laly wording),
`clients/acme/client.json`, and `clients/acme/SETUP.md` — the Coolify steps
with the client's values filled in. It touches no server and writes no
secrets. The theme still has Laly's logo and colours until you replace them.

The backend reads `STORE_NAME`, `STORE_NAME_AR` and `STORE_DESCRIPTION` (all
optional, Laly's by default) for WhatsApp messages, AI prompts, payment and
accounting descriptions and the seeded store record.

## Changing the contract

Adding a slot or changing a prop breaks every theme that does not provide it.
Bump `THEME_CONTRACT_VERSION` (in `src/lib/theme/contract.ts`) and
`CONTRACT_VERSION` (in `theme.config.js`), update every
theme under `src/themes/`, and note the change here.

### Contract history

- **1** — Logo, ProductCard, Footer; colour/radius/shadow/font tokens.
- **2** — adds the Header and Hero slots and the colour tokens `deep-0`,
  `deep-glow`, `on-deep`, `on-sand`, `body`. To upgrade a v1 theme, copy
  `components/header.tsx` and `components/hero/` from `laly`, add the five
  colours to `theme.json`, and set `"contract": 2`.
- **3** — adds `messages.ts` (required; may export `{}`) and `store` in
  `theme.json`. Core text now says `{store}` instead of "Laly".
