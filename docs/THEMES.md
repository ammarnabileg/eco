# Themes

A theme is the look of a storefront: colours, radius, shadow, fonts, and a few
components (logo, product card, footer). Everything else — cart, checkout,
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
└── components/
    ├── logo.tsx            # LogoProps
    ├── product-card.tsx    # ProductCardProps
    └── footer.tsx          # no props
```

The props for each component are in `src/lib/theme/contract.ts`. The core
imports them as `@theme/components/<slot>`.

### theme.json

| Field | Meaning |
|---|---|
| `name` | Must equal the folder name. Lowercase letters, digits, dashes. |
| `version` | `1.0.0` style. Bump it on every release you hand over. |
| `contract` | Contract version the theme targets. Currently `1`. |
| `tokens.colors` | Every key of the `laly` theme, as `#RRGGBB`. Used as Tailwind classes `bg-laly-teal`, `text-laly-ink`, … The `laly-` prefix is the token namespace for every theme, so class names never change between themes. |
| `tokens.radius` | `card` and `btn` → `rounded-card`, `rounded-btn`. |
| `tokens.shadow` | `shadow-laly`. |
| `tokens.fonts` | `sans` (Arabic + UI) and `latin` (`font-latin`). Load the files in `fonts.ts`. |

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

## Changing the contract

Adding a slot or changing a prop breaks every theme that does not provide it.
Bump `THEME_CONTRACT_VERSION` (in `src/lib/theme/contract.ts`) and
`CONTRACT_VERSION` (in `theme.config.js`), update every
theme under `src/themes/`, and note the change here.

### Contract history

- **1** — Logo, ProductCard, Footer; colour/radius/shadow/font tokens.
