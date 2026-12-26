import { type Stats } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'

/** A parsed JSON object whose fields are not checked yet. */
export type JsonObject = Readonly<Record<string, unknown>>

/** The file is there but does not hold a JSON object. */
export class InvalidJsonError extends Error {}

/**
 * `null` when nothing is at `path`. Any other failure, such as a denied read,
 * is an error: treating it as "not there" would report the wrong project.
 */
async function statOrNull(path: string): Promise<Stats | null> {
  try {
    return await stat(path)
  } catch (error) {
    if (
      error instanceof Error &&
      'code' in error &&
      (error.code === 'ENOENT' || error.code === 'ENOTDIR')
    ) {
      return null
    }
    throw error
  }
}

export async function isFile(path: string): Promise<boolean> {
  return (await statOrNull(path))?.isFile() ?? false
}

export async function isDirectory(path: string): Promise<boolean> {
  return (await statOrNull(path))?.isDirectory() ?? false
}

/** The first of `names` that is a file in `folder`. */
export async function firstFile(
  folder: string,
  names: readonly string[],
): Promise<string | null> {
  for (const name of names) {
    if (await isFile(join(folder, name))) return name
  }
  return null
}

export function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** @throws {InvalidJsonError} when the file does not hold a JSON object. */
export async function readJsonObject(path: string): Promise<JsonObject> {
  // Package managers accept a byte order mark; `JSON.parse` does not.
  const text = (await readFile(path, 'utf8')).replace(/^\uFEFF/, '')
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch (error) {
    throw new InvalidJsonError(`${path} is not valid JSON`, { cause: error })
  }
  if (!isJsonObject(value)) {
    throw new InvalidJsonError(`${path} does not hold a JSON object`)
  }
  return value
}

/** `folder` and every folder above it, nearest first. */
export function* foldersUpwards(folder: string): Generator<string> {
  let current = folder
  for (;;) {
    yield current
    const parent = dirname(current)
    if (parent === current) return
    current = parent
  }
}
