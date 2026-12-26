import { vi } from 'vitest'

/**
 * Gives a jsdom test working object URLs and tracks the ones still held.
 * jsdom has none of its own, and the function that Node leaves in place throws
 * for a jsdom `File`. Undone by `vi.unstubAllGlobals()`.
 */
export function stubObjectUrls(): { held: Set<string>; revoked: string[] } {
  const held = new Set<string>()
  const revoked: string[] = []
  let count = 0
  vi.stubGlobal(
    'URL',
    class extends URL {
      static override createObjectURL(): string {
        const url = `blob:stub-${String(++count)}`
        held.add(url)
        return url
      }
      static override revokeObjectURL(url: string): void {
        held.delete(url)
        revoked.push(url)
      }
    },
  )
  return { held, revoked }
}
