/**
 * Lowercased name without separators or the `Ghost` prefix. `GhostFileUpload`,
 * `file-upload`, and `file upload` share one key, so a lookup does not depend
 * on how the client writes a component's name.
 */
export function nameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]/gu, '')
    .replace(/^ghost/u, '')
}
