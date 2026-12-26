import { createHash } from 'node:crypto'

import * as z from 'zod'

import { GhostvueToolError } from './errors.js'

/**
 * Cursors are opaque to clients but carry an offset plus a fingerprint of the
 * query and bundle that produced them. A cursor replayed with another query,
 * or against another bundle, would silently skip or repeat rows, so it is
 * rejected as `INVALID_INPUT` instead.
 */
const cursorSchema = z.strictObject({
  offset: z.int().min(1),
  key: z.string(),
})

/** Fingerprint of one query against one asset bundle. */
export function cursorKey(query: unknown, assetBundleId: string): string {
  return createHash('sha256')
    .update(JSON.stringify([assetBundleId, query]))
    .digest('base64url')
    .slice(0, 22)
}

export function encodeCursor(offset: number, key: string): string {
  return Buffer.from(JSON.stringify({ offset, key }), 'utf8').toString(
    'base64url',
  )
}

/**
 * Offset of a cursor made with `key`, below `total`.
 *
 * @param origin What the cursor has to come from, for the error message.
 */
export function decodeCursor(
  cursor: string,
  { key, total, origin }: { key: string; total: number; origin: string },
): number {
  let json: unknown
  try {
    json = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'))
  } catch {
    json = undefined
  }
  const parsed = cursorSchema.safeParse(json)
  if (
    !parsed.success ||
    parsed.data.key !== key ||
    parsed.data.offset >= total
  ) {
    throw new GhostvueToolError(
      'INVALID_INPUT',
      `Invalid arguments: cursor: not a nextCursor from ${origin} against this server. Omit cursor to start from the first page.`,
    )
  }
  return parsed.data.offset
}
