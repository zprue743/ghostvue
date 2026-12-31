import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import {
  AxeBuilder,
  expect,
  playgroundTest as test,
  waitForAnimationsToSettle,
  waitForExamplePreview,
} from '../support'

/* Browser evidence for docs/components/citation-spec.md. */

const SOURCE_LIST = 'citation/source-list' satisfies GhostExampleId
const CUSTOM = 'citation/custom-preview' satisfies GhostExampleId
const CHAT = 'citation/chat-message' satisfies GhostExampleId

const TOWER = 'Source 1: Tower facts and figures'
const VISITORS = 'Source 2: Visitors to paid monuments, 2024'
const PAINT = 'Source 3: example.net'

function card(page: Page): Locator {
  return page.locator('.ghost-citation-preview')
}

/** Answers every example source, so following one leaves no real request. */
async function serveSources(page: Page): Promise<void> {
  await page.route(/https:\/\/[^/]*example\.(org|com|net)\//, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Source</h1>' }),
  )
}

async function expectNoViolations(page: Page, label: string): Promise<void> {
  // Firefox can crash when axe runs after role queries. Chromium and WebKit scan
  // the same markup.
  if (page.context().browser()?.browserType().name() === 'firefox') return
  const results = await new AxeBuilder({ page })
    .include('[data-testid="ghost-example-preview"]')
    .analyze()
  expect(results.violations, label).toEqual([])
  if ((await card(page).count()) > 0) {
    // Colors are measured once the entrance fade is over.
    await waitForAnimationsToSettle(page, '.ghost-citation-preview')
    const open = await new AxeBuilder({ page })
      .include('.ghost-citation-preview')
      .analyze()
    expect(open.violations, `${label}: preview`).toEqual([])
  }
}

