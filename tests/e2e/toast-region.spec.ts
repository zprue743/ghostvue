import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Corner and mount target of the toast region (toast spec, "Placement and
 * target"). The fixture is apps/playground/src/ToastRegion.vue.
 */

const placements = [
  'top-start',
  'top',
  'top-end',
  'bottom-start',
  'bottom',
  'bottom-end',
] as const

const region = (page: Page) => page.locator('[data-part="viewport"]')
const toasts = (page: Page) => region(page).locator('[data-ghost-toast]')

/**
 * Opens the fixture with time standing still. An installed clock alone keeps
 * running, and a slow browser would use up the margins below.
 */
async function openWithClock(page: Page, playgroundUrl: string) {
  await page.clock.install()
  await page.goto(`${playgroundUrl}/toast-region.html`)
  await page.clock.pauseAt(Date.now() + 60_000)
}

/** Clicks from script, so focus and the pointer stay where they are. */
async function press(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).dispatchEvent('click')
}

/** Changes a select from script, for the same reason. */
async function choose(page: Page, label: string, value: string) {
  await page
    .getByLabel(label, { exact: true })
    .evaluate((select: HTMLSelectElement, next) => {
      select.value = next
      select.dispatchEvent(new Event('change', { bubbles: true }))
    }, value)
}

async function box(locator: Locator) {
  const rect = await locator.boundingBox()
  if (!rect) throw new Error('Expected a rendered element')
  return rect
}

/** Counts every text the two announcers write from now on. */
async function recordAnnouncements(page: Page) {
  await page.evaluate(() => {
    const writes: string[] = []
    Object.assign(window, { announcerWrites: writes })
    new MutationObserver((records) => {
      for (const { addedNodes, target } of records) {
        const element =
          target instanceof Element ? target : target.parentElement
        if (!element?.closest('[data-part^="announcer"]')) continue
        for (const node of addedNodes) writes.push(node.textContent ?? '')
      }
    }).observe(document.documentElement, {
      childList: true,
      characterData: true,
      subtree: true,
    })
  })
  return () =>
    page.evaluate(
      () =>
        (window as unknown as { announcerWrites: string[] }).announcerWrites,
    )
}

