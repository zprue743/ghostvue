/** Props for {@link GhostIcon}. */
export interface GhostIconProps {
  /** SVG path data, or one entry per path. Not used when the slot is filled. */
  path?: string | readonly string[]
  /**
   * Coordinate system that `path` was drawn in.
   * @default '0 0 24 24'
   */
  viewBox?: string
  /**
   * Fills `path` instead of stroking its outline.
   * @default false
   */
  filled?: boolean
}
