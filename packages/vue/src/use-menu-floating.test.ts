import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'

import GhostDropdownMenu from './GhostDropdownMenu.vue'
import GhostDropdownMenuContent from './GhostDropdownMenuContent.vue'
import GhostDropdownMenuItem from './GhostDropdownMenuItem.vue'
import GhostDropdownMenuTrigger from './GhostDropdownMenuTrigger.vue'
import GhostSubmenu from './GhostSubmenu.vue'
import GhostSubmenuContent from './GhostSubmenuContent.vue'
import GhostSubmenuTrigger from './GhostSubmenuTrigger.vue'

const HEIGHT = '--ghost-menu-available-height'
const attached: ReturnType<typeof mount>[] = []

afterEach(() => {
  vi.restoreAllMocks()
  while (attached.length > 0) attached.pop()?.unmount()
  document.body.innerHTML = ''
})

/*
 * Geometry needs a browser (tests/e2e/menu-overflow.spec.ts). This covers the
 * public hooks and which submenus leave their parent's clip.
 */
async function openMenu(contentStyle = {}, portal = false) {
  const wrapper = mount(
    () =>
      h(GhostDropdownMenu, { defaultOpen: true }, () => [
        h(GhostDropdownMenuTrigger, null, () => 'Menu'),
        h(
          GhostDropdownMenuContent,
          { portal: false, style: { color: 'red', ...contentStyle } },
          () => [
            h(GhostDropdownMenuItem, null, () => 'One'),
            h(GhostSubmenu, { defaultOpen: true }, () => [
              h(GhostSubmenuTrigger, null, () => 'More'),
              h(GhostSubmenuContent, { portal }, () =>
                h(GhostDropdownMenuItem, null, () => 'Two'),
              ),
            ]),
          ],
        ),
      ]),
    { attachTo: document.body },
  )
  attached.push(wrapper)
  await flushPromises()
  await flushPromises()
  const surface = (part: string) => {
    const element = document.querySelector<HTMLElement>(`[data-part="${part}"]`)
    if (!element) throw new Error(`Missing ${part}`)
    return element
  }
  return { content: surface('content'), child: surface('sub-content') }
}

describe('menu size hooks', () => {
  it('sets the available height beside consumer styles on every level', async () => {
    const { content, child } = await openMenu()
    for (const element of [content, child]) {
      expect(element.style.getPropertyValue(HEIGHT)).toMatch(/^\d+(\.\d+)?px$/)
      expect(element.dataset['overflow']).toBe('none')
    }
    expect(content.style.color).toBe('red')
  })

  it('reports items that need more room than the menu has', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(5000)
    const { content } = await openMenu()
    expect(content.dataset['overflow']).toBe('vertical')
  })

  it('takes only an inline child of a scrolling menu out of its clip', async () => {
    expect((await openMenu()).child.style.position).toBe('absolute')
    attached.pop()?.unmount()

    const scrolls = { overflowY: 'auto' }
    expect((await openMenu(scrolls)).child.style.position).toBe('fixed')
    attached.pop()?.unmount()

    expect((await openMenu(scrolls, true)).child.style.position).toBe(
      'absolute',
    )
  })
})
