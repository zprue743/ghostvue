import type { Locator, Page } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Whole words in a narrow control. See docs/components/segmented-control-spec.md,
 * "Whole words in a narrow control".
 */
const examples = [
  'segmented-control/analytics-period',
  'segmented-control/size',
  'segmented-control/theme-settings',
  'segmented-control/themed',
  'segmented-control/vertical',
  'config-provider/shared-locale',
  'gantt/time-scale',
  'toggle-group/size',
  'toggle-group/themed',
] as const

/**
 * What is wrong with a control: broken words, segments of different widths, an
 * indicator beside the checked segment, a checked segment out of view.
 */
async function problems(controls: Locator): Promise<string[]> {
  return controls.evaluateAll((nodes) =>
    nodes.flatMap((control) => {
      const found: string[] = []
      const name = control.getAttribute('aria-label') ?? 'a control'
      const items = [
        ...control.querySelectorAll<HTMLElement>(
          '.ghost-segmented-control-item, .ghost-toggle-group-item',
        ),
      ]
      if (items.length === 0) return [`${name}: no segments`]
      for (const item of items) {
        const box = item.getBoundingClientRect()
        const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT)
        while (walker.nextNode()) {
          const text = walker.currentNode as Text
          for (const match of text.data.matchAll(/\S+/g)) {
            const range = document.createRange()
            range.setStart(text, match.index)
            range.setEnd(text, match.index + match[0].length)
            const lines = new Set(
              [...range.getClientRects()].map((line) => Math.round(line.top)),
            )
            const word = range.getBoundingClientRect()
            if (
              lines.size > 1 ||
              word.left < box.left - 0.5 ||
              word.right > box.right + 0.5
            ) {
              found.push(`${name}: "${match[0]}" is broken or cut off`)
            }
          }
        }
      }
      const indicator = control.querySelector('[data-part="indicator"]')
      const checked = items.find(
        (item) => item.getAttribute('data-state') === 'on',
      )
      if (!indicator || !checked) return found
      const widths = items.map((item) => item.getBoundingClientRect().width)
      if (Math.max(...widths) - Math.min(...widths) > 1) {
        found.push(`${name}: segments of ${widths.join(', ')}`)
      }
      const on = checked.getBoundingClientRect()
      const mark = indicator.getBoundingClientRect()
      const track = control.getBoundingClientRect()
      for (const side of ['left', 'right', 'top', 'bottom'] as const) {
        if (Math.abs(on[side] - mark[side]) > 1) {
          found.push(`${name}: the indicator is off at the ${side}`)
        }
      }
      const fits = on.width <= track.width
      if (
        fits &&
        (on.left < track.left - 0.5 || on.right > track.right + 0.5)
      ) {
        found.push(`${name}: the checked segment is out of view`)
      }
      return found
    }),
  )
}

const all = '.ghost-segmented-control, .ghost-toggle-group'

async function expectWhole(controls: Locator, name: string): Promise<void> {
  await expect(controls.first()).toBeVisible()
  // WebKit can take seconds to report a new size on a busy runner.
  await expect
    .poll(() => problems(controls), { message: name, timeout: 15_000 })
    .toEqual([])
}

async function pageScrolls(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
}

async function setWidth(page: Page, width: number): Promise<void> {
  await page.getByTestId('box').evaluate((box, value) => {
    box.style.width = `${String(value)}px`
  }, width)
}

