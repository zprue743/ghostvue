import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The check of chosen options where several can be chosen
 * (docs/components/select-spec.md, "Check for several chosen options"). The
 * fixture page is apps/playground/option-checks.html.
 */

const KINDS = ['select', 'listbox', 'combobox'] as const
const LONG = /^Follow-up work/

type Kind = (typeof KINDS)[number]

async function openList(
  page: Page,
  playgroundUrl: string,
  kind: Kind,
  query = '',
): Promise<Locator> {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${playgroundUrl}/option-checks.html?kind=${kind}${query}`)
  if (kind !== 'listbox') await page.getByRole('combobox').click()
  const list = page.getByRole('listbox')
  await expect(list).toBeVisible()
  return list
}

const optionIn = (list: Locator, name: string | RegExp): Locator =>
  list.getByRole('option', {
    name,
    ...(typeof name === 'string' ? { exact: true } : {}),
  })

/** Which marks the row paints, and the box of its text. Pixels, rounded. */
function readRow(option: Locator) {
  return option.evaluate((element) => {
    const box = element.getBoundingClientRect()
    const range = document.createRange()
    range.selectNodeContents(element)
    const text = range.getBoundingClientRect()
    const isRtl = element.matches(':dir(rtl)')
    const check = getComputedStyle(element, '::after')
    const bar = getComputedStyle(element, '::before')
    const hasCheck = check.content !== 'none'
    const insetEnd = isRtl ? check.left : check.right
    return {
      hasCheck,
      hasBar: bar.content !== 'none',
      isPainted:
        hasCheck &&
        check.backgroundColor === getComputedStyle(element).color &&
        check.clipPath.startsWith('polygon'),
      /** Free space between the text and the check. */
      room: Math.round(
        (isRtl ? text.left - box.left : box.right - text.right) -
          (hasCheck ? parseFloat(insetEnd) + parseFloat(check.width) : 0),
      ),
      text: [
        text.left - box.left,
        text.top - box.top,
        text.width,
        text.height,
        box.width,
        box.height,
      ].map(Math.round),
    }
  })
}

const NO_MARK = { hasCheck: false, hasBar: false }

for (const kind of KINDS) {
  test.describe(`${kind} options`, () => {
    for (const { direction, query } of [
      { direction: 'left to right', query: '' },
      { direction: 'right to left', query: '&rtl' },
    ]) {
      test(`choosing shows a check and moves no text, ${direction} @cross-browser`, async ({
        page,
        playgroundUrl,
      }) => {
        const list = await openList(page, playgroundUrl, kind, query)
        for (const name of ['Documentation', LONG]) {
          const option = optionIn(list, name)
          const before = await readRow(option)
          expect(before).toMatchObject(NO_MARK)

          await option.click()
          await expect(option).toHaveAttribute('aria-selected', 'true')
          const after = await readRow(option)
          expect(after).toMatchObject({
            hasCheck: true,
            hasBar: false,
            isPainted: true,
          })
          expect(after.text).toEqual(before.text)
          expect(after.room).toBeGreaterThan(0)
        }
        // The long label really wraps, so it has a line beside the check.
        const [, , , longHeight = 0] = (await readRow(optionIn(list, LONG)))
          .text
        const [, , , height = 0] = (await readRow(optionIn(list, 'Bug'))).text
        expect(longHeight).toBeGreaterThan(height * 1.5)
      })
    }

    test('an own mark as a direct child stands alone', async ({
      page,
      playgroundUrl,
    }) => {
      const list = await openList(page, playgroundUrl, kind)
      const own = optionIn(list, 'Own mark')
      await expect(own).toHaveAttribute('aria-selected', 'true')
      expect(await readRow(own)).toMatchObject(NO_MARK)
      const [end, start, reserved] = await Promise.all([
        own.evaluate((node) => getComputedStyle(node).paddingInlineEnd),
        own.evaluate((node) => getComputedStyle(node).paddingInlineStart),
        optionIn(list, 'Locked').evaluate(
          (node) => getComputedStyle(node).paddingInlineEnd,
        ),
      ])
      expect(end).toBe(start)
      expect(parseFloat(reserved)).toBeGreaterThan(parseFloat(end))
      expect(await readRow(optionIn(list, 'Nested'))).toMatchObject({
        hasCheck: true,
      })
    })

    test('a single choice keeps the bar and the width', async ({
      page,
      playgroundUrl,
    }) => {
      const list = await openList(page, playgroundUrl, kind, '&single')
      const option = optionIn(list, 'Bug')
      await expect(option).toHaveAttribute('aria-selected', 'true')
      await expect(list).not.toHaveAttribute('aria-multiselectable')
      expect(await readRow(option)).toMatchObject({
        hasCheck: false,
        hasBar: true,
      })
      // No room for a check that never shows.
      const [start, end] = await option.evaluate((node) => {
        const style = getComputedStyle(node)
        return [style.paddingInlineStart, style.paddingInlineEnd]
      })
      expect(end).toBe(start)
    })

    test('a headless list has no check, also in a theme host', async ({
      page,
      playgroundUrl,
    }) => {
      const list = await openList(page, playgroundUrl, kind, '&headless')
      const option = optionIn(list, 'Bug')
      await expect(option).toHaveAttribute('aria-selected', 'true')
      expect((await readRow(option)).hasCheck).toBe(false)
    })

    test('names stay plain, and axe finds nothing', async ({
      page,
      playgroundUrl,
    }) => {
      for (const mode of ['light', 'dark']) {
        const list = await openList(page, playgroundUrl, kind, `&mode=${mode}`)
        await expect(list).toHaveAttribute('aria-multiselectable', 'true')
        await expect(optionIn(list, 'Bug')).toHaveAccessibleName('Bug')
        await expectNoAxeViolations(page, { include: ['[role="listbox"]'] })
      }
    })

    test('group names are smaller than the options, and medium', async ({
      page,
      playgroundUrl,
    }) => {
      const list = await openList(page, playgroundUrl, kind)
      const read = (target: Locator) =>
        target.evaluate((node) => {
          const style = getComputedStyle(node)
          return {
            size: parseFloat(style.fontSize),
            weight: Number(style.fontWeight),
          }
        })
      const label = await read(list.getByText('Topics', { exact: true }))
      const option = await read(optionIn(list, 'Documentation'))
      expect(label.size).toBeLessThan(option.size)
      expect(label.weight).toBeGreaterThan(option.weight)
    })
  })
}

test('the lists of a transfer and a query builder show the check', async ({
  page,
  playgroundUrl,
}) => {
  await page.goto(`${playgroundUrl}/option-checks.html?kind=transfer`)
  const person = page.getByRole('option', { name: 'Maya Chen' })
  await person.click()
  expect(await readRow(person)).toMatchObject({
    isPainted: true,
    hasBar: false,
  })

  await page.goto(`${playgroundUrl}/option-checks.html?kind=query-builder`)
  await page.getByRole('combobox').last().click()
  const status = page.getByRole('option', { name: 'Open', exact: true })
  await expect(status).toHaveAttribute('aria-selected', 'true')
  expect(await readRow(status)).toMatchObject({
    isPainted: true,
    hasBar: false,
  })
})

/*
 * Each picture has the chosen rows, a highlighted row that is not chosen, and
 * in its second version a row that is both.
 */
test.describe('option check baselines', { tag: '@visual' }, () => {
  test.use({ viewport: { width: 400, height: 420 }, deviceScaleFactor: 1 })

  for (const kind of KINDS) {
    for (const look of ['light', 'dark', 'forced'] as const) {
      test(`${kind}, ${look}`, async ({ page, playgroundUrl }) => {
        if (look === 'forced') {
          await page.emulateMedia({ forcedColors: 'active' })
        }
        const list = await openList(
          page,
          playgroundUrl,
          kind,
          look === 'dark' ? '&mode=dark' : '',
        )
        for (const [state, name] of [
          ['highlighted', 'Documentation'],
          ['both', 'Bug'],
        ] as const) {
          await optionIn(list, name).hover()
          await expect(list).toHaveScreenshot(
            `option-checks-${kind}-${look}-${state}.png`,
            // The marks and tints are a small part of the picture.
            { maxDiffPixelRatio: 0.002 },
          )
        }
      })
    }
  }
})