test.describe('toast region @component:GhostToastViewport', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    test(`every corner keeps the order of the toasts in ${dir}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize({ width: 1000, height: 700 })
      await page.goto(`${playgroundUrl}/toast-region.html`)
      await page.evaluate((value) => {
        document.documentElement.dir = value
      }, dir)
      await press(page, 'Show three')
      await expect(toasts(page)).toHaveCount(3)
      const announced = await recordAnnouncements(page)
      const first = await toasts(page).first().elementHandle()

      for (const placement of placements) {
        await choose(page, 'Placement', placement)
        if (placement === 'bottom-end') {
          await expect(region(page)).not.toHaveAttribute('data-placement')
        } else {
          await expect(region(page)).toHaveAttribute(
            'data-placement',
            placement,
          )
        }

        const rect = await box(region(page))
        const width = await page.evaluate(
          () => document.documentElement.clientWidth,
        )
        const left = rect.x
        const right = width - rect.x - rect.width
        const [edge, side] = placement.split('-')
        if (edge === 'top') expect(rect.y).toBeLessThan(40)
        else expect(700 - rect.y - rect.height).toBeLessThan(40)
        if (side === undefined) {
          expect(Math.abs(left - right)).toBeLessThanOrEqual(1)
        } else {
          const near = (side === 'start') === (dir === 'ltr') ? left : right
          expect(near).toBeLessThan(40)
          expect(near).toBeGreaterThan(0)
        }

        // Top to bottom and Tab order are both the order of creation.
        await expect(toasts(page)).toContainText(['First', 'Second', 'Third'])
        const tops: number[] = []
        for (const toast of await toasts(page).all()) {
          tops.push((await box(toast)).y)
        }
        expect(tops).toEqual([...tops].sort((a, b) => a - b))
        await toasts(page).first().getByRole('button').focus()
        for (const index of [1, 2]) {
          await page.keyboard.press('Tab')
          await expect(
            toasts(page).nth(index).getByRole('button'),
          ).toBeFocused()
        }
      }

      expect(
        await toasts(page)
          .first()
          .evaluate((element, before) => element === before, first),
      ).toBe(true)
      expect(await announced()).toEqual([])
      await expectNoAxeViolations(page)
    })
  }

  for (const placement of ['top', 'bottom'] as const) {
    test(`a toast enters from the ${placement} edge`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.goto(
        `${playgroundUrl}/toast-region.html?placement=${placement}`,
      )
      await press(page, 'Show three')
      const travel = await toasts(page)
        .first()
        .evaluate((element) => {
          const [animation] = element.getAnimations()
          if (!animation) throw new Error('Expected an entry animation')
          animation.pause()
          animation.currentTime = 0
          const start = element.getBoundingClientRect().y
          animation.finish()
          return element.getBoundingClientRect().y - start
        })
      if (placement === 'top') expect(travel).toBeGreaterThan(0)
      else expect(travel).toBeLessThan(0)
    })
  }

  test('placement and portalTo change nothing in an inline region', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(`${playgroundUrl}/toast-region.html?inline`)
    await press(page, 'Show three')
    const before = await box(region(page))
    await choose(page, 'Placement', 'top')
    await choose(page, 'Target', '#panel')
    await expect(page.locator('#app [data-part="viewport"]')).toHaveCount(1)
    await expect(page.locator('#panel > *')).toHaveCount(0)
    await expect(
      page.locator('#app [data-part="announcer-polite"]'),
    ).toHaveCount(1)
    expect(await box(region(page))).toEqual(before)
  })

  for (const change of ['choose', 'remove'] as const) {
    test(`a new target keeps focus, time and messages (${change}) @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await openWithClock(page, playgroundUrl)
      if (change === 'remove') await choose(page, 'Target', '#panel')
      const source = page.getByRole('button', { name: 'Show timed' })
      await source.focus()
      await page.keyboard.press('Enter')
      await expect(toasts(page)).toHaveCount(2)
      const announced = await recordAnnouncements(page)
      const announcers = page.locator('body > [data-part^="announcer"]')
      await expect(announcers).toHaveCount(2)
      const nodes = await toasts(page).elementHandles()

      const close = toasts(page).first().getByRole('button')
      await page.clock.runFor(3000)
      await close.focus()
      if (change === 'choose') await choose(page, 'Target', '#panel')
      else await press(page, 'Close panel')

      const parent = change === 'choose' ? '#panel' : 'body'
      await expect(
        page.locator(`${parent} > [data-part="viewport"]`),
      ).toHaveCount(1)
      await expect(close).toBeFocused()
      for (const [index, node] of nodes.entries()) {
        expect(
          await toasts(page)
            .nth(index)
            .evaluate((element, before) => element === before, node),
        ).toBe(true)
      }
      await expect(announcers).toHaveCount(2)
      expect(await announced()).toEqual([])

      // The other toast leaves after its own 8 seconds. This one still waits.
      await page.clock.runFor(4900)
      await expect(toasts(page)).toHaveCount(2)
      await page.clock.runFor(200)
      await expect(toasts(page)).toHaveCount(1)
      await expect(toasts(page)).toContainText('Export ready')

      await page.keyboard.press('Enter')
      await expect(toasts(page)).toHaveCount(0)
      await expect(source).toBeFocused()
    })
  }

  test('a toast under the pointer does not stay paused after a move @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await openWithClock(page, playgroundUrl)
    await press(page, 'Show timed')
    // The last one keeps its place at the bottom when the other leaves. The
    // first one would move down, away from the pointer.
    await toasts(page).last().hover()
    await page.clock.runFor(20_000)
    await expect(toasts(page)).toHaveCount(1)

    // Same corner, other target: the pointer is still over the toast.
    await choose(page, 'Target', '#panel')
    await page.mouse.move(10, 10)
    await page.clock.runFor(8100)
    await expect(toasts(page)).toHaveCount(0)
  })

  test('toasts left in a removed target return with a new one', async ({
    page,
    playgroundUrl,
  }) => {
    await openWithClock(page, playgroundUrl)
    await choose(page, 'Target', '#panel')
    await press(page, 'Show timed')
    await toasts(page).first().getByRole('button').focus()
    await press(page, 'Remove panel')
    await expect(toasts(page)).toHaveCount(0)
    const elsewhere = page.getByRole('button', { name: 'Show timed' })
    await elsewhere.focus()

    // Out of the page the other toast still leaves on time.
    await page.clock.runFor(7900)
    await choose(page, 'Target', 'body')
    await expect(toasts(page).last()).toContainText('Draft saved')
    await expect(elsewhere).toBeFocused()
    await page.clock.runFor(200)
    await expect(toasts(page)).not.toContainText(['Draft saved'])

    // Focus went away with the target, so the first one counts down again.
    await page.clock.runFor(8000)
    await expect(toasts(page)).toHaveCount(0)
  })

  test('takes the colors of its target and warns when there is none', async ({
    page,
    playgroundUrl,
  }) => {
    const warnings: string[] = []
    page.on('console', (message) => warnings.push(message.text()))
    await page.goto(`${playgroundUrl}/toast-region.html`)
    await press(page, 'Show three')
    const background = () =>
      toasts(page)
        .first()
        .evaluate((element) => getComputedStyle(element).backgroundColor)
    const light = await background()
    await choose(page, 'Target', '#panel')
    expect(await background()).not.toBe(light)
    await expectNoAxeViolations(page)

    // The packages are built for production here, so only the fallback shows.
    await choose(page, 'Target', '#missing')
    await expect(page.locator('#app [data-part="viewport"]')).toHaveCount(1)
    await expect(toasts(page)).toHaveCount(3)
  })

  test('a modal leaves a live target usable and makes others inert', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(`${playgroundUrl}/toast-region.html`)
    await press(page, 'Show three')
    await press(page, 'Open dialog')
    await expect(page.getByRole('dialog')).toBeVisible()
    const isInert = () =>
      region(page).evaluate((element) => element.closest('[inert]') !== null)

    await choose(page, 'Target', '#live-panel')
    expect(await isInert()).toBe(false)
    await toasts(page).first().getByRole('button').click()
    await expect(toasts(page)).toHaveCount(2)
    await expect(page.getByRole('dialog')).toBeVisible()

    await choose(page, 'Target', '#panel')
    expect(await isInert()).toBe(true)
    await expect(
      page.locator('body > [data-part="announcer-polite"]'),
    ).not.toHaveAttribute('inert')
  })
})
