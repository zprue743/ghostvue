import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { axeScan, expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { waitForAnimationsToSettle } from '../support/animations'
import { addFocusSentinels, pressSequence } from '../support/keyboard'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostTreeSelect evidence (docs/components/tree-select-spec.md, "Test plan").
 * Focus between the field, the search and the tree, native form data and the
 * room for the popup depend on the browser. Vitest covers the data rules.
 */

const EXAMPLES = [
  'tree-select/category-field',
  'tree-select/path-display',
  'tree-select/leaf-only',
  'tree-select/load-children',
  'tree-select/server-search',
  'tree-select/headless',
] as const satisfies readonly GhostExampleId[]

const load = (page: Page, url: string, id: GhostExampleId) =>
  waitForExamplePreview(page, url, id)
const fieldIn = (preview: Locator | Page, name: string) =>
  preview.getByRole('combobox', { name, exact: true })
const popupOf = (page: Page) => page.locator('.ghost-tree-select-content')
const searchOf = (page: Page) =>
  popupOf(page).getByRole('textbox', { name: 'Search' })
const itemOf = (page: Page, value: string) =>
  popupOf(page).locator(`[data-ghost-tree-value="${value}"]`)
const rowOf = (page: Page, value: string) =>
  itemOf(page, value).locator('> [data-part="trigger"]')

/** Visible items from top to bottom. */
const shown = (page: Page) =>
  popupOf(page)
    .getByRole('treeitem')
    .evaluateAll((items) =>
      items.map((item) => item.getAttribute('data-ghost-tree-value')),
    )

test.describe('GhostTreeSelect @component:GhostTreeSelect', () => {
  test('finds, opens and chooses by keyboard, and submits it @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await load(
      page,
      playgroundUrl,
      'tree-select/category-field',
    )
    const field = fieldIn(preview, 'Category')
    const save = preview.getByRole('button', { name: 'Save' })
    // Required: the browser refuses and sends the user to the field.
    await save.click()
    await expect(field).toBeFocused()
    await expect(field).toHaveAttribute('aria-invalid', 'true')

    await page.keyboard.press('Enter')
    const popup = page.getByRole('dialog', { name: 'Category' })
    await expect(popup).toBeVisible()
    await expect(searchOf(page)).toBeFocused()
    // A match in a closed branch, with the way to it.
    await page.keyboard.type('light')
    expect(await shown(page)).toEqual(['home', 'lighting'])
    await expect(popup.getByRole('status')).toHaveText('1 match')
    // Neither key submits the form.
    await page.keyboard.press('Enter')
    await expect(itemOf(page, 'lighting')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(popup).toHaveCount(0)
    await expect(field).toBeFocused()
    await expect(field).toHaveText('Lighting')
    await expect(preview.getByRole('status')).toHaveText('')

    // A found branch starts closed and leads to everything below it.
    await page.keyboard.press('ArrowDown')
    await expect(searchOf(page)).toBeFocused()
    await expect(searchOf(page)).toHaveValue('')
    await page.keyboard.type('kitchen')
    await page.keyboard.press('ArrowDown')
    await expect(itemOf(page, 'kitchen')).toBeFocused()
    await pressSequence(page, ['ArrowRight', 'ArrowRight'])
    await expect(itemOf(page, 'cookware')).toBeFocused()
    // The search left the branches alone: only the way to the choice is open.
    await page.keyboard.press('Shift+Tab')
    await expect(searchOf(page)).toBeFocused()
    await searchOf(page).fill('')
    expect(await shown(page)).toEqual([
      'home',
      'kitchen',
      'lighting',
      'storage',
      'outdoor',
      'gift-cards',
      'archive',
    ])
    await page.keyboard.press('Escape')
    await expect(field).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(searchOf(page)).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(itemOf(page, 'lighting')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(field).toHaveText('Storage')
    await save.click()
    await expect(preview.getByRole('status')).toHaveText('Saved: storage')
  })

  test('only the element with focus shows a ring @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await load(page, playgroundUrl, 'tree-select/server-search')
    const field = fieldIn(preview, 'Office')
    /** What has a ring: the field, the search, or the value of a row. */
    const rings = () =>
      page.evaluate(() =>
        [
          ...document.querySelectorAll(
            '.ghost-tree-select-trigger, .ghost-tree-select-content :is(input, .ghost-tree-trigger)',
          ),
        ]
          .filter(
            (element) => getComputedStyle(element).outlineStyle !== 'none',
          )
          .map(
            (element) =>
              element
                .closest('[data-ghost-tree-value]')
                ?.getAttribute('data-ghost-tree-value') ??
              element.getAttribute('data-part'),
          ),
      )

    await field.click()
    await expect(searchOf(page)).toBeFocused()
    await expect.poll(rings).toEqual(['search'])
    await page.keyboard.press('Escape')
    await expect(field).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(searchOf(page)).toBeFocused()
    await expect.poll(rings).toEqual(['search'])
    await page.keyboard.press('ArrowDown')
    const [first] = await shown(page)
    if (!first) throw new Error('Expected an office in the list')
    await expect(itemOf(page, first)).toBeFocused()
    await expect.poll(rings).toEqual([first])
  })

  test('every documented key opens the field @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await load(page, playgroundUrl, 'tree-select/leaf-only')
    const field = fieldIn(preview, 'Team')
    await field.focus()
    for (const key of ['Enter', 'Space', 'ArrowDown', 'ArrowUp']) {
      await page.keyboard.press(key)
      // Without a search field, the first item takes focus.
      await expect(itemOf(page, 'product')).toBeFocused()
      await expect(field).toHaveAttribute('aria-expanded', 'true')
      await page.keyboard.press('Escape')
      await expect(field).toBeFocused()
      await expect(field).toHaveAttribute('aria-expanded', 'false')
    }
    // The label opens nothing, and a second press closes again.
    await field.click()
    await expect(popupOf(page)).toBeVisible()
    await field.click()
    await expect(popupOf(page)).toHaveCount(0)
  })

  test('the tree has the keys of GhostTree @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await load(
      page,
      playgroundUrl,
      'tree-select/category-field',
    )
    await fieldIn(preview, 'Category').click()
    await expect(searchOf(page)).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(itemOf(page, 'home')).toBeFocused()
    await page.keyboard.press('*')
    await expect(itemOf(page, 'home')).toHaveAttribute('aria-expanded', 'true')
    await expect(itemOf(page, 'outdoor')).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    await page.keyboard.press('End')
    // "Archive" is disabled.
    await expect(itemOf(page, 'gift-cards')).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(itemOf(page, 'garden')).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(itemOf(page, 'outdoor')).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(itemOf(page, 'garden')).toHaveCount(0)
    await page.keyboard.press('Home')
    await expect(itemOf(page, 'home')).toBeFocused()
    await page.keyboard.type('sto')
    await expect(itemOf(page, 'storage')).toBeFocused()
  })

  test('the arrows follow the text direction @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await load(
      page,
      playgroundUrl,
      'tree-select/category-field',
    )
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    const field = fieldIn(preview, 'Category')
    await field.focus()
    await page.keyboard.press('Enter')
    await expect(searchOf(page)).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(itemOf(page, 'home')).toBeFocused()
    await pressSequence(page, ['ArrowLeft', 'ArrowLeft'])
    await expect(itemOf(page, 'kitchen')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(itemOf(page, 'home')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(itemOf(page, 'kitchen')).toHaveCount(0)
    await page.keyboard.press('Enter')
    await expect(field).toHaveText('Home')
    await preview.getByRole('button', { name: 'Save' }).click()
    await expect(preview.getByRole('status')).toHaveText('Saved: home')
  })

  test('Escape closes the field and changes nothing, then closes the dialog @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await load(page, playgroundUrl, 'tree-select/path-display')
    await preview.getByRole('button', { name: 'Move file' }).click()
    const dialog = page.getByRole('dialog', { name: 'Move file' })
    const field = fieldIn(page, 'Folder')
    await expect(field).toHaveText('Legal / Drafts')

    await field.click()
    await expect(searchOf(page)).toBeFocused()
    await page.keyboard.type('pub')
    await page.keyboard.press('Escape')
    await expect(popupOf(page)).toHaveCount(0)
    await expect(field).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(searchOf(page)).toBeFocused()
    await expect(searchOf(page)).toHaveValue('')
    await page.keyboard.press('ArrowDown')
    await expect(itemOf(page, 'legal/drafts')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(itemOf(page, 'legal/contracts')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(field).toBeFocused()
    await expect(field).toHaveText('Legal / Drafts')
    await expect(dialog).toBeVisible()

    // The popup is above the dialog and can be pressed.
    await field.click()
    await rowOf(page, 'legal/contracts').click()
    await expect(field).toHaveText('Legal / Contracts')
    await expect(field).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
  })

  test('leaving by Tab, Shift+Tab or a press closes the field and keeps the new focus @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await load(page, playgroundUrl, 'tree-select/headless')
    const field = fieldIn(preview, 'Shelf')
    const { before, after } = await addFocusSentinels(page)
    const open = async () => {
      await field.focus()
      await page.keyboard.press('Enter')
      await expect(searchOf(page)).toBeFocused()
    }
    const expectLeft = async (target: Locator) => {
      await expect(target).toBeFocused()
      await expect(popupOf(page)).toHaveCount(0)
      // Nothing takes focus back later.
      await page.waitForTimeout(100)
      await expect(target).toBeFocused()
      await expect(field).toHaveText(/Poetry/)
    }

    await open()
    await page.keyboard.press('Tab')
    await expect(itemOf(page, 'poetry')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(searchOf(page)).toBeFocused()
    await pressSequence(page, ['Tab', 'Tab'])
    await expectLeft(after)

    await open()
    await page.keyboard.press('Shift+Tab')
    await expectLeft(before)

    await open()
    // Safari does not focus a pressed button.
    await before.evaluate((button) => {
      const input = document.createElement('input')
      input.setAttribute('aria-label', 'Next field')
      button.before(input)
    })
    const next = page.getByRole('textbox', { name: 'Next field' })
    await next.click()
    await expectLeft(next)
  })

  test('a press on the mark opens a branch, and one on the row chooses it @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await load(
      page,
      playgroundUrl,
      'tree-select/category-field',
    )
    const field = fieldIn(preview, 'Category')
    await field.click()
    await rowOf(page, 'home').locator('[data-part="toggle"]').click()
    await expect(rowOf(page, 'kitchen')).toBeVisible()
    await expect(field).toHaveText('Choose a category')
    // A forced click does not wait for a still target, and the rows below an
    // opening branch slide down: an early press lands on the row above.
    await waitForAnimationsToSettle(page, '.ghost-tree-select-content')
    // The disabled item is inert.
    await rowOf(page, 'archive').click({ force: true })
    await expect(popupOf(page)).toBeVisible()
    await rowOf(page, 'kitchen').click()
    await expect(popupOf(page)).toHaveCount(0)
    await expect(field).toHaveText('Kitchen')
  })

  test('a branch cannot be chosen with leafOnly @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await load(page, playgroundUrl, 'tree-select/leaf-only')
    const field = fieldIn(preview, 'Team')
    await field.focus()
    await page.keyboard.press('Enter')
    await expect(itemOf(page, 'product')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(rowOf(page, 'engineering')).toBeVisible()
    await page.keyboard.press('Space')
    await expect(rowOf(page, 'engineering')).toHaveCount(0)
    await rowOf(page, 'operations').click()
    await expect(rowOf(page, 'support')).toBeVisible()
    await expect(field).toHaveText('Choose a team')
    await rowOf(page, 'support').click()
    await expect(field).toHaveText('Support team')
    await expect(field).toBeFocused()
  })

  test('children load into the branch that asked, also during a search @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await load(page, playgroundUrl, 'tree-select/load-children')
    const field = fieldIn(preview, 'Save in')
    await field.focus()
    await pressSequence(page, ['Enter', 'ArrowDown'])
    await expect(itemOf(page, 'design')).toBeFocused()
    // The answer for the first branch comes last.
    await pressSequence(page, ['ArrowRight', 'ArrowDown', 'ArrowRight'])
    await expect(itemOf(page, 'design')).toHaveAttribute('aria-busy', 'true')
    await expect(itemOf(page, 'design')).toContainText('Loading')
    await expect(rowOf(page, 'engineering/runbooks')).toBeVisible()
    await expect(itemOf(page, 'design')).toHaveAttribute('aria-busy', 'true')
    await expect(rowOf(page, 'design/icons')).toBeVisible()
    await expect(itemOf(page, 'engineering')).toBeFocused()
    expect(await shown(page)).toEqual([
      'design',
      'design/icons',
      'design/templates',
      'engineering',
      'engineering/releases',
      'engineering/runbooks',
      'engineering/specifications',
      'inbox',
    ])

    await page.reload()
    await field.click()
    await expect(searchOf(page)).toBeFocused()
    await page.keyboard.type('des')
    expect(await shown(page)).toEqual(['design'])
    await pressSequence(page, ['Enter', 'ArrowRight'])
    await expect(rowOf(page, 'design/icons')).toBeVisible()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await expect(field).toHaveText('Icons')
  })

  test('server results replace the tree, and reopening finds the choice @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await load(page, playgroundUrl, 'tree-select/server-search')
    const field = fieldIn(preview, 'Office')
    await field.click()
    await expect(searchOf(page)).toBeFocused()
    await page.keyboard.type('on')
    await expect(popupOf(page).getByRole('status')).toHaveText('Loading')
    // The old tree stays closed until the answer is here.
    expect(await shown(page)).toEqual(['Europe', 'North America'])
    await expect(rowOf(page, 'Toronto')).toBeVisible()
    expect(await shown(page)).toEqual([
      'Europe',
      'Lisbon',
      'London',
      'Lyon',
      'North America',
      'Boston',
      'Toronto',
    ])
    await rowOf(page, 'Toronto').click()
    await expect(field).toHaveText('Toronto')
    // Closing cleared the text, so the full list comes back later.
    await page.waitForTimeout(700)
    await expect(popupOf(page)).toHaveCount(0)
    await expect(field).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(searchOf(page)).toBeFocused()
    expect(await shown(page)).toEqual([
      'Europe',
      'North America',
      'Boston',
      'Chicago',
      'Toronto',
    ])
    await page.keyboard.press('ArrowDown')
    await expect(itemOf(page, 'Toronto')).toBeFocused()
    await expect(itemOf(page, 'Toronto')).toHaveAttribute(
      'aria-selected',
      'true',
    )

    await page.keyboard.press('Shift+Tab')
    await page.keyboard.type('zzz')
    await expect(popupOf(page).getByRole('status')).toHaveText('No matches')
  })

  test('the popup stays in a small viewport and scrolls to the choice', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 320, height: 360 })
    const preview = await load(
      page,
      playgroundUrl,
      'tree-select/category-field',
    )
    const field = fieldIn(preview, 'Category')
    await field.focus()
    await pressSequence(page, ['Enter', 'ArrowDown', '*', 'End', 'ArrowUp'])
    await expect(itemOf(page, 'garden')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(field).toHaveText('Garden')
    await field.click()
    await expect(rowOf(page, 'garden')).toBeInViewport({ ratio: 0.9 })
    await expect(searchOf(page)).toBeInViewport({ ratio: 0.9 })
    const box = await popupOf(page).boundingBox()
    if (!box) throw new Error('The popup has no box')
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(320)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.y + box.height).toBeLessThanOrEqual(360)
    const overflow = await popupOf(page).evaluate(
      (element) => element.scrollWidth - element.clientWidth,
    )
    expect(overflow).toBe(0)
  })

  test('a branch grows when the user opens it, not when the list opens', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await load(
      page,
      playgroundUrl,
      'tree-select/category-field',
    )
    await page.evaluate(() => {
      document.addEventListener('transitionrun', ({ target, propertyName }) => {
        if (
          /height|block-size/.test(propertyName) &&
          target instanceof Element &&
          target.matches('.ghost-tree-group')
        ) {
          const { dataset } = document.body
          dataset['grown'] = String(Number(dataset['grown'] ?? 0) + 1)
        }
      })
    })
    const field = fieldIn(preview, 'Category')
    await field.focus()
    await pressSequence(page, ['Enter', 'ArrowDown', '*'])
    await expect(page.locator('body')).toHaveAttribute('data-grown', /\d/)

    await page.keyboard.press('Escape')
    await expect(popupOf(page)).toBeHidden()
    await page.evaluate(() => delete document.body.dataset['grown'])
    await field.click()
    await expect(
      popupOf(page).locator('.ghost-tree-group[data-state="open"]').first(),
    ).toBeVisible()
    await expect(searchOf(page)).toBeFocused()
    await expect(page.locator('body')).not.toHaveAttribute('data-grown')
  })

  test('every example passes axe in light and dark, closed and open', async ({
    page,
    playgroundUrl,
  }) => {
    for (const id of EXAMPLES)
      for (const mode of ['light', 'dark'] as const)
        await axeScan(page, playgroundUrl, id, { mode })

    // Scoped, because the page-level landmark rule reports any portaled popup.
    for (const [id, name, text] of [
      ['tree-select/category-field', 'Category', ''],
      ['tree-select/category-field', 'Category', 'cook'],
      ['tree-select/category-field', 'Category', 'zzz'],
      ['tree-select/server-search', 'Office', 'lon'],
      ['tree-select/headless', 'Shelf', ''],
    ] as const) {
      const preview = await load(page, playgroundUrl, id)
      await fieldIn(preview, name).click()
      await expect(searchOf(page)).toBeFocused()
      await page.keyboard.type(text)
      await expectNoAxeViolations(page, {
        include: ['.ghost-tree-select-trigger', '.ghost-tree-select-content'],
      })
    }
  })
})

