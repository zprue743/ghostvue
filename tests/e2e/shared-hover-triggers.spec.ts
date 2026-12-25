import type { Locator, Page } from '@playwright/test'

import { expect, expectNoAxeViolations, playgroundTest } from '../support'

/**
 * Many triggers that share one `GhostHoverCard` or `GhostTooltip`, on the
 * test-only `/shared-hover-triggers.html`. The timing rules have unit tests
 * with fake timers; these cover what needs a browser: real pointer events, the
 * Tab order, focus visibility, scrolling, and what each painted frame shows.
 */

/** Longer than any `openDelay` or `closeDelay` on the fixture page. */
const PAST_DELAYS = 700

async function gotoFixture(page: Page, playgroundUrl: string): Promise<void> {
  await page.goto(`${playgroundUrl}/shared-hover-triggers.html`)
}

function cell(page: Page, number: number): Locator {
  return page.locator(`[data-cell="${String(number)}"]`)
}

function link(page: Page, name: string): Locator {
  return page.getByRole('link', { name, exact: true })
}

function button(page: Page, name: string): Locator {
  return page.getByRole('button', { name, exact: true })
}

async function centerOf(target: Locator): Promise<{ x: number; y: number }> {
  const box = await target.boundingBox()
  if (!box) throw new Error('The target is not visible')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

interface Frame {
  /** Whether it is the content element that was open when recording started. */
  same: boolean
  visible: boolean
  opacity: string
  /** Horizontal distance from the active trigger's place for the card. */
  offBy: number
  value: string
}

/** Records the open surface once per painted frame until `stopRecording`. */
async function recordFrames(
  page: Page,
  testId: string,
  anchor: 'start' | 'center',
): Promise<void> {
  await page.evaluate(
    ([id, align]) => {
      const find = () =>
        document.querySelector<HTMLElement>(`[data-testid="${id}"]`)
      const first = find()
      const frames: Frame[] = []
      const state = { frames, running: true }
      Object.assign(window, { surfaceRecording: state })
      const record = () => {
        if (!state.running) return
        const surface = find()
        const trigger = document.querySelector('.cell[data-state="open"]')
        if (surface && trigger) {
          const surfaceRect = surface.getBoundingClientRect()
          const triggerRect = trigger.getBoundingClientRect()
          const style = getComputedStyle(surface)
          frames.push({
            same: surface === first,
            visible: style.visibility === 'visible',
            opacity: style.opacity,
            offBy: Math.round(
              align === 'start'
                ? surfaceRect.left - triggerRect.left
                : (surfaceRect.left + surfaceRect.right) / 2 -
                    (triggerRect.left + triggerRect.right) / 2,
            ),
            value: surface.textContent.trim(),
          })
        } else {
          frames.push({
            same: false,
            visible: false,
            opacity: '0',
            offBy: 0,
            value: '',
          })
        }
        requestAnimationFrame(record)
      }
      requestAnimationFrame(record)
    },
    [testId, anchor] as const,
  )
}

async function stopRecording(page: Page): Promise<Frame[]> {
  return page.evaluate(() => {
    const { surfaceRecording } = window as unknown as {
      surfaceRecording: { frames: Frame[]; running: boolean }
    }
    surfaceRecording.running = false
    return surfaceRecording.frames
  })
}

/** Every painted frame shows the one surface, in place and without motion. */
function expectSteadyFrames(frames: readonly Frame[]): void {
  expect(frames.length).toBeGreaterThan(5)
  expect(
    frames.filter(
      (frame) =>
        !frame.same ||
        !frame.visible ||
        frame.opacity !== '1' ||
        Math.abs(frame.offBy) > 1,
    ),
  ).toEqual([])
}

playgroundTest.describe(
  'GhostHoverCard shared by many triggers',
  { tag: '@cross-browser' },
  () => {
    playgroundTest(
      'the pointer crosses other cells to reach a link in the card',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        await cell(page, 2).hover()
        await expect(page.getByTestId('grid-value')).toHaveText('cell-2')

        // Leaves cell 2 sideways over cell 3 and comes back to the card, which
        // hangs below cell 2.
        const from = await centerOf(cell(page, 2))
        const over = await centerOf(cell(page, 3))
        const target = await centerOf(link(page, 'Open'))
        await page.mouse.move(from.x + 5, from.y)
        await page.mouse.move(over.x, over.y, { steps: 2 })
        await page.mouse.move(target.x, target.y, { steps: 3 })

        await page.waitForTimeout(PAST_DELAYS)
        await expect(page.getByTestId('grid-value')).toHaveText('cell-2')
        await page.mouse.down()
        await page.mouse.up()
        await expect(page).toHaveURL(/#open$/)
        await expect(page.getByTestId('grid-events')).toHaveText('open')
      },
    )

    playgroundTest(
      'a slow sweep moves one card with no hidden or misplaced frame',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        await cell(page, 1).hover()
        await expect(page.getByTestId('grid-value')).toHaveText('cell-1')
        await expect(page.getByTestId('grid-active')).toHaveText('cell-1')
        await expect(page.getByTestId('grid-card')).toHaveCSS('opacity', '1')

        await recordFrames(page, 'grid-card', 'start')
        for (const number of [2, 3, 4, 5]) {
          const { x, y } = await centerOf(cell(page, number))
          await page.mouse.move(x, y, { steps: 4 })
          await page.waitForTimeout(200)
        }
        await expect(page.getByTestId('grid-value')).toHaveText('cell-5')
        await expect(page.getByTestId('grid-active')).toHaveText('cell-5')
        const frames = await stopRecording(page)

        expectSteadyFrames(frames)
        // It followed the sweep instead of waiting for its end.
        expect(
          new Set(frames.map((frame) => frame.value)).size,
        ).toBeGreaterThan(2)
        await expect(page.getByTestId('grid-events')).toHaveText('open')

        await page.mouse.move(0, 0)
        await expect(page.getByTestId('grid-card')).toHaveCount(0)
        await expect(page.getByTestId('grid-active')).toHaveText('none')
        await expect(page.getByTestId('grid-events')).toHaveText('open close')
      },
    )

    playgroundTest(
      'arrow keys move the card, and scrolling under a still pointer does not',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        // Low in the scrolling grid, clear of the card below it.
        const { x, y } = await centerOf(cell(page, 24))
        await page.mouse.move(x, y)
        // Not by `Tab`: Firefox stops at the scrolling grid itself first.
        await cell(page, 1).focus()
        const value = page.getByTestId('grid-value')
        await expect(value).toHaveText('cell-1')

        for (let row = 1; row <= 6; row += 1) {
          await page.keyboard.press('ArrowDown')
          await expect(cell(page, 1 + row * 6)).toBeFocused()
          await expect(value).toHaveText(`cell-${String(1 + row * 6)}`)
        }
        const scrolled = await page
          .getByTestId('grid')
          .evaluate((element) => element.scrollTop)
        expect(scrolled).toBeGreaterThan(36)
        await page.waitForTimeout(PAST_DELAYS)
        await expect(value).toHaveText('cell-37')

        // One small move, and the cell under the pointer counts.
        const under = await page.evaluate(
          ([left, top]) =>
            document.elementFromPoint(left, top)?.getAttribute('data-cell'),
          [x + 2, y] as const,
        )
        await page.mouse.move(x + 2, y)
        await expect(value).toHaveText(`cell-${String(under)}`)
        expect(under).not.toBe('37')
        await expect(cell(page, 37)).toBeFocused()

        // The keyboard has it back once the pointer is gone.
        await page.mouse.move(0, 0)
        await expect(value).toHaveText('cell-37')
        await page.keyboard.press('Escape')
        await expect(page.getByTestId('grid-card')).toHaveCount(0)
        await expect(cell(page, 37)).toBeFocused()
        await expect(page.getByTestId('grid-events')).toHaveText('open close')
      },
    )

    playgroundTest(
      'Escape in the card returns focus to the active trigger and the card stays closed',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        await link(page, 'two').focus()
        await expect(page.getByTestId('strip-value')).toHaveText('two')
        await page.keyboard.press('Tab')
        await expect(link(page, 'Details')).toBeFocused()

        await page.keyboard.press('Escape')
        await expect(link(page, 'two')).toBeFocused()
        await page.waitForTimeout(PAST_DELAYS)
        await expect(page.getByTestId('strip-card')).toHaveCount(0)
        await expect(page.getByTestId('strip-events')).toHaveText('open close')
      },
    )

    playgroundTest(
      'Tab passes a strip faster than both delays without entering another card',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        await link(page, 'one').focus()
        await expect(page.getByTestId('strip-value')).toHaveText('one')
        await page.keyboard.press('Tab')
        await expect(link(page, 'Details')).toBeFocused()

        for (const name of ['two', 'three', 'four']) {
          await page.keyboard.press('Tab')
          await expect(link(page, name)).toBeFocused()
        }
        await page.keyboard.press('Tab')
        await expect(button(page, 'After strip')).toBeFocused()
        await expect(page.getByTestId('strip-card')).toHaveCount(0)
        await page.waitForTimeout(PAST_DELAYS)
        await expect(page.getByTestId('strip-events')).toHaveText('open close')
      },
    )

    playgroundTest(
      'Shift+Tab from the card returns to the active trigger',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        await link(page, 'one').focus()
        await expect(page.getByTestId('strip-value')).toHaveText('one')
        await link(page, 'three').focus()
        await expect(page.getByTestId('strip-value')).toHaveText('three')
        await page.keyboard.press('Tab')
        await expect(link(page, 'Details')).toBeFocused()

        await page.keyboard.press('Shift+Tab')
        await expect(link(page, 'three')).toBeFocused()
        await page.waitForTimeout(PAST_DELAYS)
        await expect(page.getByTestId('strip-value')).toHaveText('three')
        await expect(page.getByTestId('strip-events')).toHaveText('open')
      },
    )

    playgroundTest(
      'Tab leaves the card of a cell that is not a Tab stop, both ways',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        // Cell 1 has the grid's only Tab stop.
        await cell(page, 4).hover()
        await expect(page.getByTestId('grid-value')).toHaveText('cell-4')
        await link(page, 'History').focus()
        await page.keyboard.press('Tab')
        await expect(button(page, 'After grid')).toBeFocused()

        await link(page, 'Open').focus()
        await page.keyboard.press('Shift+Tab')
        await expect(cell(page, 1)).toBeFocused()
      },
    )

    playgroundTest(
      'an inline card keeps its place after the active trigger',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        await link(page, 'red').focus()
        await expect(page.getByTestId('inline-value')).toHaveText('red')

        await page.keyboard.press('Tab')
        await expect(link(page, 'Mix')).toBeFocused()
        await page.keyboard.press('Shift+Tab')
        await expect(link(page, 'red')).toBeFocused()

        await page.keyboard.press('Tab')
        await page.keyboard.press('Tab')
        await expect(link(page, 'Match')).toBeFocused()
        await page.keyboard.press('Tab')
        await expect(link(page, 'green')).toBeFocused()
      },
    )

    playgroundTest(
      'Tab passes an inline card that is open for another trigger, both ways',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        // The pointer keeps the card open for the first link.
        await link(page, 'red').hover()
        await expect(page.getByTestId('inline-value')).toHaveText('red')

        // Faster than `openDelay`, so the card does not follow the focus.
        await link(page, 'Match').focus()
        await page.keyboard.press('Tab')
        await page.keyboard.press('Tab')
        await expect(link(page, 'blue')).toBeFocused()
        await page.keyboard.press('Tab')
        await expect(button(page, 'After inline strip')).toBeFocused()
        await expect(page.getByTestId('inline-value')).toHaveText('red')

        await page.keyboard.press('Shift+Tab')
        await expect(link(page, 'blue')).toBeFocused()
      },
    )

    playgroundTest(
      'names the card by the active cell',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        const card = page.getByRole('dialog')

        await cell(page, 1).focus()
        await expect(card).toHaveAccessibleName('1')
        await expect(cell(page, 1)).toHaveAttribute('aria-expanded', 'true')

        await page.keyboard.press('ArrowRight')
        await expect(card).toHaveAccessibleName('2')
        await expect(cell(page, 1)).toHaveAttribute('aria-expanded', 'false')
        await expect(cell(page, 2)).toHaveAttribute('aria-expanded', 'true')
      },
    )

    playgroundTest(
      'has no axe violations closed, open, and after a move',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        const value = page.getByTestId('grid-value')
        // Named, because portaled content sits outside landmarks.
        const parts = ['main', '[data-testid="grid-card"]']
        await expectNoAxeViolations(page)

        await cell(page, 1).focus()
        await expect(value).toHaveText('cell-1')
        await expect(page.getByTestId('grid-card')).toHaveCSS('opacity', '1')
        await expectNoAxeViolations(page, { include: parts })

        await page.keyboard.press('ArrowRight')
        await expect(value).toHaveText('cell-2')
        await expectNoAxeViolations(page, { include: parts })
      },
    )
  },
)

