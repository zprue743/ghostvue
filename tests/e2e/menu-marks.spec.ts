import type { Locator, Page } from '@playwright/test'

import {
  AxeBuilder,
  expect,
  playgroundTest as test,
  waitForExamplePreview,
} from '../support'

/*
 * Default marks and the danger tone of themed menus
 * (docs/components/dropdown-menu-spec.md, "Additions for 0.9.0"). The fixture
 * page is apps/playground/menu-marks.html. Its menu and submenu hold the same
 * items, and every case that is about items looks at both.
 */

const HOSTS = [
  { kind: 'dropdown', key: 'Enter' },
  { kind: 'context', key: 'Shift+F10' },
  { kind: 'menubar', key: 'Enter' },
] as const

type Host = (typeof HOSTS)[number]

/** Opens the menu and its submenu, and returns both surfaces. */
async function openMenus(
  page: Page,
  playgroundUrl: string,
  host: Host,
  query = '',
): Promise<{ menu: Locator; submenu: Locator }> {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${playgroundUrl}/menu-marks.html?kind=${host.kind}${query}`)
  const trigger = page.getByTestId('trigger')
  // A context menu target is no tab stop of its own.
  if (host.kind === 'context') await trigger.click({ button: 'right' })
  else {
    await trigger.focus()
    await page.keyboard.press(host.key)
  }
  const menu = page.getByTestId('menu')
  await expect(menu).toBeVisible()
  await item(menu, 'More').click()
  const submenu = page.getByTestId('submenu')
  await expect(submenu).toBeVisible()
  return { menu, submenu }
}

/** An item of this surface, not of a submenu inside it. */
function item(surface: Locator, name: string): Locator {
  return surface
    .locator(
      ':scope > [role^="menuitem"], :scope > [role="group"] > [role^="menuitem"]',
    )
    .filter({ hasText: new RegExp(`^\\s*(P\\s*)?${name}\\s*$`) })
}

interface Mark {
  /** The pseudo-element exists. */
  exists: boolean
  painted: boolean
  shape: string
  isMirrored: boolean
}

async function readMark(
  target: Locator,
  pseudo: '::before' | '::after',
): Promise<Mark> {
  return target.evaluate((element, name) => {
    const style = getComputedStyle(element, name)
    const exists = style.content !== 'none' && style.content !== 'normal'
    return {
      exists,
      painted:
        exists && style.backgroundColor === getComputedStyle(element).color,
      shape: exists ? (/^\w+/.exec(style.clipPath)?.[0] ?? '') : '',
      isMirrored: style.scale.startsWith('-1'),
    }
  }, pseudo)
}

const NO_MARK: Mark = {
  exists: false,
  painted: false,
  shape: '',
  isMirrored: false,
}

/** Distance from the item's inline start to its label text, in pixels. */
async function labelStart(target: Locator, label: string): Promise<number> {
  return target.evaluate((element, text) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const start = walker.currentNode.textContent?.indexOf(text) ?? -1
      if (start < 0) continue
      const range = document.createRange()
      range.setStart(walker.currentNode, start)
      range.setEnd(walker.currentNode, start + text.length)
      const box = element.getBoundingClientRect()
      const labelBox = range.getBoundingClientRect()
      return Math.round(
        element.matches(':dir(rtl)')
          ? box.right - labelBox.right
          : labelBox.left - box.left,
      )
    }
    throw new Error(`No text ${text}`)
  }, label)
}

for (const host of HOSTS) {
  test.describe(`${host.kind} menu marks`, () => {
    test('checked items show a mark and labels stay in place @cross-browser', async ({
      page,
      playgroundUrl,
    }) => {
      const { menu, submenu } = await openMenus(page, playgroundUrl, host)

      for (const surface of [submenu, menu]) {
        const checkbox = item(surface, 'Wrap lines')
        const start = await labelStart(checkbox, 'Wrap lines')
        expect(await readMark(checkbox, '::before')).toMatchObject({
          exists: true,
          painted: false,
        })
        await checkbox.focus()
        await page.keyboard.press('Space')
        await expect(checkbox).toHaveAttribute('aria-checked', 'true')
        expect(await readMark(checkbox, '::before')).toMatchObject({
          painted: true,
          shape: 'polygon',
        })
        expect(await labelStart(checkbox, 'Wrap lines')).toBe(start)

        const small = item(surface, 'Small')
        const large = item(surface, 'Large')
        const dot = { painted: true, shape: 'circle' }
        expect(await readMark(small, '::before')).toMatchObject(dot)
        expect(await labelStart(small, 'Small')).toBe(start)
        expect(await labelStart(large, 'Large')).toBe(start)
        await large.focus()
        await page.keyboard.press('Space')
        await expect(large).toHaveAttribute('aria-checked', 'true')
        expect(await readMark(large, '::before')).toMatchObject(dot)
        expect((await readMark(small, '::before')).painted).toBe(false)
        expect(await labelStart(large, 'Large')).toBe(start)

        // Plain items get no space, unless they hold an empty indicator.
        expect(await readMark(item(surface, 'Rename'), '::before')).toEqual(
          NO_MARK,
        )
        expect(
          await labelStart(item(surface, 'Rename'), 'Rename'),
        ).toBeLessThan(start)
        expect(await labelStart(item(surface, 'Lined up'), 'Lined up')).toBe(
          start,
        )
      }
    })

    test('a direct child with the attribute replaces the mark', async ({
      page,
      playgroundUrl,
    }) => {
      const { menu, submenu } = await openMenus(page, playgroundUrl, host)
      for (const surface of [submenu, menu]) {
        const own = item(surface, 'Own mark')
        expect(await readMark(own, '::before')).toEqual(NO_MARK)
        expect(await labelStart(own, 'Own mark')).toBe(
          await labelStart(item(surface, 'Wrap lines'), 'Wrap lines'),
        )
        expect(
          await readMark(item(surface, 'Nested'), '::before'),
        ).toMatchObject({ painted: true, shape: 'polygon' })
      }
      expect(
        await readMark(
          menu.getByRole('menuitem', { name: 'Own arrow' }),
          '::after',
        ),
      ).toEqual(NO_MARK)
    })

    for (const { name, query, isRtl } of [
      { name: 'left to right', query: '', isRtl: false },
      { name: 'on a right-to-left page', query: '&rtl', isRtl: true },
      {
        name: 'on a right-to-left surface',
        query: '&surface-dir=rtl',
        isRtl: true,
      },
    ]) {
      test(`a submenu trigger points to the inline end ${name}`, async ({
        page,
        playgroundUrl,
      }) => {
        const { menu, submenu } = await openMenus(
          page,
          playgroundUrl,
          host,
          query,
        )
        for (const trigger of [item(menu, 'More'), item(submenu, 'Deeper')]) {
          const mark = await readMark(trigger, '::after')
          expect(mark).toMatchObject({
            painted: true,
            shape: 'polygon',
            isMirrored: isRtl,
          })
          expect(await chevronTip(page, trigger, isRtl)).toBe(
            isRtl ? 'left' : 'right',
          )
        }
      })
    }

    test('headless menus stay unmarked, whatever menu they sit in', async ({
      page,
      playgroundUrl,
    }) => {
      const marks = async (surface: Locator, submenuTrigger: string) =>
        [
          await readMark(item(surface, 'Locked'), '::before'),
          await readMark(item(surface, 'Small'), '::before'),
          await readMark(item(surface, submenuTrigger), '::after'),
        ].map((mark) => mark.exists)
      const none = [false, false, false]
      const all = [true, true, true]

      const themedOutside = await openMenus(
        page,
        playgroundUrl,
        host,
        '&headless-sub',
      )
      expect(await marks(themedOutside.menu, 'More')).toEqual(all)
      expect(await marks(themedOutside.submenu, 'Deeper')).toEqual(none)

      const themedInside = await openMenus(
        page,
        playgroundUrl,
        host,
        '&headless',
      )
      expect(await marks(themedInside.menu, 'More')).toEqual(none)
      expect(await marks(themedInside.submenu, 'Deeper')).toEqual(all)
    })

    test('names stay plain, and danger items are readable', async ({
      page,
      playgroundUrl,
    }) => {
      for (const mode of ['light', 'dark']) {
        const { menu, submenu } = await openMenus(
          page,
          playgroundUrl,
          host,
          `&mode=${mode}`,
        )
        await expect(
          submenu.getByRole('menuitemcheckbox', {
            name: 'Locked',
            exact: true,
          }),
        ).toBeChecked()
        await expect(
          submenu.getByRole('menuitemradio', { name: 'Small', exact: true }),
        ).toBeChecked()
        await expect(
          submenu.getByRole('menuitem', { name: 'Deeper', exact: true }),
        ).toHaveAttribute('aria-expanded', 'false')

        for (const surface of [menu, submenu]) {
          const [danger, disabledDanger, neutral] = await Promise.all(
            ['Delete', 'Delete all', 'Rename'].map((name) =>
              item(surface, name).evaluate(
                (element) => getComputedStyle(element).color,
              ),
            ),
          )
          expect(danger).not.toBe(neutral)
          expect(disabledDanger).not.toBe(danger)
        }

        // Focus keeps the tone, and axe measures its contrast on the hover tint.
        const danger = item(submenu, 'Delete')
        const color = await danger.evaluate((el) => getComputedStyle(el).color)
        await danger.hover()
        await danger.focus()
        await expect(danger).toHaveCSS('color', color)

        const { violations } = await new AxeBuilder({ page })
          .include('[data-testid="menu"]')
          .analyze()
        expect(violations).toEqual([])
      }
    })

    test('marks are painted in forced colors', async ({
      page,
      playgroundUrl,
    }) => {
      await page.emulateMedia({ forcedColors: 'active' })
      const { menu } = await openMenus(page, playgroundUrl, host)
      expect(await chevronTip(page, item(menu, 'More'), false)).toBe('right')
      for (const name of ['Nested', 'Small']) {
        expect(await hasMarkInk(page, item(menu, name), name)).toBe(true)
      }
      expect(await hasMarkInk(page, item(menu, 'Large'), 'Large')).toBe(false)
    })
  })
}

/** One pixel of a screenshot that is not the item's background. */
interface Ink {
  x: number
  y: number
}

/** The item's ink between two distances from its inline start or end. */
async function readInk(
  page: Page,
  target: Locator,
  from: number,
  to: number,
): Promise<{ ink: Ink[]; height: number }> {
  const image = (await target.screenshot()).toString('base64')
  return page.evaluate(
    async ([source, first, last]) => {
      const bitmap = await createImageBitmap(
        await (await fetch(`data:image/png;base64,${source}`)).blob(),
      )
      const { width, height } = bitmap
      const context = new OffscreenCanvas(width, height).getContext('2d')
      if (!context) throw new Error('A 2D canvas is required')
      context.drawImage(bitmap, 0, 0)
      const at = (x: number, y: number) => [
        ...context.getImageData(x, y, 1, 1).data,
      ]
      // Inside the border and the focus ring.
      const background = at(5, 5)
      const ink: { x: number; y: number }[] = []
      for (let x = first; x < last; x += 1) {
        for (let y = 5; y < height - 5; y += 1) {
          const isInk = at(x, y).some(
            (value, index) => Math.abs(value - (background[index] ?? 0)) > 90,
          )
          if (isInk) ink.push({ x, y })
        }
      }
      return { ink, height }
    },
    [image, Math.round(from), Math.round(to)] as const,
  )
}

/** Where the painted chevron at the inline end points, from its pixels. */
async function chevronTip(
  page: Page,
  target: Locator,
  isRtl: boolean,
): Promise<'left' | 'right'> {
  const width = (await target.boundingBox())?.width ?? 0
  const { ink, height } = await readInk(
    page,
    target,
    isRtl ? 5 : width - 28,
    isRtl ? 28 : width - 5,
  )
  const meanX = (pixels: Ink[]) => {
    expect(pixels.length).toBeGreaterThan(0)
    return pixels.reduce((sum, { x }) => sum + x, 0) / pixels.length
  }
  const fromMiddle = ({ y }: Ink) => Math.abs(y - (height - 1) / 2)
  const tip = meanX(ink.filter((pixel) => fromMiddle(pixel) <= 1))
  const ends = meanX(ink.filter((pixel) => fromMiddle(pixel) >= 3))
  return tip > ends ? 'right' : 'left'
}

/** Something is painted between the item's inline start and its label. */
async function hasMarkInk(
  page: Page,
  target: Locator,
  label: string,
): Promise<boolean> {
  const { ink } = await readInk(
    page,
    target,
    5,
    (await labelStart(target, label)) - 2,
  )
  return ink.length > 0
}

test('the content example keeps its name and typeahead', async ({
  page,
  playgroundUrl,
}) => {
  await waitForExamplePreview(
    page,
    playgroundUrl,
    'dropdown-menu/record-actions',
  )
  const trigger = page.getByRole('button', {
    name: 'Actions for Spring launch brief',
  })
  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menuitem', { name: 'Edit title' })).toBeFocused()

  const duplicate = page.getByRole('menuitem', {
    name: 'Duplicate',
    exact: true,
  })
  await page.keyboard.type('du')
  await expect(duplicate).toBeFocused()
  await expect(duplicate).toHaveAccessibleDescription('Creates a draft')
  await expect(duplicate).toHaveAttribute('aria-keyshortcuts', 'Control+D')

  // The shortcut it shows works while the menu is closed.
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await page.keyboard.press('Control+d')
  await expect(page.getByRole('status')).toHaveText(
    'Duplicated “Spring launch brief” as a draft.',
  )
})
