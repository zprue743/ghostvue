/**
 * VitePress renders a sidebar group with children as `role="button"` around a
 * chevron that is a second `role="button"`, and leaves out whether the group
 * is open. Axe reports the pair as nested interactive controls. Groups that
 * cannot close are focusable buttons that do nothing.
 *
 * The chevron stays a control only where the row is a link, because there it
 * is the one way to open the group.
 */
const edits: readonly (readonly [find: string, replace: string])[] = [
  [
    `computed(() => (isLink.value ? undefined : 'button'))`,
    `computed(() => (!isLink.value && collapsible.value ? 'button' : undefined))`,
  ],
  [
    `if ('key' in e && e.key !== 'Enter') {
    return
  }`,
    `if ('key' in e) {
    if (e.key !== 'Enter' && e.key !== ' ') return
    // Space would scroll the sidebar.
    if (!props.item.link) e.preventDefault()
  }`,
  ],
  [
    `:tabindex="item.items && 0"`,
    `:tabindex="itemRole && 0"
      :aria-expanded="itemRole && !collapsed"`,
  ],
  [
    `        role="button"
        aria-label="toggle section"`,
    `        :role="item.link ? 'button' : undefined"
        :aria-label="item.link ? 'toggle section' : undefined"
        :aria-expanded="item.link ? !collapsed : undefined"`,
  ],
  [`        tabindex="0"`, `        :tabindex="item.link ? 0 : undefined"`],
]

/** Applies the edits; throws when a VitePress upgrade changed the source. */
export function patchSidebarItem(source: string): string {
  return edits.reduce((code, [find, replace]) => {
    if (code.split(find).length !== 2) {
      throw new Error(
        `VPSidebarItem.vue changed: expected exactly one "${find}". Check whether sidebar-item-a11y.ts is still needed.`,
      )
    }
    return code.replace(find, () => replace)
  }, source)
}

export function sidebarItemA11yPlugin(): {
  name: string
  enforce: 'pre'
  transform: (code: string, id: string) => { code: string; map: null } | null
} {
  return {
    name: 'ghost-docs-sidebar-item-a11y',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('/VPSidebarItem.vue')) return null
      return { code: patchSidebarItem(code), map: null }
    },
  }
}
