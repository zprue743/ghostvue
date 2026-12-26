import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { docsTest as test, expect } from '../support/docs'
import { waitForExamplePreview } from '../support/examples'
import { exampleSourceBlock, openExampleSource } from './docs-example-source'

/*
 * ScrollSpy guide (#442). The themed article rail leads the page; the headless
 * list and composable demos sit under "Advanced: custom layout". These checks
 * drive the lead the way a reader does: activate a section link by keyboard,
 * confirm the destination and the active link, then scroll the article panel
 * to another section, at a phone and a desktop width in light and dark.
 */

const leadId = 'scroll-spy/themed'
const modes = ['light', 'dark'] as const
const widths = [375, 1280] as const
const sectionTitles = [
  'Plan the rollout',
  'Ship behind a flag',
  'Ramp up traffic',
  'Watch the metrics',
  'Clean up the flag',
] as const

async function openGuide(
  page: Page,
  docsUrl: string,
  mode: (typeof modes)[number],
): Promise<Locator> {
  await page.addInitScript((appearance) => {
    localStorage.setItem('vitepress-theme-appearance', appearance)
  }, mode)
  await page.goto(`${docsUrl}/components/scroll-spy.html`)
  await expect(page.locator('html')).toHaveAttribute('data-ghost-mode', mode)
  return page.locator(`[data-example-id="${leadId}"]`)
}

/** Only `title` carries `aria-current="location"` among the rail links. */
async function expectActive(rail: Locator, title: string): Promise<void> {
  await expect(rail.locator('a[aria-current="location"]')).toHaveText([title])
  await expect(rail.getByRole('link', { name: title })).toHaveAttribute(
    'data-state',
    'active',
  )
}

/**
 * Keyboard-activates a link, then scrolls the panel to a later section, and
 * checks the destination, focus, hash, and active link at each step.
 */
