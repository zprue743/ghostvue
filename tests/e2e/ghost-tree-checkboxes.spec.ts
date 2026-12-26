import { expect, test, type Page } from '@playwright/test'

import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

let playground: Awaited<ReturnType<typeof startStaticServer>>

test.beforeAll(async () => {
  playground = await startStaticServer('apps/playground/dist')
})

test.afterAll(async () => {
  await playground.close()
})

async function openExample(page: Page) {
  await page.goto(`${playground.url}/examples.html?id=tree/checkboxes`)
  await expect(page.getByRole('tree', { name: 'Permissions' })).toBeVisible()
  const item = (value: string) =>
    page.locator(`[data-ghost-tree-value="${value}"]`)
  return {
    item,
    row: (value: string) =>
      item(value).locator('> [data-part="trigger"][data-checked]'),
    expectStates: async (states: Record<string, string>) => {
      for (const [value, state] of Object.entries(states)) {
        await expect(item(value)).toHaveAttribute('aria-checked', state)
      }
    },
  }
}

/** The painted box, which is a pseudo-element, without its text alternative. */
function boxStyle(row: ReturnType<Page['locator']>) {
  return row.evaluate((element) => {
    const { backgroundColor, borderTopColor, content } = getComputedStyle(
      element,
      '::before',
    )
    return {
      backgroundColor,
      borderTopColor,
      content: content.split(' / ')[0],
    }
  })
}

test.describe(
  'GhostTree checkbox rows',
  { tag: '@component:GhostTree' },
  () => {
    test(
      'the last child checks its parent, by keyboard and by pointer',
      { tag: '@cross-browser' },
      async ({ page }) => {
        const { item, row, expectStates } = await openExample(page)
        await expectStates({
          billing: 'mixed',
          'billing/view': 'true',
          'billing/pay': 'false',
          'billing/close': 'false',
        })
        await expect(page.locator('[aria-selected]')).toHaveCount(0)
        // The painted check mark is not read as part of the name.
        await expect(item('billing/view')).toHaveAccessibleName('View invoices')
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual(
          [],
        )

        // A row checks without opening; the chevron opens without checking.
        await row('members').click()
        await expectStates({ members: 'false' })
        await expect(item('members')).toHaveAttribute('aria-expanded', 'false')
        await row('members').locator('[data-part="trigger"]').click()
        await expect(item('members')).toHaveAttribute('aria-expanded', 'true')
        await expectStates({ members: 'false' })

        await row('members/invite').click()
        await expectStates({ members: 'mixed' })
        await expect(item('members/invite')).toBeFocused()
        await page.keyboard.press('ArrowDown')
        await expectStates({ members: 'mixed' })
        await page.keyboard.press('Space')
        await expectStates({ members: 'true', 'members/remove': 'true' })

        // The disabled permission keeps its state.
        await item('billing').focus()
        await page.keyboard.press('Enter')
        await expectStates({
          billing: 'mixed',
          'billing/pay': 'true',
          'billing/close': 'false',
        })
      },
    )

    test('the box looks like GhostCheckbox, also in forced colors', async ({
      page,
    }) => {
      const { row } = await openExample(page)
      const rows = ['reports', 'members', 'billing'].map(row)
      for (const forcedColors of ['none', 'active'] as const) {
        await page.emulateMedia({ forcedColors })
        const boxes = await Promise.all(rows.map(boxStyle))
        const checkboxes = await page.evaluate(() => {
          const host = document.createElement('div')
          host.className = 'ghost-theme'
          host.innerHTML = [undefined, 'checked', 'indeterminate']
            .map(
              (state) =>
                `<input type="checkbox" class="ghost-checkbox" ${state ? `data-state="${state}"` : ''} style="--ghost-action-duration: 0s">`,
            )
            .join('')
          document.body.append(host)
          const styles = [...host.children].map((element) => {
            const { backgroundColor, borderTopColor, content } =
              getComputedStyle(element, '::before')
            return { backgroundColor, borderTopColor, content }
          })
          host.remove()
          return styles
        })
        expect(boxes).toEqual(checkboxes)
      }

      // The box keeps its size when a mark appears, so labels stay aligned.
      const sizes = await Promise.all(
        rows.map((element) =>
          element.evaluate((node) => {
            const { inlineSize, blockSize } = getComputedStyle(node, '::before')
            return [inlineSize, blockSize]
          }),
        ),
      )
      expect(new Set(sizes.flat()).size).toBe(1)
    })

    test('rows are 44px targets on a touch screen', async ({ browser }) => {
      const context = await browser.newContext({
        hasTouch: true,
        isMobile: true,
        viewport: { width: 320, height: 640 },
      })
      const page = await context.newPage()
      const { row } = await openExample(page)
      const box = await row('billing/pay').boundingBox()
      expect(box?.height).toBeGreaterThanOrEqual(44)
      await row('billing/pay').tap()
      await expect(row('billing/pay')).toHaveAttribute('data-checked', 'true')
      await context.close()
    })
  },
)
