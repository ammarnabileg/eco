#!/usr/bin/env node
// Prepares everything for a new client's store, without touching any server:
//   - a storefront theme in apps/storefront/src/themes/<slug> with the store's name
//   - clients/<slug>/client.json   (the non-secret settings, for the record)
//   - clients/<slug>/SETUP.md      (the Coolify steps with this client's values filled in)
//
//   pnpm new-client <slug> --name "Acme" --name-ar "أكمي" \
//     --domain www.acme.com.kw --api-domain api.acme.com.kw \
//     --description "a kitchenware store in Kuwait"
//
// No passwords or keys are generated or written: Coolify generates the
// database and session secrets itself, and payment keys are entered in the
// client's own admin (Integrations page).
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const STOREFRONT = path.join(REPO, "apps", "storefront")
const SLUG_RE = /^[a-z][a-z0-9-]{1,39}$/
const DOMAIN_RE = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/

const fail = (msg) => {
  console.error(`✗ ${msg}`)
  process.exit(1)
}
const option = (flag) => {
  const i = process.argv.indexOf(flag)
  return i > -1 ? process.argv[i + 1]?.trim() : undefined
}

const slug = process.argv[2]
const nameEn = option("--name")
const nameAr = option("--name-ar") || nameEn
const domain = option("--domain")?.toLowerCase()
const apiDomain = option("--api-domain")?.toLowerCase()
const description = option("--description")

if (!SLUG_RE.test(slug ?? "")) {
  fail('usage: pnpm new-client <slug> --name "Acme" [--name-ar "أكمي"] --domain www.acme.kw --api-domain api.acme.kw --description "a … store in Kuwait"')
}
if (slug === "laly") fail('"laly" is the existing store')
if (!nameEn || nameEn.length > 60) fail("--name is required (the store's name, up to 60 characters)")
if (nameAr.length > 60) fail("--name-ar is up to 60 characters")
for (const [flag, value] of [["--domain", domain], ["--api-domain", apiDomain]]) {
  if (!DOMAIN_RE.test(value ?? "")) fail(`${flag} must be a bare domain such as www.acme.com.kw (no https://, no path)`)
}
if (domain === apiDomain) fail("--domain and --api-domain must differ")
if (!description || description.length > 120) {
  fail('--description is required: one line on what the store sells and where, e.g. "a kitchenware store in Kuwait"')
}
const clientDir = path.join(REPO, "clients", slug)
if (fs.existsSync(clientDir)) fail(`clients/${slug} already exists`)

// 1. The theme, starting from Laly's look with no Laly wording.
const themeDir = path.join(STOREFRONT, "src", "themes", slug)
if (!fs.existsSync(themeDir)) {
  execFileSync("node", ["scripts/theme.mjs", "new", slug], { cwd: STOREFRONT, stdio: "inherit" })
}
const manifestPath = path.join(themeDir, "theme.json")
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"))
manifest.label = nameEn
manifest.store = { ar: nameAr, en: nameEn }
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n")

// 2. The record and the setup steps.
const storeUrl = `https://${domain}`
const apiUrl = `https://${apiDomain}`
const client = {
  slug,
  store: { en: nameEn, ar: nameAr },
  description,
  storefront_url: storeUrl,
  backend_url: apiUrl,
  theme: slug,
  created_at: new Date().toISOString().slice(0, 10),
}
fs.mkdirSync(clientDir, { recursive: true })
fs.writeFileSync(path.join(clientDir, "client.json"), JSON.stringify(client, null, 2) + "\n")

