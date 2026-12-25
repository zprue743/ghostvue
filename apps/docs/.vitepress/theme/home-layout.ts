import { useRoute } from 'vitepress'
import { type Component, defineComponent, h } from 'vue'

/**
 * Stand-in for the home page's `layout: GhostLanding`.
 *
 * VitePress looks a layout up by its registered name, and whatever the theme
 * registers is downloaded by every page. The landing page is large and only
 * the home page uses it, so `docs/index.md` imports it and lists it in its own
 * `components`, and this renders it from there. The page and its layout arrive
 * together: the browser preloads both, and a client-side visit has no blank
 * frame and can scroll to a heading at once, which an async component cannot.
 */
export const HomeLayout = defineComponent({
  name: 'HomeLayout',
  setup() {
    const route = useRoute()
    return () => {
      const layout = pageComponent(route.component, 'GhostLanding')
      return layout ? h(layout) : null
    }
  },
})

/** A component that a markdown page lists in its own `components` option. */
function pageComponent(
  page: Component | null,
  name: string,
): Component | undefined {
  return page && 'components' in page ? page.components[name] : undefined
}
