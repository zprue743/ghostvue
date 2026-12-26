import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostFloatingActionBar browser evidence (docs/components/
 * floating-action-bar-spec.md, "Test plan"), on the registered examples.
 */

const FILES = 'floating-action-bar/file-grid' satisfies GhostExampleId
const SHORTCUT = 'floating-action-bar/shortcut' satisfies GhostExampleId
const HEADLESS = 'floating-action-bar/headless' satisfies GhostExampleId

const file = (preview: Locator, name: string) =>
  preview.getByRole('checkbox', { name, exact: true })

const action = (preview: Locator, name: string) =>
  preview.getByRole('toolbar').getByRole('button', { name })

/** The example with nothing selected. It starts with two files. */
async function openFiles(page: Page, url: string): Promise<Locator> {
  const preview = await waitForExamplePreview(page, url, FILES)
  await expect(preview.getByRole('toolbar')).toBeVisible()
  await file(preview, 'Contract').uncheck()
  await file(preview, 'Floor plan').uncheck()
  await expect(preview.getByRole('toolbar')).toHaveCount(0)
  return preview
}

/** Whether any part of the focused element is under the bar or out of view. */
function focusedIsCovered(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const active = document.activeElement
    const bar = document.querySelector('.ghost-floating-action-bar')
    if (!active || active === document.body) throw new Error('No focus')
    if (!bar || bar.contains(active)) return false
    const target = active.getBoundingClientRect()
    const cover = bar.getBoundingClientRect()
    return target.bottom > cover.top + 1 && target.top < cover.bottom
  })
}

