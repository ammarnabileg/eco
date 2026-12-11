// Resolves the theme this build uses. Read by next.config.js (module alias)
// and tailwind.config.js (design tokens). The theme is chosen at build time
// with STORE_THEME; changing it means a new build and deploy.
const fs = require("fs")
const path = require("path")

const THEMES_DIR = path.join(__dirname, "src", "themes")
const CONTRACT_VERSION = 2

function activeTheme() {
  const name = process.env.STORE_THEME || "laly"
  if (!/^[a-z][a-z0-9-]{1,39}$/.test(name)) {
    throw new Error(`STORE_THEME "${name}" is not a valid theme name`)
  }
  const dir = path.join(THEMES_DIR, name)
  const manifestPath = path.join(dir, "theme.json")
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Theme "${name}" not found: expected ${manifestPath}`)
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"))
  if (manifest.name !== name) {
    throw new Error(`Theme folder "${name}" declares name "${manifest.name}"`)
  }
  if (manifest.contract !== CONTRACT_VERSION) {
    throw new Error(
      `Theme "${name}" targets contract ${manifest.contract}, this storefront provides ${CONTRACT_VERSION}`
    )
  }
  return { name, dir, manifest }
}

module.exports = { activeTheme, THEMES_DIR, CONTRACT_VERSION }
