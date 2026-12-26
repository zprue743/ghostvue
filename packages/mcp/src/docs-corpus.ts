import { readFile } from 'node:fs/promises'

import * as z from 'zod'

import { type DocsPage } from './docs-index.js'
import { GhostvueToolError } from './errors.js'

/**
 * Bundled docs corpus (GHO-17 plan §3.4, decision M3): `{ pages: [...] }` in
 * sidebar order, written by the asset bundler from the shared
 * `generateLlmsDocuments`, with `docs/plans/*` already removed.
 */
export const docsPagesFile = 'docs/pages.json'

/**
 * Shape the tools rely on in the bundled corpus. Loose objects let the
 * bundler keep extra page fields (`sourcePath`, `h1`) no tool serves.
 */
const pagesFileSchema = z.looseObject({
  pages: z.array(
    z.looseObject({
      section: z.string().min(1),
      title: z.string().min(1),
      link: z.string().min(1),
      description: z.string(),
      body: z.string(),
    }),
  ),
})

/** Reads and checks the bundled docs pages, in sidebar order. */
export async function readDocsPages(
  assetsDirectory: URL,
): Promise<readonly DocsPage[]> {
  // A missing or unreadable file propagates as a plain error, which the tool
  // wrapper logs in full and reports as a sanitized INTERNAL error.
  const json: unknown = JSON.parse(
    await readFile(new URL(docsPagesFile, assetsDirectory), 'utf8'),
  )
  const parsed = pagesFileSchema.safeParse(json)
  if (!parsed.success) {
    // Bundled JSON that fails its shape is a release bug (§10). The message
    // reaches the client, so it names the bundled file, never a host path.
    throw new GhostvueToolError(
      'MANIFEST_INVALID',
      `Bundled ${docsPagesFile} does not match the docs corpus shape: ${z.prettifyError(parsed.error)}`,
    )
  }
  return parsed.data.pages
}
