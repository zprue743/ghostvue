import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

/**
 * Give a generated file new content, leaving it alone when it already has it.
 *
 * Package builds and tests generate the same files in parallel, while others
 * read them. Writing in place empties the file first, so a reader could get
 * half of it. Renaming a finished copy over it means a reader gets either the
 * old content or the new.
 *
 * @param {string} path
 * @param {string} content
 * @returns {Promise<boolean>} Whether the content changed.
 */
export async function replaceFile(path, content) {
  const current = await readFile(path, 'utf8').catch(() => null)
  if (current === content) return false
  await mkdir(dirname(path), { recursive: true })
  const temporary = `${path}.${randomUUID()}.tmp`
  try {
    await writeFile(temporary, content)
    await rename(temporary, path)
  } finally {
    await rm(temporary, { force: true })
  }
  return true
}