test.describe('whole words in narrow controls @component:GhostSegmentedControl @component:GhostToggleGroup', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  for (const width of [320, 375]) {
    test(`the themed examples keep their words at ${String(width)}px`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width, height: 800 })
      for (const id of examples) {
        const preview = await waitForExamplePreview(page, playgroundUrl, id, {
          theme: 'default',
        })
        await expectWhole(preview.locator(all), id)
      }
    })
  }

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`every size and density keeps its words in ${dir} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 900, height: 1200 })
      await page.goto(`${playgroundUrl}/segmented-control-words.html`)
      await page.evaluate((value) => {
        document.documentElement.dir = value
      }, dir)
      const controls = page.locator(all)
      // Down, and back up: the control grows with its container again.
      for (const width of [420, 304, 200, 420]) {
        await setWidth(page, width)
        await expectWhole(controls, `${dir} at ${String(width)}px`)
        expect(await pageScrolls(page)).toBeLessThanOrEqual(0)
      }
    })
  }

  test('the indicator stays with the checked segment while the control scrolls @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(`${playgroundUrl}/segmented-control-words.html`)
    await setWidth(page, 200)
    const control = page.getByRole('group', { name: 'comfortable md' })
    const first = control.getByRole('button', { name: 'Requests' })
    const last = control.getByRole('button', { name: 'Past due' })
    const scrolled = () => control.evaluate((node) => node.scrollLeft)

    // The checked segment is the last one, and in view from the start.
    await expect.poll(scrolled).toBeGreaterThan(0)
    await expect(last).toBeInViewport({ ratio: 0.99 })

    // Focus takes the control along, and the page stays.
    await last.focus()
    await page.keyboard.press('Home')
    await expect(first).toBeFocused()
    await expect(first).toBeInViewport({ ratio: 0.99 })
    await expect.poll(scrolled).toBeLessThanOrEqual(4)
    await page.keyboard.press('Enter')
    await expectWhole(control, 'first segment')
    expect(await page.evaluate(() => window.scrollX)).toBe(0)

    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    await expect(last).toBeInViewport({ ratio: 0.99 })
    await expectWhole(control, 'last segment')
  })

  test('a press on a segment does not move it away from the pointer', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(`${playgroundUrl}/segmented-control-words.html`)
    await setWidth(page, 200)
    const control = page.getByRole('group', { name: 'comfortable md' })
    await expect(control).toHaveCSS('overflow-x', 'auto')
    const scrolled = () => control.evaluate((node) => node.scrollLeft)
    await expect.poll(scrolled).toBeGreaterThan(0)
    const before = await scrolled()
    const errors = control.getByRole('button', { name: 'Errors' })
    await errors.hover()
    await page.mouse.down()
    await expect(errors).toBeFocused()
    expect(await scrolled()).toBe(before)
    await page.mouse.up()
    await expect(errors).toHaveAttribute('aria-pressed', 'true')
    // After the click, a segment that was cut off is in view.
    await expect(errors).toBeInViewport({ ratio: 0.99 })
    const requests = control.getByRole('button', { name: 'Requests' })
    await control.evaluate((node) => {
      node.scrollLeft = 40
    })
    await expect(requests).not.toBeInViewport({ ratio: 0.99 })
    await requests.click({ position: { x: 60, y: 15 } })
    await expect(requests).toBeInViewport({ ratio: 0.99 })
  })

  test('a control that scrolls is still one Tab stop @cross-browser', async ({
    page,
    playgroundUrl,
    browserName,
  }) => {
    await page.goto(`${playgroundUrl}/segmented-control-words.html`)
    await setWidth(page, 200)
    const control = page.getByRole('group', { name: 'comfortable md' })
    await expect(control).toHaveCSS('overflow-x', 'auto')
    const next = page.getByRole('group', { name: 'comfortable lg' })
    await control.getByRole('button', { name: 'Past due' }).focus()
    // Safari only goes to buttons with Option.
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
    await page.keyboard.press(tab)
    await expect(next.getByRole('button', { name: 'Past due' })).toBeFocused()
    await page.keyboard.press(`Shift+${tab}`)
    await expect(
      control.getByRole('button', { name: 'Past due' }),
    ).toBeFocused()

    // Without a segment that takes focus, the keyboard scrolls the control.
    await expect(next).toHaveAttribute('tabindex', '-1')
    await expect(page.getByRole('group', { name: 'disabled' })).toHaveAttribute(
      'tabindex',
      '0',
    )
  })

  test('other labels and a control that was hidden are measured again', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(`${playgroundUrl}/segmented-control-words.html`)
    const toggle = page.getByRole('button', { name: 'Show or hide' })
    await toggle.click()
    await setWidth(page, 200)
    await toggle.click()
    await expectWhole(
      page.getByRole('group', { name: 'hidden' }),
      'shown again',
    )
    await page.getByRole('button', { name: 'Longer word' }).click()
    await expect(
      page.getByRole('button', { name: 'Transactions' }).first(),
    ).toBeVisible()
    await expectWhole(page.locator(all), 'a longer word')
  })

  test('a word that is wider than the control stays whole @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(`${playgroundUrl}/segmented-control-words.html`)
    await page.getByRole('button', { name: 'Widest word' }).click()
    await setWidth(page, 200)
    for (const name of ['comfortable md', 'spacious lg', 'flex', 'vertical']) {
      const control = page.getByRole('group', { name, exact: true })
      const word = control.getByRole('button', { name: 'payment_intent' })
      await word.click()
      await expect(word).toHaveAttribute('aria-pressed', 'true')
      await expectWhole(control, name)
      const segment = (await word.boundingBox())?.width
      expect(segment).toBeGreaterThan((await control.boundingBox())?.width ?? 0)
      await control.getByRole('button', { name: 'C', exact: true }).click()
      await expectWhole(control, `${name}, the last segment`)
    }
    expect(await pageScrolls(page)).toBeLessThanOrEqual(0)
  })

  test('every label can be read at doubled text size @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 375, height: 1600 })
    await page.goto(`${playgroundUrl}/segmented-control-words.html`)
    // In this order, so that only the text changes and not the width.
    await setWidth(page, 330)
    await expectWhole(page.locator(all), 'normal text')
    await page.addStyleTag({ content: 'html { font-size: 200% }' })
    const control = page.getByRole('group', { name: 'comfortable lg' })
    await expectWhole(control, 'doubled text')
    await control.getByRole('button', { name: 'Past due' }).focus()
    // The arrow keys wrap around, from the last one to the first.
    for (const label of ['Requests', 'Latency', 'Errors', 'Past due']) {
      await page.keyboard.press('ArrowRight')
      const segment = control.getByRole('button', { name: label })
      await expect(segment).toBeFocused()
      await expect(segment).toBeInViewport({ ratio: 0.99 })
    }
    expect(await pageScrolls(page)).toBeLessThanOrEqual(0)
  })

  // Safari gave the labels too little room in a flex or grid container.
  test('a control beside other controls is as wide as one in a block @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(`${playgroundUrl}/segmented-control-words.html`)
    await setWidth(page, 600)
    const width = (name: string) =>
      page
        .getByRole('group', { name, exact: true })
        .evaluate((node) => node.getBoundingClientRect().width)
    await expect
      .poll(async () => {
        const block = await width('comfortable md')
        return Math.abs((await width('in a row')) - block)
      })
      .toBeLessThan(1)
    // Each label keeps the padding of its size while there is room for it.
    const room = await page
      .getByRole('group', { name: 'in a row' })
      .evaluate((control) => {
        const probe = document.createElement('div')
        probe.style.width = 'var(--ghost-control-size-md-padding-inline)'
        control.before(probe)
        const padding = probe.getBoundingClientRect().width
        probe.remove()
        return [...control.querySelectorAll('button')].map((item) => {
          const text = document.createRange()
          text.selectNodeContents(item)
          const free =
            item.getBoundingClientRect().width -
            text.getBoundingClientRect().width
          return free / 2 - padding
        })
      })
    for (const spare of room) expect(spare).toBeGreaterThan(-0.5)
  })

  test('a segment that an app turns into flex keeps its content in the middle @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(`${playgroundUrl}/segmented-control-words.html`)
    await setWidth(page, 900)
    const control = page.getByRole('group', { name: 'in a row' })
    const width = () =>
      control.evaluate((element) => element.getBoundingClientRect().width)
    const before = await width()
    await page.addStyleTag({
      content: `.words-row .ghost-segmented-control-item {
        display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      }`,
    })
    expect(await width()).toBeCloseTo(before, 0)
    const shifts = await control.evaluate((element) =>
      [...element.querySelectorAll('button')].map((item) => {
        const text = document.createRange()
        text.selectNodeContents(item)
        const label = text.getBoundingClientRect()
        const box = item.getBoundingClientRect()
        return Math.abs(label.left - box.left - (box.right - label.right))
      }),
    )
    for (const shift of shifts) expect(shift).toBeLessThan(1)
  })

  test('a control that fits does not become a scroll box', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(`${playgroundUrl}/segmented-control-words.html`)
    await setWidth(page, 600)
    const control = page.getByRole('group', { name: 'comfortable md' })
    await expect(control).toHaveCSS('overflow-x', 'visible')
    await setWidth(page, 200)
    await expect(control).toHaveCSS('overflow-x', 'auto')
  })
})

test('the highlight slides to a segment whose label grows @component:GhostSegmentedControl', async ({
  page,
  playgroundUrl,
}) => {
  await page.goto(`${playgroundUrl}/segmented-control-words.html`)
  await setWidth(page, 600)
  const control = page.getByRole('group', { name: 'grows' })
  const slides = await control.evaluate(async (node) => {
    const frames = (count: number): Promise<void> =>
      new Promise((resolve) => {
        const next = (left: number): void => {
          if (left === 0) resolve()
          else
            requestAnimationFrame(() => {
              next(left - 1)
            })
        }
        next(count)
      })
    await frames(10)
    node.querySelector('button')?.click()
    await frames(3)
    const indicator = node.querySelector('[data-part="indicator"]')
    return indicator?.getAnimations().length
  })
  expect(slides).toBeGreaterThan(0)
  await expectWhole(control, 'after the slide')
})

test.describe('focus ring in a scrolling control', { tag: '@visual' }, () => {
  test.use({
    viewport: { width: 900, height: 900 },
    contextOptions: { reducedMotion: 'reduce' },
  })

  for (const look of ['light', 'dark', 'forced-colors'] as const) {
    test(`is whole at the first segment in ${look}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.emulateMedia({
        colorScheme: look === 'dark' ? 'dark' : 'light',
        forcedColors: look === 'forced-colors' ? 'active' : 'none',
      })
      await page.goto(`${playgroundUrl}/segmented-control-words.html`)
      await page.evaluate(() => document.fonts.ready)
      await setWidth(page, 200)
      const control = page.getByRole('group', { name: 'comfortable md' })
      await expect(control).toHaveCSS('overflow-x', 'auto')
      await control.getByRole('button', { name: 'Past due' }).focus()
      await page.keyboard.press('Home')
      await expect(
        control.getByRole('button', { name: 'Requests' }),
      ).toBeFocused()
      await expect(control).toHaveScreenshot(
        `segmented-control-scrolled-focus-${look}.png`,
      )
    })
  }
})