playgroundTest.describe(
  'GhostTooltip shared by many triggers',
  { tag: '@cross-browser' },
  () => {
    playgroundTest(
      'the pointer moves one tooltip at once with no hidden or misplaced frame',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        const tooltip = page.getByTestId('chart-tooltip')
        await button(page, 'January').hover()
        await expect(tooltip).toHaveText('Findings in January')
        await expect(tooltip).toHaveCSS('opacity', '1')

        await recordFrames(page, 'chart-tooltip', 'center')
        for (const month of ['February', 'March']) {
          await button(page, month).hover()
          await expect(tooltip).toHaveText(`Findings in ${month}`)
          await page.waitForTimeout(100)
        }
        expectSteadyFrames(await stopRecording(page))
        await expect(page.getByTestId('chart-events')).toHaveText('open')
      },
    )

    playgroundTest(
      'a clicked column keeps focus and does not pull the tooltip back',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        const tooltip = page.getByTestId('chart-tooltip')
        await button(page, 'January').click()
        await expect(tooltip).toHaveText('Findings in January')
        await button(page, 'March').hover()
        await expect(tooltip).toHaveText('Findings in March')

        await page.mouse.move(0, 0)
        await expect(tooltip).toHaveCount(0)
        await page.waitForTimeout(PAST_DELAYS)
        await expect(page.getByTestId('chart-events')).toHaveText('open close')
      },
    )

    playgroundTest(
      'Tab moves the tooltip and its description, and Escape hides it',
      async ({ page, playgroundUrl }) => {
        await gotoFixture(page, playgroundUrl)
        await button(page, 'Before chart').focus()
        await page.keyboard.press('Tab')
        const january = button(page, 'January')
        const february = button(page, 'February')
        await expect(january).toBeFocused()
        await expect(january).toHaveAccessibleDescription('Findings in January')
        await expect(page.getByTestId('chart-tooltip')).toHaveCSS(
          'opacity',
          '1',
        )
        await expectNoAxeViolations(page, { include: 'main' })

        await page.keyboard.press('Tab')
        await expect(february).toBeFocused()
        await expect(february).toHaveAccessibleDescription(
          'Findings in February',
        )
        await expect(january).toHaveAccessibleDescription('')
        await expectNoAxeViolations(page, { include: 'main' })

        await page.keyboard.press('Shift+Tab')
        await expect(january).toHaveAccessibleDescription('Findings in January')
        await page.keyboard.press('Escape')
        await expect(page.getByTestId('chart-tooltip')).toHaveCount(0)
        await expect(january).toBeFocused()
        await expect(page.getByTestId('chart-events')).toHaveText('open close')
      },
    )
  },
)