test.describe('GhostFloatingActionBar @component:GhostFloatingActionBar', () => {
  test('keyboard: selecting keeps focus in the list, and the bar is one Tab stop after it @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openFiles(page, playgroundUrl)
    const toolbar = preview.getByRole('toolbar')
    const live = preview.locator('.ghost-floating-action-bar-status')
    await expect(live).toBeEmpty()
    await expectNoAxeViolations(page)

    await file(preview, 'Roadmap').focus()
    await page.keyboard.press('Space')
    await expect(toolbar).toBeVisible()
    await expect(file(preview, 'Roadmap')).toBeFocused()
    await expect(live).toHaveText('File actions available')
    await page.keyboard.press('Tab')
    await expect(file(preview, 'Travel plan')).toBeFocused()
    await page.keyboard.press('Space')
    await expect(file(preview, 'Travel plan')).toBeFocused()
    await expect(toolbar).toHaveAccessibleName('File actions')
    await expect(toolbar).toHaveAccessibleDescription('2 selected')
    await expectNoAxeViolations(page)

    await page.keyboard.press('Tab')
    await expect(action(preview, 'Move')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(action(preview, 'Delete')).toBeFocused()
    await page.keyboard.press('End')
    await expect(action(preview, 'Clear selection')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(action(preview, 'Move')).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(action(preview, 'Clear selection')).toBeFocused()
    await page.keyboard.press('Home')
    await expect(action(preview, 'Move')).toBeFocused()
    // Escape is the app's: the bar cannot clear a selection.
    await page.keyboard.press('Escape')
    await expect(action(preview, 'Move')).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(file(preview, 'Travel plan')).toBeFocused()
  })

  test('keyboard: clearing the selection returns focus to where it came from @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openFiles(page, playgroundUrl)
    await file(preview, 'Travel plan').focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('Tab')
    await page.keyboard.press('End')
    await expect(action(preview, 'Clear selection')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(file(preview, 'Travel plan')).toBeFocused()
    await expect(file(preview, 'Travel plan')).not.toBeChecked()
    await expect(preview.getByRole('toolbar')).toHaveCount(0)
  })

  test('after a delete confirmed in a dialog, focus goes to the last file that is left @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openFiles(page, playgroundUrl)
    await file(preview, 'Travel plan').focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('alertdialog')
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()

    // Cancel goes back to the button that opened it.
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(action(preview, 'Delete')).toBeFocused()

    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    await expect(
      dialog.getByRole('button', { name: 'Delete files' }),
    ).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(dialog).toHaveCount(0)
    await expect(preview.getByText('1 file deleted')).toBeVisible()
    await expect(file(preview, 'Travel plan')).toHaveCount(0)
    await expect(file(preview, 'Roadmap')).toBeFocused()
  })

  test('after a menu action, focus goes to the last file that is left @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openFiles(page, playgroundUrl)
    await file(preview, 'Travel plan').focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menuitem', { name: 'Archive' })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(preview.getByText('1 file moved to Shared')).toBeVisible()
    await expect(file(preview, 'Roadmap')).toBeFocused()
  })

  test('keyboard: a shortcut reaches the bar, and returnFocus picks the next message @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, SHORTCUT)
    const message = (name: string) => preview.getByRole('checkbox', { name })

    await message('Notes from Tuesday').focus()
    // Nothing is selected yet, so there is no bar to go to.
    await page.keyboard.press('a')
    await expect(message('Notes from Tuesday')).toBeFocused()
    await page.keyboard.press('Space')
    await page.keyboard.press('a')
    await expect(action(preview, 'Archive')).toBeFocused()
    await expectNoAxeViolations(page)
    await page.keyboard.press('Space')
    await expect(message('Notes from Tuesday')).toHaveCount(0)
    await expect(message('Welcome to the team')).toBeFocused()

    // With returnFocus answering null, focus goes back where it came from.
    await page.keyboard.press('Space')
    await page.keyboard.press('a')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await expect(message('Welcome to the team')).toBeFocused()
    await expect(message('Welcome to the team')).not.toBeChecked()
  })

  test('entering the bar does not scroll the files @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openFiles(page, playgroundUrl)
    const scroller = preview.locator('.folder__scroll')
    const scrollTop = () => scroller.evaluate((element) => element.scrollTop)
    await file(preview, 'Travel plan').focus()
    await page.keyboard.press('Space')
    await expect(action(preview, 'Move')).toBeVisible()
    await scroller.evaluate((element) => {
      element.scrollTop = 0
    })
    for (const key of ['Tab', 'ArrowRight', 'ArrowRight']) {
      await page.keyboard.press(key)
      expect(await scrollTop()).toBe(0)
    }
    await expect(action(preview, 'Clear selection')).toBeFocused()
    // Leaving it reserves the space again.
    await page.keyboard.press('Shift+Tab')
    await expect(file(preview, 'Travel plan')).toBeFocused()
    expect(await scrollTop()).toBeGreaterThan(0)
    await expect.poll(() => focusedIsCovered(page)).toBe(false)
  })

  for (const { name, id, first } of [
    { name: 'themed', id: FILES, first: 'Budget' },
    { name: 'headless', id: HEADLESS, first: 'Basil' },
  ] as const) {
    test(`the ${name} bar never covers the focused element @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      const preview =
        id === FILES
          ? await openFiles(page, playgroundUrl)
          : await waitForExamplePreview(page, playgroundUrl, id)
      const scroller = preview.locator(
        id === FILES ? '.folder__scroll' : '.plants',
      )
      const boxes = preview.getByRole('checkbox')
      if (id === HEADLESS) await file(preview, 'Fern').uncheck()
      await expect(preview.getByRole('toolbar')).toHaveCount(0)

      // The lowest box that is in view: the bar comes in on top of it.
      const index = await scroller.evaluate((element) => {
        element.scrollTop = 0
        const end = element.getBoundingClientRect().bottom
        const all = [...element.querySelectorAll('input')]
        return (
          all.filter((box) => box.getBoundingClientRect().bottom <= end)
            .length - 1
        )
      })
      expect(index).toBeGreaterThan(0)
      await boxes.nth(index).focus()
      await page.keyboard.press('Space')
      await expect(preview.getByRole('toolbar')).toBeVisible()
      await expect.poll(() => focusedIsCovered(page)).toBe(false)

      // Then every stop, forward from the first one and back.
      await file(preview, first).focus()
      const count = await boxes.count()
      for (const key of ['Tab', 'Shift+Tab']) {
        for (let step = 1; step < count; step += 1) {
          await page.keyboard.press(key)
          // Polled: WebKit moves a sticky element one frame after a scroll.
          await expect.poll(() => focusedIsCovered(page)).toBe(false)
        }
      }
      await expect(file(preview, first)).toBeFocused()

      // Closing gives the scroll container its own style back.
      const padding = () =>
        scroller.evaluate(
          (element) => getComputedStyle(element).scrollPaddingBottom,
        )
      expect(await padding()).not.toBe('auto')
      await action(preview, 'Clear selection').click()
      await expect(preview.getByRole('toolbar')).toHaveCount(0)
      expect(await padding()).toBe('auto')
    })
  }

  test('stays in view while the files scroll, and rests below the last one', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await openFiles(page, playgroundUrl)
    await file(preview, 'Budget').check()
    const layout = () =>
      preview.locator('.folder__scroll').evaluate((scroller) => {
        const rect = (selector: string) => {
          const element = scroller.querySelector(selector)
          if (!element) throw new Error(`No ${selector}`)
          return element.getBoundingClientRect()
        }
        const port = scroller.getBoundingClientRect()
        const bar = rect('.ghost-floating-action-bar')
        return {
          isInView: bar.top > port.top && bar.bottom <= port.bottom,
          isBelowFiles: bar.top >= rect('.folder__files').bottom,
          offCenter: Math.abs(bar.left - port.left - (port.right - bar.right)),
        }
      })
    // Polled, because the bar moves into place.
    await expect
      .poll(layout)
      .toMatchObject({ isInView: true, isBelowFiles: false })
    // A classic scrollbar takes its width from one side.
    expect((await layout()).offCenter).toBeLessThanOrEqual(20)
    await preview.locator('.folder__scroll').evaluate((scroller) => {
      scroller.scrollTop = scroller.scrollHeight
    })
    await expect
      .poll(layout)
      .toMatchObject({ isInView: true, isBelowFiles: true })
    // The hidden status adds nothing below the page.
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollHeight -
          document.documentElement.clientHeight,
      ),
    ).toBeLessThanOrEqual(0)
  })

  test('wraps inside a 320 pixel page with a long summary, also right to left', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    const preview = await openFiles(page, playgroundUrl)
    await file(preview, 'Budget').check()
    const bar = preview.locator('.ghost-floating-action-bar')
    await bar.locator('[data-part="summary"]').evaluate((summary) => {
      summary.append(` in ${'a-folder-with-a-very-long-name-'.repeat(3)}`)
    })
    for (const dir of ['ltr', 'rtl']) {
      await page.evaluate((value) => {
        document.documentElement.dir = value
      }, dir)
      const fits = await bar.evaluate((element) => {
        const own = element.getBoundingClientRect()
        const outer = element
          .closest('.folder__scroll')
          ?.getBoundingClientRect()
        return (
          !!outer &&
          own.left >= outer.left &&
          own.right <= outer.right &&
          [...element.querySelectorAll('*')].every((child) => {
            const rect = child.getBoundingClientRect()
            // Some parts have no box of their own.
            if (rect.width === 0) return true
            return rect.left >= own.left && rect.right <= own.right
          }) &&
          document.documentElement.scrollWidth <= window.innerWidth
        )
      })
      expect(fits, dir).toBe(true)
    }
    await action(preview, 'Move').focus()
    await page.keyboard.press('ArrowLeft')
    await expect(action(preview, 'Delete')).toBeFocused()
  })
})