async function exerciseLead(page: Page, scope: Locator): Promise<void> {
  const rail = scope.getByRole('navigation', { name: 'Article sections' })
  const panel = scope.getByRole('region', { name: 'Roll out a feature flag' })
  await expect(rail.getByRole('link')).toHaveText([...sectionTitles])
  await expectActive(rail, 'Plan the rollout')

  const first = rail.getByRole('link', { name: 'Plan the rollout' })
  await first.focus()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  const ramp = rail.getByRole('link', { name: 'Ramp up traffic' })
  await expect(ramp).toBeFocused()
  await page.keyboard.press('Enter')

  const section = page.locator('#rollout-ramp')
  await expect(section).toBeFocused()
  await expect(page).toHaveURL(/#rollout-ramp$/)
  await expectActive(rail, 'Ramp up traffic')
  // The destination lands at the top of the panel, not just somewhere in it.
  const offset = await section.evaluate((element) => {
    const scroller = element.closest('[role="region"]')
    if (!scroller) throw new Error('Missing article panel')
    return (
      element.getBoundingClientRect().top - scroller.getBoundingClientRect().top
    )
  })
  expect(offset).toBeGreaterThanOrEqual(0)
  expect(offset).toBeLessThan(24)

  // Scrolling the panel (not the page) moves the active link with it.
  await panel.evaluate((element) => {
    const target = element.querySelector('#rollout-metrics')
    if (!(target instanceof HTMLElement)) throw new Error('Missing section')
    element.scrollTop +=
      target.getBoundingClientRect().top - element.getBoundingClientRect().top
  })
  await expectActive(rail, 'Watch the metrics')

  await panel.evaluate((element) => {
    element.scrollTop = element.scrollHeight
  })
  await expectActive(rail, 'Clean up the flag')
}

test.describe('ScrollSpy guide', () => {
  test('leads with the themed rail and groups headless demos under Advanced', async ({
    page,
    docsUrl,
  }) => {
    await page.goto(`${docsUrl}/components/scroll-spy.html`)
    const frames = page.locator('[data-example-id^="scroll-spy/"]')
    await expect(frames).toHaveCount(5)
    expect(
      await frames.evaluateAll((nodes) =>
        nodes.map((node) => [
          node.getAttribute('data-example-id'),
          node.getAttribute('data-example-layer'),
        ]),
      ),
    ).toEqual([
      ['scroll-spy/themed', 'themed'],
      ['scroll-spy/hero', 'themed'],
      ['scroll-spy/sticky-header', 'themed'],
      ['scroll-spy/basic', 'headless'],
      ['scroll-spy/composable', 'headless'],
    ])

    // The old deep links still resolve to the matching sections.
    for (const anchor of ['themed-rail', 'custom-layout', 'basic-navigation']) {
      await expect(page.locator(`h2#${anchor}, h3#${anchor}`)).toHaveCount(1)
    }
    const advanced = page.locator('h2#custom-layout')
    await expect(advanced).toContainText('Advanced: custom layout')
    // Both headless demos follow the Advanced heading.
    expect(
      await advanced.evaluate((heading) =>
        [...document.querySelectorAll('[data-example-layer="headless"]')].every(
          (node) =>
            heading.compareDocumentPosition(node) &
            Node.DOCUMENT_POSITION_FOLLOWING,
        ),
      ),
    ).toBe(true)

    // The source a reader opens and copies is the themed SFC they just used.
    await openExampleSource(page, leadId)
    const source = exampleSourceBlock(page, leadId)
    await expect(source).toContainText("from '@ghostvue/themes'")
    await expect(source).toContainText(':container="article"')
    await expect(source).not.toContainText('@ghostvue/vue')
  })

  for (const width of widths) {
    for (const mode of modes) {
      test(`themed lead navigates by keyboard and scroll at ${String(width)}px in ${mode}`, async ({
        page,
        docsUrl,
      }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.emulateMedia({ reducedMotion: 'reduce' })
        const frame = await openGuide(page, docsUrl, mode)
        const preview = frame.getByTestId('ghost-example-preview')
        await frame.scrollIntoViewIfNeeded()

        // Every link stays inside the viewport, and the page does not scroll
        // sideways, at both widths.
        for (const link of await preview.getByRole('link').all()) {
          const box = await link.boundingBox()
          expect(box).not.toBeNull()
          if (box) {
            expect(box.x).toBeGreaterThanOrEqual(0)
            expect(box.x + box.width).toBeLessThanOrEqual(width)
          }
        }
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
          ),
        ).toBeLessThanOrEqual(0)

        await exerciseLead(page, preview)
        await expectNoAxeViolations(page, {
          include: `[data-example-id="${leadId}"] [data-testid="ghost-example-preview"]`,
        })
      })
    }
  }

  test('themed lead runs in its standalone playground host', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const preview = await waitForExamplePreview(page, playgroundUrl, leadId)
    await exerciseLead(page, preview)
    await expectNoAxeViolations(page, {
      include: '[data-testid="ghost-example-preview"]',
    })
  })

  test.describe('hero above the first section', () => {
    const heroId = 'scroll-spy/hero'
    const heroTitles = [
      'Pack the essentials',
      'Choose a route',
      'Check the weather',
    ] as const

    /** No rail link or item carries any active state. */
    async function expectNoneActive(rail: Locator): Promise<void> {
      await expect(rail.locator('[aria-current]')).toHaveCount(0)
      await expect(rail.locator('[data-state="active"]')).toHaveCount(0)
    }

    /** Inline overall progress the rail root writes on each measurement. */
    async function railProgress(rail: Locator): Promise<string> {
      return rail.evaluate((element) => {
        if (!(element instanceof HTMLElement)) throw new Error('Missing rail')
        return element.style.getPropertyValue('--ghost-scroll-spy-progress')
      })
    }

    /** Scrolls the panel so `sectionId` starts `offset` px below its top. */
    async function scrollSectionTo(
      panel: Locator,
      sectionId: string,
      offset: number,
    ): Promise<void> {
      await panel.evaluate(
        (element, [id, gap]) => {
          const target = element.querySelector(`#${id}`)
          if (!(target instanceof HTMLElement)) {
            throw new Error('Missing section')
          }
          element.scrollTop +=
            target.getBoundingClientRect().top -
            element.getBoundingClientRect().top -
            gap
        },
        [sectionId, offset] as const,
      )
    }

    test('marks no section on a full-height hero until the first one reaches the reading line', async ({
      page,
      playgroundUrl,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const preview = await waitForExamplePreview(page, playgroundUrl, heroId)
      const rail = preview.getByRole('navigation', { name: 'Guide sections' })
      const panel = preview.getByRole('region', { name: 'Plan a day hike' })
      await expect(rail.getByRole('link')).toHaveText([...heroTitles])

      // The hero fills the panel, so the first section starts below it.
      const layout = await panel.evaluate((element) => {
        const hero = element.querySelector('header')
        const first = element.querySelector('#trip-pack')
        if (!hero || !first) throw new Error('Missing hero or section')
        const panelTop = element.getBoundingClientRect().top
        return {
          panelHeight: element.clientHeight,
          heroHeight: hero.getBoundingClientRect().height,
          firstTop: first.getBoundingClientRect().top - panelTop,
        }
      })
      expect(layout.heroHeight).toBeGreaterThan(layout.panelHeight * 0.8)
      expect(layout.firstTop).toBeGreaterThanOrEqual(layout.panelHeight)

      // At load, after the first measurement has run.
      // Mount writes '0'; the first measurement writes '0.0000'.
      await expect.poll(() => railProgress(rail)).toBe('0.0000')
      await expectNoneActive(rail)

      // Still above the 64px reading line: nothing is marked.
      await scrollSectionTo(panel, 'trip-pack', 80)
      await expect.poll(() => railProgress(rail)).not.toBe('0.0000')
      await expectNoneActive(rail)

      // Past the reading line the first section activates as usual.
      await scrollSectionTo(panel, 'trip-pack', 40)
      const first = rail.getByRole('link', { name: 'Pack the essentials' })
      await expect(first).toHaveAttribute('aria-current', 'location')
      await expect(first).toHaveAttribute('data-state', 'active')
      await expect(rail.locator('[aria-current]')).toHaveCount(1)

      await scrollSectionTo(panel, 'trip-route', 0)
      await expect(
        rail.getByRole('link', { name: 'Choose a route' }),
      ).toHaveAttribute('aria-current', 'location')

      // Back at the top the rail clears again.
      await panel.evaluate((element) => {
        element.scrollTop = 0
      })
      await expectNoneActive(rail)

      // Link activation still marks and focuses the chosen section.
      await rail.getByRole('link', { name: 'Check the weather' }).focus()
      await page.keyboard.press('Enter')
      await expect(page.locator('#trip-weather')).toBeFocused()
      await expect(
        rail.getByRole('link', { name: 'Check the weather' }),
      ).toHaveAttribute('aria-current', 'location')

      await expectNoAxeViolations(page, {
        include: '[data-testid="ghost-example-preview"]',
      })
    })

    test('server-rendered docs markup marks no hero link but keeps the default rail current', async ({
      browser,
      docsUrl,
    }) => {
      // Without JavaScript the page is exactly the server-rendered markup.
      const context = await browser.newContext({ javaScriptEnabled: false })
      try {
        const page = await context.newPage()
        await page.goto(`${docsUrl}/components/scroll-spy.html`)
        const hero = page.locator(`[data-example-id="${heroId}"]`)
        const heroRail = hero.getByRole('navigation', {
          name: 'Guide sections',
        })
        await expect(heroRail.getByRole('link')).toHaveText([...heroTitles])
        await expectNoneActive(heroRail)

        // The default rail on the same page still ships its first link current.
        const lead = page
          .locator(`[data-example-id="${leadId}"]`)
          .getByRole('navigation', { name: 'Article sections' })
        await expect(lead.locator('a[aria-current="location"]')).toHaveText([
          sectionTitles[0],
        ])
      } finally {
        await context.close()
      }
    })
  })
})