test.describe('GhostCitation', () => {
  test(
    'names every source, previews it on focus, and Escape keeps focus',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        SOURCE_LIST,
      )
      const text = preview.locator('p')
      const tower = text.getByRole('link', { name: TOWER, exact: true })
      await expect(tower).toHaveCount(2)
      await expect(
        text.getByRole('link', { name: VISITORS, exact: true }),
      ).toHaveText('[2]')
      const paint = text.getByRole('link', { name: PAINT, exact: true })
      await expect(paint).toHaveText('[3]')
      await expect(paint).not.toHaveAttribute('aria-haspopup')
      // Every title is also in the list, for readers without hover.
      await expect(
        preview.getByRole('list', { name: 'Sources' }).getByRole('link'),
      ).toHaveText([
        'Tower facts and figures',
        'Visitors to paid monuments, 2024',
        'example.net',
      ])
      await expectNoViolations(page, 'closed')

      const first = tower.first()
      await first.focus()
      // Not a role query by name: in Firefox, one on a hover card followed by an
      // axe scan crashes the page, also in hover-card/basic.
      const dialog = card(page)
      await expect(dialog).toBeVisible()
      await expect(dialog).toHaveAttribute('role', 'dialog')
      await expect(dialog).toHaveAttribute(
        'aria-labelledby',
        (await first.getAttribute('id')) ?? 'missing',
      )
      await expect(dialog).toContainText('Tower facts and figures')
      await expect(dialog).toContainText('example.org')
      await expect(first).toHaveAttribute('aria-expanded', 'true')
      await expect(first).toBeFocused()
      await expectNoViolations(page, 'open')

      await page.keyboard.press('Escape')
      await expect(card(page)).toHaveCount(0)
      await expect(first).toBeFocused()
      // Past the open delay: the same focus does not open it again.
      await page.waitForTimeout(900)
      await expect(card(page)).toHaveCount(0)
      await expect(first).toBeFocused()
    },
  )

  test('moves through the markers with Tab in reading order', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      SOURCE_LIST,
    )
    const markers = preview.locator('p a')
    await markers.first().focus()
    // An open preview without controls is not a stop.
    await expect(card(page)).toBeVisible()
    for (const index of [1, 2, 3]) {
      await page.keyboard.press('Tab')
      await expect(markers.nth(index)).toBeFocused()
    }
  })

  test(
    'follows the link at once with Enter and with a click',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      await serveSources(page)
      for (const act of ['Enter', 'click'] as const) {
        const preview = await waitForExamplePreview(
          page,
          playgroundUrl,
          SOURCE_LIST,
        )
        const marker = preview.getByRole('link', { name: VISITORS })
        if (act === 'Enter') await marker.press('Enter')
        else await marker.click()
        await expect(page, act).toHaveURL(
          'https://stats.example.com/visits/2024',
        )
      }
    },
  )

  test('a tap follows the link and shows no preview', async ({
    browser,
    playgroundUrl,
  }) => {
    const context = await browser.newContext({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 390, height: 800 },
    })
    const page = await context.newPage()
    await serveSources(page)
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      SOURCE_LIST,
    )
    const marker = preview.locator('p').getByRole('link', { name: VISITORS })
    const links = preview
      .getByRole('list', { name: 'Sources' })
      .getByRole('link')
    await expect(links).toHaveCount(3)
    for (const link of await links.all()) {
      expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44)
    }
    // The larger target does not push the text apart.
    const box = await marker.boundingBox()
    expect(box?.height).toBeGreaterThanOrEqual(24)
    await marker.evaluate((element) => {
      element.addEventListener('click', (event) => {
        event.preventDefault()
        document.body.dataset['followed'] = (element as HTMLAnchorElement).href
      })
    })
    await marker.tap()
    await expect(page.locator('body')).toHaveAttribute(
      'data-followed',
      'https://stats.example.com/visits/2024',
    )
    await page.waitForTimeout(900)
    await expect(card(page)).toHaveCount(0)

    const custom = await waitForExamplePreview(page, playgroundUrl, CUSTOM)
    const source = custom.getByRole('link', {
      name: 'Battery life after 1,000 charge cycles',
      exact: true,
    })
    await expect(source).toBeVisible()
    expect((await source.boundingBox())?.height).toBeGreaterThanOrEqual(44)
    await context.close()
  })

  test(
    'reaches a control in a custom preview and returns to the link',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, CUSTOM)
      const marker = preview.locator('a.ghost-citation')
      await marker.focus()
      const save = card(page).getByRole('button', { name: 'Save for later' })
      await expect(save).toBeVisible()
      await page.keyboard.press('Tab')
      await expect(save).toBeFocused()
      await page.keyboard.press('Space')
      await expect(save).toHaveAttribute('aria-pressed', 'true')
      await expectNoViolations(page, 'custom preview')
      await page.keyboard.press('Escape')
      await expect(card(page)).toHaveCount(0)
      await expect(marker).toBeFocused()
    },
  )

  test('a removed citation takes its open preview with it', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, CHAT)
    const marker = preview.getByRole('link', {
      name: 'Source 1: Rotate a storage key (Opens in new tab)',
    })
    await expect(marker).toHaveAttribute('rel', 'noopener noreferrer')
    await marker.hover()
    await expect(card(page)).toBeVisible()
    await expectNoViolations(page, 'chat message')
    // Asking again replaces the reply while its preview is open.
    await preview
      .getByRole('button', { name: 'Answer again' })
      .evaluate((button) => {
        ;(button as HTMLButtonElement).click()
      })
    await expect(marker).toHaveCount(0)
    await expect(card(page)).toHaveCount(0)
  })

  for (const { id, name, excerpt, host } of [
    {
      id: CHAT,
      name: /^Source 1: Rotate a storage key/,
      excerpt: /^Exports stop until/,
      host: 'docs.example.com',
    },
    {
      id: 'citation/headless',
      name: /^Source 1 example.org: Tide tables/,
      excerpt: /^High and low water/,
      host: 'example.org',
    },
  ] as const) {
    test(`keeps punctuation with the excerpt in ${id} when its language differs from the page`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      const preview = await waitForExamplePreview(page, playgroundUrl, id)
      await page.evaluate(() => {
        document.documentElement.dir = 'rtl'
      })
      const marker = preview.getByRole('link', { name })
      await marker.focus()
      const dialog = card(page)
      const description = dialog.getByText(excerpt)
      await expect(description).toBeVisible()
      await waitForAnimationsToSettle(page, '.ghost-citation-preview')
      // Compare the period with the preceding letter on the same line.
      const end = await description.evaluate((el) => {
        const text = el.firstChild
        if (!text?.textContent) throw new Error('Missing source description')
        const last = text.textContent.trimEnd().length - 1
        function left(node: Node, i: number) {
          const range = document.createRange()
          range.setStart(node, i)
          range.setEnd(node, i + 1)
          return range.getBoundingClientRect().left
        }
        return left(text, last) - left(text, last - 1)
      })
      expect(end).toBeGreaterThan(0)
      await expect(dialog.getByText(host, { exact: true })).toHaveCSS(
        'direction',
        'ltr',
      )
      await page.keyboard.press('Escape')
      await expect(marker).toBeFocused()
    })
  }

  test('markers stay visible links in forced colors', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      SOURCE_LIST,
    )
    const colors = await preview
      .locator('a.ghost-citation')
      .first()
      .evaluate((element) => {
        const probe = document.createElement('span')
        probe.style.color = 'LinkText'
        document.body.append(probe)
        const linkText = getComputedStyle(probe).color
        probe.remove()
        return { marker: getComputedStyle(element).color, linkText }
      })
    expect(colors.marker).toBe(colors.linkText)
  })

  /* WCAG 2.5.8 Target Size: 24px, or that much room around it. */
  for (const id of [SOURCE_LIST, CHAT] as const)
    test(`the source links of ${id} are large enough to tap`, async ({
      page,
      playgroundUrl,
    }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, id)
      const links = preview.locator('ol a')
      await expect(links.first()).toBeVisible()
      const boxes = await links.evaluateAll((elements) =>
        elements.map((element) => {
          const { top, bottom, height } = element.getBoundingClientRect()
          return { top, bottom, height }
        }),
      )
      expect(boxes.length).toBeGreaterThan(1)
      boxes.forEach((box, index) => {
        expect(box.height).toBeGreaterThanOrEqual(24)
        const next = boxes[index + 1]
        if (next) expect(next.top).toBeGreaterThanOrEqual(box.bottom)
      })
    })

  test('keeps the line height and the text position', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      SOURCE_LIST,
    )
    const heights = await preview.locator('p').evaluate((paragraph) => {
      const cited = paragraph.getBoundingClientRect().height
      for (const marker of paragraph.querySelectorAll('a')) {
        marker.replaceWith(document.createTextNode('[1]'))
      }
      const plain = paragraph.getBoundingClientRect().height
      return { cited, plain }
    })
    expect(heights.cited).toBe(heights.plain)
  })
})