const setup = `# ${nameEn} — خطوات النشر

اتولّد بـ \`pnpm new-client\` في ${client.created_at}. الخطوات بالتفصيل وأسبابها في \`docs/DEPLOY-COOLIFY.md\`، والملف ده فيه بس قيم العميل ده.

> ⚠️ ده **مشروع Coolify منفصل** لـ ${nameEn}: داتابيز منفصلة، وأدمن منفصل، ومفاتيح دفع منفصلة. ممنوع تحطه في مشروع Laly أو تستخدم داتابيز Laly.

## 0) قبل ما تبدأ

- [ ] A record لـ \`${domain}\` و\`${apiDomain}\` على IP السيرفر.
- [ ] السيرفر فيه رام كفاية لمتجر زيادة: كل متجر بيشغّل Postgres وRedis وMeilisearch وMedusa وNext.js بتوعه. راقب استهلاك الرام بعد أول متجر قبل ما تضيف التاني.
- [ ] الثيم \`apps/storefront/src/themes/${slug}\` متعمل له commit و push على \`main\` (الستورفرونت بيتبني من الريبو).

## 1) الباك إند — مورد Docker Compose جديد

- Branch: \`main\` · Base Directory: \`/\` · Compose: \`/docker-compose.coolify.yml\`
- Environment Variables:

\`\`\`
MEDUSA_BACKEND_URL=${apiUrl}
STOREFRONT_URL=${storeUrl}
STORE_NAME=${nameEn}
STORE_NAME_AR=${nameAr}
STORE_DESCRIPTION=${description}
\`\`\`

- دومين خدمة **backend**: \`${apiUrl}:9000\`
- بعد النشر: \`${apiUrl}/health\` لازم يرجّع \`OK\`.
- من Terminal خدمة backend:

\`\`\`sh
npx medusa user -e <ايميل-الأدمن> -p '<كلمة-سر-قوية>'
\`\`\`

- **متشغّلش** سكريبتات الكتالوج بتاعة Laly (\`setup-catalog\`، \`import-botble\`، \`apply-enrichment\`): دي أقسام ومنتجات Laly. أقسام ومنتجات ${nameEn} بتتعمل من الأدمن أو باستيراد خاص بيه.
- الـ Publishable key: \`${apiUrl}/app\` ← Settings ← Publishable API Keys ← "Storefront".

## 2) الستورفرونت — مورد Application جديد

- Build Pack: \`Dockerfile\` · Base Directory: \`/\` · Dockerfile: \`/apps/storefront/Dockerfile\` · Port: \`8000\`
- Domain: \`${storeUrl}\`
- Environment Variables (كلهم **Build Variable**):

\`\`\`
NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=pk_...
NEXT_PUBLIC_MEDUSA_BACKEND_URL=${apiUrl}
NEXT_PUBLIC_BASE_URL=${storeUrl}
NEXT_PUBLIC_DEFAULT_REGION=kw
STORE_THEME=${slug}
\`\`\`

## 3) بعد ما الاتنين يشتغلوا

- [ ] **Backup لقاعدة البيانات** قبل أول طلب حقيقي (شوف "النسخ الاحتياطي" في \`docs/DEPLOY-COOLIFY.md\`).
- [ ] مفاتيح الدفع **بتاعة العميل** (مش مفاتيح Laly) من \`${apiUrl}/app/integrations\`.
- [ ] روابط الـ Webhooks عند البوابات:
  - KlickPay: \`${apiUrl}/hooks/payment/klickpay_knet\`
  - Taly: \`${apiUrl}/hooks/payment/taly_taly\`
  - Deema: \`${apiUrl}/hooks/payment/deema_deema\`
- [ ] رقم واتساب العميل ومفتاحه في التكاملات (لو هيستخدم واتساب).
- [ ] صفحات السياسات (الإرجاع، الضمان، الخصوصية، الشروط) **بشروط العميل الحقيقية** من الأدمن. متنسخش نصوص Laly.
- [ ] نصوص SEO خاصة بالعميل في \`apps/storefront/src/themes/${slug}/messages.ts\` (اختياري).
- [ ] **قبل النشر:** لوجو وألوان العميل في \`apps/storefront/src/themes/${slug}/\` (شوف \`docs/THEMES.md\`).

## ⚠️ لازم تعرف

كل المتاجر بتتبني من نفس فرع \`main\`. أي push بيعمل نشر لكل المتاجر اللي Coolify بيراقبها مع بعض: غلطة واحدة توقّعهم كلهم. لما يبقى عندك أكتر من عميل، خلّي متاجر العملاء تتابع فرع \`release\` وانقل له \`main\` بعد ما Laly يشتغل عليه.
`
fs.writeFileSync(path.join(clientDir, "SETUP.md"), setup)

console.log(`✓ theme      apps/storefront/src/themes/${slug}`)
console.log(`✓ settings   clients/${slug}/client.json`)
console.log(`✓ steps      clients/${slug}/SETUP.md`)
console.log(`! the theme is a copy of Laly's: its logo still draws the "laly" wordmark and uses Laly's colours.`)
console.log(`  Replace components/logo.tsx and the colours in theme.json before deploying, then commit, push and follow SETUP.md.`)