test.describe('GhostTreeSelect headless room @component:GhostTreeSelect', () => {
  test.use({ hasTouch: true })

  test('stays inside a 375px window with 200% text @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 375, height: 600 })
    const preview = await load(page, playgroundUrl, 'tree-select/headless')
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    const popup = page.getByRole('dialog', { name: 'Shelf' })
    const inside = () =>
      popup.evaluate((element) => {
        const box = element.getBoundingClientRect()
        return box.top >= 0 && box.bottom <= window.innerHeight
      })

    // Touch and keyboard: open, then reach the last item and the search.
    await fieldIn(preview, 'Shelf').tap()
    await expect.poll(inside).toBe(true)
    await rowOf(page, 'science').locator('[data-part="toggle"]').tap()
    await rowOf(page, 'fiction').focus()
    await page.keyboard.press('End')
    const last = rowOf(page, 'physics')
    await expect(itemOf(page, 'physics')).toBeFocused()
    await expect(last).toBeInViewport()

    // Wheel: back up to the search field and down again.
    const search = popup.getByRole('textbox')
    await popup.hover()
    await page.mouse.wheel(0, -2000)
    await expect(search).toBeInViewport()
    await page.mouse.wheel(0, 2000)
    await expect(last).toBeInViewport()
    await expect.poll(inside).toBe(true)
  })
})
