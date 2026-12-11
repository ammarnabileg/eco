#!/usr/bin/env node
// Theme tool. Run from apps/storefront:
//   node scripts/theme.mjs new <name> [--from laly]   copy a theme to start a new one
//   node scripts/theme.mjs check <name>               validate a theme against the contract
//   node scripts/theme.mjs pack <name> [--kit]        package a theme for a developer
//   node scripts/theme.mjs install <file.tar.gz> [--force]
//                                                    add a theme a developer sent back
// Themes are code: installing one does not make it safe. Read the diff before
// you commit it, exactly as you would review any pull request.
import { execFileSync } from "node:child_process"
import { createRequire } from "node:module"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const REPO = path.resolve(ROOT, "../..")
const THEMES = path.join(ROOT, "src", "themes")
const { CONTRACT_VERSION } = createRequire(import.meta.url)("../theme.config.js")
const NAME_RE = /^[a-z][a-z0-9-]{1,39}$/
const REQUIRED = ["theme.json", "index.ts", "fonts.ts", "messages.ts"]
// One per slot in src/lib/theme/contract.ts, as <slot>.tsx or <slot>/index.tsx.
const SLOTS = ["logo", "product-card", "header", "hero", "footer"]
const ALLOWED_EXT = new Set([
  ".ts", ".tsx", ".json", ".css", ".md", ".svg", ".png", ".jpg", ".jpeg", ".webp", ".avif", ".woff2",
])
// A theme only draws. These belong to the core; a theme that reaches for
// them is doing something it should not, so the check refuses it.
const FORBIDDEN = [
  [/\bfrom\s+["'](node:)?(fs|child_process|net|http|https|os|path|crypto|vm|worker_threads)["']/, "imports a Node module"],
  [/\brequire\s*\(/, "uses require()"],
  [/\bimport\s*\(/, "uses a dynamic import()"],
  [/\beval\s*\(|new\s+Function\s*\(/, "evaluates code"],
  [/process\.env/, "reads environment variables"],
  [/["']use server["']/, "declares a server action"],
  [/dangerouslySetInnerHTML/, "injects raw HTML"],
  [/\bfetch\s*\(/, "makes its own network requests (use the core's data functions)"],
  [/@lib\/data\/(customer|cart|orders|payment|aftersales|install)/, "touches customer, cart, order or payment data"],
  [/<script\b/i, "adds a script tag"],
]

const fail = (msg) => {
  console.error(`✗ ${msg}`)
  process.exit(1)
}
const arg = (flag) => process.argv.includes(flag)
const option = (flag, fallback) => {
  const i = process.argv.indexOf(flag)
  return i > -1 ? process.argv[i + 1] : fallback
}
const walk = (dir, base = dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name)
    if (e.isSymbolicLink()) fail(`${path.relative(base, full)} is a symlink`)
    return e.isDirectory() ? walk(full, base) : [path.relative(base, full)]
  })

function validate(dir, name) {
  const errors = []
  for (const f of REQUIRED) {
    if (!fs.existsSync(path.join(dir, f))) errors.push(`missing ${f}`)
  }
  for (const slot of SLOTS) {
    const found = [`components/${slot}.tsx`, `components/${slot}/index.tsx`].some((f) => fs.existsSync(path.join(dir, f)))
    if (!found) errors.push(`missing components/${slot}.tsx (or components/${slot}/index.tsx)`)
  }
  let manifest
  try {
    manifest = JSON.parse(fs.readFileSync(path.join(dir, "theme.json"), "utf8"))
  } catch {
    errors.push("theme.json is not valid JSON")
  }
  if (manifest) {
    if (manifest.name !== name) errors.push(`theme.json name is "${manifest.name}", expected "${name}"`)
    if (manifest.contract !== CONTRACT_VERSION) {
      errors.push(`targets contract ${manifest.contract}, this storefront provides ${CONTRACT_VERSION}`)
    }
    if (!/^\d+\.\d+\.\d+$/.test(manifest.version ?? "")) errors.push("version must look like 1.0.0")
    for (const locale of ["ar", "en"]) {
      const store = manifest.store?.[locale]
      if (typeof store !== "string" || !store.trim() || store.length > 60) {
        errors.push(`store.${locale} must be the store's name (1-60 characters)`)
      }
    }
    const colors = manifest.tokens?.colors ?? {}
    const laly = JSON.parse(fs.readFileSync(path.join(THEMES, "laly", "theme.json"), "utf8"))
    for (const key of Object.keys(laly.tokens.colors)) {
      if (!/^#[0-9a-fA-F]{6}$/.test(colors[key] ?? "")) errors.push(`tokens.colors.${key} must be a #RRGGBB colour`)
    }
    for (const key of ["card", "btn"]) {
      if (!/^\d+(\.\d+)?(px|rem)$/.test(manifest.tokens?.radius?.[key] ?? "")) {
        errors.push(`tokens.radius.${key} must be a length such as 12px`)
      }
    }
    for (const key of ["sans", "latin"]) {
      if (!Array.isArray(manifest.tokens?.fonts?.[key])) errors.push(`tokens.fonts.${key} must be a list of font names`)
    }
    if (typeof manifest.tokens?.shadow !== "string") errors.push("tokens.shadow must be a CSS box-shadow")
  }
  for (const file of walk(dir)) {
    const ext = path.extname(file).toLowerCase()
    if (!ALLOWED_EXT.has(ext)) {
      errors.push(`${file}: file type ${ext || "(none)"} is not allowed in a theme`)
      continue
    }
    if (fs.statSync(path.join(dir, file)).size > 2 * 1024 * 1024) errors.push(`${file} is larger than 2 MB`)
    if (ext === ".ts" || ext === ".tsx" || ext === ".css") {
      const src = fs.readFileSync(path.join(dir, file), "utf8")
      for (const [re, why] of FORBIDDEN) if (re.test(src)) errors.push(`${file} ${why}`)
      if (ext === ".css" && /@import\s+(url\()?["']?https?:/i.test(src)) errors.push(`${file} loads CSS from the internet`)
    }
  }
  return errors
}

// Type-checks the whole storefront with "@theme" pointing at this theme.
function typecheck(name) {
  const tmp = path.join(ROOT, `tsconfig.theme-${name}.json`)
  const base = JSON.parse(fs.readFileSync(path.join(ROOT, "tsconfig.json"), "utf8"))
  fs.writeFileSync(
    tmp,
    JSON.stringify({
      extends: "./tsconfig.json",
      compilerOptions: { incremental: false, paths: { ...base.compilerOptions.paths, "@theme/*": [`themes/${name}/*`] } },
    })
  )
  try {
    execFileSync("npx", ["tsc", "--noEmit", "-p", tmp], { cwd: ROOT, stdio: "inherit" })
    return true
  } catch {
    return false
  } finally {
    fs.rmSync(tmp, { force: true })
  }
}

function check(name, dir = path.join(THEMES, name)) {
  if (!NAME_RE.test(name)) fail(`"${name}" is not a valid theme name (lowercase letters, digits, dashes)`)
  if (!fs.existsSync(dir)) fail(`theme "${name}" not found in src/themes`)
  const errors = validate(dir, name)
  if (errors.length) fail(`theme "${name}" is not valid:\n  - ${errors.join("\n  - ")}`)
  console.log(`✓ ${name}: files and theme.json valid`)
}

function cmdNew(name) {
  const from = option("--from", "laly")
  if (!NAME_RE.test(name ?? "")) fail("usage: theme.mjs new <name> [--from laly]")
  const dest = path.join(THEMES, name)
  if (fs.existsSync(dest)) fail(`theme "${name}" already exists`)
  fs.cpSync(path.join(THEMES, from), dest, { recursive: true })
  const manifestPath = path.join(dest, "theme.json")
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"))
  Object.assign(manifest, { name, label: name, store: { ar: name, en: name }, version: "0.1.0" })
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n")
  // The copied store's own wording (titles, SEO descriptions) is not this
  // store's: start from the core text and add overrides deliberately.
  fs.writeFileSync(
    path.join(dest, "messages.ts"),
    'import type { ThemeMessages } from "@lib/theme/contract"\n\n' +
      "// Store-specific text that replaces core keys, e.g. { ar: { pages: { home_title: \"…\" } } }.\n" +
      "const messages: ThemeMessages = {}\n\nexport default messages\n"
  )
  console.log(`✓ created src/themes/${name} from ${from}`)
  console.log(`  run it: STORE_THEME=${name} pnpm dev`)
}

function cmdCheck(name) {
  check(name)
  if (!typecheck(name)) fail(`theme "${name}" does not type-check against the contract`)
  console.log(`✓ ${name}: type-checks against contract ${CONTRACT_VERSION}`)
}

function cmdPack(name) {
  check(name)
  const { version } = JSON.parse(fs.readFileSync(path.join(THEMES, name, "theme.json"), "utf8"))
  const out = path.join(ROOT, "dist", "themes")
  fs.mkdirSync(out, { recursive: true })
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), "theme-pack-"))
  try {
    if (!arg("--kit")) {
      fs.cpSync(path.join(THEMES, name), path.join(stage, "theme", name), { recursive: true })
    }
    fs.copyFileSync(path.join(REPO, "docs", "THEMES.md"), path.join(stage, "THEMES.md"))
    fs.copyFileSync(path.join(ROOT, "src", "lib", "theme", "contract.ts"), path.join(stage, "contract.ts"))
    if (arg("--kit")) {
      // The storefront source as committed, so the developer can run the
      // theme locally. Committed files only: .env and other secrets are never
      // in git, so they cannot end up here. The backend is not included.
      const archive = path.join(stage, "storefront.tar")
      execFileSync(
        "git",
        ["archive", "--format=tar", "-o", archive, "HEAD", "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", ".npmrc", "apps/storefront"],
        { cwd: REPO }
      )
      fs.mkdirSync(path.join(stage, "storefront"))
      execFileSync("tar", ["-xf", archive, "-C", path.join(stage, "storefront")])
      fs.rmSync(archive)
      // The theme as it is on disk now, where the storefront expects it.
      const kitTheme = path.join(stage, "storefront", "apps", "storefront", "src", "themes", name)
      fs.rmSync(kitTheme, { recursive: true, force: true })
      fs.cpSync(path.join(THEMES, name), kitTheme, { recursive: true })
      const dirty = execFileSync("git", ["status", "--porcelain", "--", "apps/storefront"], { cwd: REPO, encoding: "utf8" })
        .split("\n")
        .filter((l) => l && !l.includes(`src/themes/${name}/`))
      if (dirty.length) {
        console.warn("! the kit has the storefront as last committed; these local changes are not in it:")
        dirty.forEach((l) => console.warn(`  ${l}`))
      }
    }
    const file = path.join(out, `${name}-${version}${arg("--kit") ? "-kit" : ""}.tar.gz`)
    execFileSync("tar", ["-czf", file, "-C", stage, "."])
    console.log(`✓ ${path.relative(ROOT, file)}`)
  } finally {
    fs.rmSync(stage, { recursive: true, force: true })
  }
}

function cmdInstall(file) {
  if (!file || !fs.existsSync(file)) fail("usage: theme.mjs install <file.tar.gz> [--force]")
  // Refuse links, absolute paths and "..": an archive must not write outside
  // the folder it is unpacked into.
  const listing = execFileSync("tar", ["-tvzf", file], { encoding: "utf8" }).trim().split("\n")
  for (const line of listing) {
    if (!/^[-d]/.test(line)) fail(`archive contains a link or special file: ${line}`)
  }
  const entries = execFileSync("tar", ["-tzf", file], { encoding: "utf8" }).trim().split("\n")
  for (const e of entries) {
    if (path.isAbsolute(e) || e.split("/").includes("..")) fail(`archive entry escapes its folder: ${e}`)
  }
  const names = new Set(
    entries.map((e) => e.replace(/^\.\//, "").split("/")).filter((p) => p[0] === "theme" && p[1]).map((p) => p[1])
  )
  if (names.size !== 1) fail("archive must contain exactly one theme under theme/<name>/")
  const [name] = names
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), "theme-install-"))
  try {
    execFileSync("tar", ["-xzf", file, "-C", stage, "--no-same-owner", "--no-same-permissions"])
    const src = path.join(stage, "theme", name)
    check(name, src)
    const dest = path.join(THEMES, name)
    if (name === "laly" && !arg("--force")) fail('refusing to replace the live "laly" theme without --force')
    // The current version is kept aside until the new one type-checks, so a
    // broken upload never leaves the store without a working theme.
    const previous = path.join(stage, "previous")
    if (fs.existsSync(dest)) {
      if (!arg("--force")) fail(`theme "${name}" exists; pass --force to replace it`)
      fs.cpSync(dest, previous, { recursive: true })
      fs.rmSync(dest, { recursive: true })
    }
    fs.cpSync(src, dest, { recursive: true })
    if (!typecheck(name)) {
      fs.rmSync(dest, { recursive: true })
      if (fs.existsSync(previous)) fs.cpSync(previous, dest, { recursive: true })
      fail(`theme "${name}" does not type-check against the contract; nothing was changed`)
    }
  } finally {
    fs.rmSync(stage, { recursive: true, force: true })
  }
  console.log(`✓ installed src/themes/${name}. Review it with "git diff" / "git status" before committing.`)
}

const [cmd, value] = process.argv.slice(2)
const commands = { new: cmdNew, check: cmdCheck, pack: cmdPack, install: cmdInstall }
if (!commands[cmd]) fail("usage: theme.mjs <new|check|pack|install> ...")
commands[cmd](value)
