import type { CSSProperties } from 'vue'

// Contains the visually hidden texts, which are absolutely positioned, and
// scrolls on its own so a long line never widens the page without a theme.
export const VIEWPORT_STYLE: CSSProperties = {
  overflowX: 'auto',
  position: 'relative',
}

/*
 * Only line text is selectable, so a selection across rows copies the code
 * without line numbers, signs, headers or skipped-line markers. Safari needs
 * the prefixed property. Its hyphenated name is on purpose: Vue would write
 * `WebkitUserSelect` into server markup without the leading hyphen.
 */
export const TABLE_STYLE: CSSProperties = {
  '-webkit-user-select': 'none',
  userSelect: 'none',
}
