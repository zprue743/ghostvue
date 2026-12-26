import { defineComponent, h, type Component } from 'vue'
import { describe, expect, it } from 'vitest'

import GhostBreadcrumb from '../../packages/vue/src/GhostBreadcrumb.vue'
import GhostBreadcrumbItem from '../../packages/vue/src/GhostBreadcrumbItem.vue'
import GhostBreadcrumbLink from '../../packages/vue/src/GhostBreadcrumbLink.vue'
import GhostBreadcrumbList from '../../packages/vue/src/GhostBreadcrumbList.vue'
import GhostBreadcrumbPage from '../../packages/vue/src/GhostBreadcrumbPage.vue'
import * as themed from '../../packages/themes/src/index'
import { expectSsrHydration } from '../support/ssr-hydration'

function breadcrumbFixture() {
  return defineComponent({
    setup() {
      return () =>
        h(GhostBreadcrumb, { ariaLabel: 'SSR trail' }, () =>
          h(GhostBreadcrumbList, null, () => [
            h(GhostBreadcrumbItem, null, () =>
              h(GhostBreadcrumbLink, { href: '/' }, () => 'Home'),
            ),
            h(GhostBreadcrumbItem, null, () =>
              h(GhostBreadcrumbPage, null, () => 'Current'),
            ),
          ]),
        )
    },
  })
}

describe('GhostBreadcrumb SSR', () => {
  it('renders and hydrates landmark trail markup', async () => {
    await expectSsrHydration(breadcrumbFixture(), {
      assertServerHtml(html) {
        expect(html).toContain('aria-label="SSR trail"')
        expect(html).toContain('data-part="list"')
        expect(html).toContain('aria-current="page"')
        expect(html).toContain('Current')
      },
    })
  })

  it.each([
    [
      'headless',
      {
        GhostBreadcrumb,
        GhostBreadcrumbItem,
        GhostBreadcrumbLink,
        GhostBreadcrumbList,
        GhostBreadcrumbPage,
      },
    ],
    ['themed', themed],
  ])(
    'keeps the class of each %s part next to a class from the app',
    async (_name, parts) => {
      const app = { class: 'app' }
      function expectClasses(root: ParentNode): void {
        for (const part of ['list', 'item', 'link', 'page']) {
          const element = root.querySelector(`[data-part="${part}"]`)
          expect([...(element?.classList ?? [])]).toEqual(
            expect.arrayContaining([`ghost-breadcrumb-${part}`, 'app']),
          )
        }
      }

      await expectSsrHydration(
        () =>
          h(parts.GhostBreadcrumb, app, () =>
            h(parts.GhostBreadcrumbList, app, () =>
              h(parts.GhostBreadcrumbItem, app, () => [
                h(parts.GhostBreadcrumbLink as Component, app, () => 'Home'),
                h(parts.GhostBreadcrumbPage, app, () => 'Current'),
              ]),
            ),
          ),
        {
          assertServerHtml(html) {
            expectClasses(new DOMParser().parseFromString(html, 'text/html'))
          },
          assertHydrated: expectClasses,
        },
      )
    },
  )
})
