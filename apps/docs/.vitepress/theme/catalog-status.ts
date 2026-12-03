/**
 * Visible label for a manifest `status` on catalog cards (`/components/` and
 * the landing catalogue). Cards show the level as a word, not only a colour,
 * so it survives forced colours; the raw manifest value stays in
 * `data-status` for styling and tests.
 */
export function catalogStatusLabel(status: string): string {
  return status.charAt(0).toUpperCase() + status.slice(1)
}
