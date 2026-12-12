import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

import { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

import { STORE_CONTENT_MODULE } from "../../modules/store-content"
import { isContentPageSlug } from "../../modules/store-content/pages"
import StoreContentModuleService from "../../modules/store-content/service"
import { PageDraftInput, savePageDraftWorkflow } from "../../workflows/store-content/pages"

/**
 * Loads prepared page texts (data/content-pages/<slug>.json) as DRAFTS. Nothing
 * is published: the owner fills every ⟦…⟧ blank in the admin, then publishes
 * (publishing refuses while a blank is left). A page that already has text is
 * skipped unless --force is passed.
 *
 *   npx medusa exec ./src/scripts/content/import-page-drafts.ts [dir] [--force]
 */
export default async function importPageDrafts({ container, args }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const force = args.includes("--force")
  const dir = args.find((a) => !a.startsWith("--")) ?? "data/content-pages"
  const service: StoreContentModuleService = container.resolve(STORE_CONTENT_MODULE)

  for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    const draft = JSON.parse(readFileSync(join(dir, file), "utf8")) as PageDraftInput
    if (!isContentPageSlug(draft.slug)) {
      logger.warn(`${file}: unknown page "${draft.slug}", skipped`)
      continue
    }
    const [existing] = await service.listContentPages({ slug: draft.slug }, { take: 1 })
    const hasText =
      !!existing && (!!existing.body_ar?.trim() || ((existing.faq as unknown as unknown[] | null) ?? []).length > 0)
    if (hasText && !force) {
      logger.info(`${draft.slug}: already has text, skipped (use --force to replace the draft)`)
      continue
    }
    await savePageDraftWorkflow(container).run({ input: draft })
    const blanks = JSON.stringify(draft).match(/⟦[^⟧]*⟧/g)?.length ?? 0
    logger.info(`${draft.slug}: draft saved, ${blanks} blank(s) to fill before publishing`)
  }
}
