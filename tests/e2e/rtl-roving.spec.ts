import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

import { startStaticServer } from './static-server'

/**
 * RTL acceptance for horizontal roving controls (GHO-54). Runs in Chromium,
 * Firefox, and WebKit (`@cross-browser`).
 *
 * The first cases flip the whole document to `dir="rtl"` after the example
 * mounts: every control reads its computed direction at keydown, so layout and
 * arrow mapping must flip together. The last group covers the other ways a page
 * becomes right-to-left, and the ways one control opts out. The assertions check the
 * rendered geometry (DOM order runs right-to-left), real DOM focus, and the ARIA
 * state that follows focus, never `tabindex` alone.
 */

async function setDocumentDir(page: Page, dir: 'ltr' | 'rtl'): Promise<void> {
  await page.evaluate((value) => {
    document.documentElement.dir = value
  }, dir)
}

/** Asserts DOM-ordered items are laid out right-to-left on one row. */
async function expectRightToLeft(items: readonly Locator[]): Promise<void> {
  const boxes = await Promise.all(items.map((item) => item.boundingBox()))
  for (let index = 1; index < boxes.length; index += 1) {
    const previous = boxes[index - 1]
    const current = boxes[index]
    expect(previous, `item ${String(index - 1)} box`).not.toBeNull()
    expect(current, `item ${String(index)} box`).not.toBeNull()
    if (!previous || !current) return
    // The next item in DOM order ends at or before the previous one starts.
    expect(current.x + current.width).toBeLessThanOrEqual(previous.x + 0.5)
    // Same row: vertical centers line up within a pixel.
    expect(
      Math.abs(
        current.y + current.height / 2 - (previous.y + previous.height / 2),
      ),
    ).toBeLessThan(1)
  }
}

test.describe('RTL horizontal roving @cross-browser', () => {
  test('GhostTabs mirrors arrows and selects with focus in RTL', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(`${playground.url}/examples.html?id=tabs/basic`)
      const profile = page.getByRole('tab', { name: 'Profile' })
      const billing = page.getByRole('tab', { name: 'Billing' })
      const security = page.getByRole('tab', { name: 'Security' })
      await expect(profile).toBeVisible()
      await setDocumentDir(page, 'rtl')
      await expectRightToLeft([profile, billing, security])

      await profile.focus()
      await page.keyboard.press('ArrowLeft')
      await expect(billing).toBeFocused()
      await expect(billing).toHaveAttribute('aria-selected', 'true')
      await expect(
        page.getByRole('tabpanel', { name: 'Billing' }),
      ).toBeVisible()

      await page.keyboard.press('ArrowLeft')
      await expect(security).toBeFocused()
      await expect(security).toHaveAttribute('aria-selected', 'true')

      await page.keyboard.press('ArrowRight')
      await expect(billing).toBeFocused()
      await expect(billing).toHaveAttribute('aria-selected', 'true')

      await page.keyboard.press('Home')
      await expect(profile).toBeFocused()
      await expect(profile).toHaveAttribute('aria-selected', 'true')
      await page.keyboard.press('End')
      await expect(security).toBeFocused()
      await expect(security).toHaveAttribute('aria-selected', 'true')
    } finally {
      await playground.close()
    }
  })

  test('GhostToggleGroup mirrors arrows in RTL without changing pressed state', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(`${playground.url}/examples.html?id=toggle-group/basic`)
      const compact = page.getByRole('button', { name: 'Compact' })
      const comfortable = page.getByRole('button', { name: 'Comfortable' })
      const spacious = page.getByRole('button', { name: 'Spacious' })
      await expect(comfortable).toHaveAttribute('aria-pressed', 'true')
      await setDocumentDir(page, 'rtl')
      await expectRightToLeft([compact, comfortable, spacious])

      await comfortable.focus()
      await page.keyboard.press('ArrowLeft')
      await expect(spacious).toBeFocused()
      // Toggle groups move focus only; pressing stays an explicit action.
      await expect(spacious).toHaveAttribute('aria-pressed', 'false')
      await expect(comfortable).toHaveAttribute('aria-pressed', 'true')

      await page.keyboard.press('ArrowRight')
      await expect(comfortable).toBeFocused()
      await page.keyboard.press('ArrowRight')
      await expect(compact).toBeFocused()

      await page.keyboard.press('Space')
      await expect(compact).toHaveAttribute('aria-pressed', 'true')
      await expect(comfortable).toHaveAttribute('aria-pressed', 'false')
    } finally {
      await playground.close()
    }
  })

  test('useGhostToolbar mirrors arrows and keeps one Tab stop in RTL', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(`${playground.url}/examples.html?id=toolbar/composable`)
      const toolbar = page.getByTestId('toolbar-composable')
      const all = toolbar.getByRole('button', { name: 'All' })
      const open = toolbar.getByRole('button', { name: 'Open' })
      const closed = toolbar.getByRole('button', { name: 'Closed' })
      await expect(all).toBeVisible()
      await setDocumentDir(page, 'rtl')
      await expectRightToLeft([all, open, closed])

      await all.focus()
      await page.keyboard.press('ArrowLeft')
      await expect(open).toBeFocused()
      await page.keyboard.press('End')
      await expect(closed).toBeFocused()
      await page.keyboard.press('ArrowRight')
      await expect(open).toBeFocused()
      await page.keyboard.press('Home')
      await expect(all).toBeFocused()

      // Roving tabindex: the toolbar is a single Tab stop, so Shift+Tab from
      // inside leaves the toolbar instead of visiting another item.
      await page.keyboard.press('ArrowLeft')
      await expect(open).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await expect(all).not.toBeFocused()
      await expect(open).not.toBeFocused()
      await expect(closed).not.toBeFocused()
    } finally {
      await playground.close()
    }
  })

  test('GhostMenubar mirrors arrows between closed triggers in RTL', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(`${playground.url}/examples.html?id=menubar/basic`)
      const menubar = page.getByRole('menubar')
      const file = menubar.getByRole('menuitem', { name: 'File' })
      const edit = menubar.getByRole('menuitem', { name: 'Edit' })
      await expect(file).toBeVisible()
      await setDocumentDir(page, 'rtl')
      await expectRightToLeft([file, edit])

      await file.focus()
      await page.keyboard.press('ArrowLeft')
      await expect(edit).toBeFocused()
      await expect(edit).toHaveAttribute('aria-expanded', 'false')
      await page.keyboard.press('ArrowRight')
      await expect(file).toBeFocused()
    } finally {
      await playground.close()
    }
  })

  test('GhostRadioGroup native radios move and select in RTL, with the WebKit arrow mapping', async ({
    page,
    browserName,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(`${playground.url}/examples.html?id=radio-group/themed`)
      const compact = page.getByRole('radio', { name: 'Compact' })
      const comfortable = page.getByRole('radio', { name: 'Comfortable' })
      const spacious = page.getByRole('radio', { name: 'Spacious' })
      await expect(comfortable).toBeChecked()
      await setDocumentDir(page, 'rtl')
      await expectRightToLeft([compact, comfortable, spacious])

      // Arrow keys on native radios are handled by the browser, which moves
      // focus and checks together. ArrowDown/ArrowUp mean next/previous in DOM
      // order in every engine and every direction.
      await comfortable.focus()
      await page.keyboard.press('ArrowDown')
      await expect(spacious).toBeFocused()
      await expect(spacious).toBeChecked()
      await page.keyboard.press('ArrowUp')
      await expect(comfortable).toBeFocused()
      await expect(comfortable).toBeChecked()

      // Horizontal arrows: Chromium and Firefox mirror them in RTL (ArrowLeft
      // is visually "next"); WebKit does not, so ArrowRight always means next
      // in DOM order. GhostRadioGroup is native-only by design (see the radio
      // group spec), so this engine difference is documented, not patched.
      const mirrored = browserName !== 'webkit'
      await page.keyboard.press('ArrowLeft')
      const afterLeft = mirrored ? spacious : compact
      await expect(afterLeft).toBeFocused()
      await expect(afterLeft).toBeChecked()
      await expect(comfortable).not.toBeChecked()

      await page.keyboard.press('ArrowRight')
      await expect(comfortable).toBeFocused()
      await expect(comfortable).toBeChecked()
    } finally {
      await playground.close()
    }
  })
})

/** Every way the page around a composite can become right-to-left. */
const RTL_SOURCES = {
  'dir="rtl" on an ancestor': () => {
    document.body.dir = 'rtl'
  },
  'CSS direction with no dir attribute': () => {
    document.body.style.direction = 'rtl'
  },
  'dir="auto" that resolves to RTL': () => {
    document.body.dir = 'auto'
    // U+200F, the right-to-left mark: the first strong character decides.
    document.body.prepend('\u200f')
  },
} as const

/** One-row composites in `text-direction.html`, by test id suffix. */
const ROW_COMPOSITES = {
  roving: 'button',
  tabs: '[role="tab"]',
  'segmented-control': 'button',
  'toggle-group': 'button',
  toolbar: 'button',
  listbox: '[role="option"]',
  calendar: '[data-ghost-calendar-date]',
} as const

/**
 * Components whose explicit direction is an option or a prop that renders no
 * attribute: their layout keeps following the page.
 */
const UNRENDERED_DIR = new Set([
  'roving',
  'tabs',
  'segmented-control',
  'toggle-group',
  'toolbar',
])

/** Horizontal center of the focused element, which must be in `composite`. */
async function focusedCenter(composite: Locator): Promise<number> {
  const focused = composite.locator(':focus')
  await expect(focused).toHaveCount(1)
  const box = await focused.boundingBox()
  if (!box) throw new Error('The focused item is not rendered')
  return box.x + box.width / 2
}

/** Focuses an item with an enabled neighbor on each side. */
async function focusMiddleItem(
  composite: Locator,
  itemSelector: string,
): Promise<void> {
  const items = composite.locator(itemSelector)
  // The calendar opens on a Wednesday; the other rows hold three items.
  const selected = composite.locator('[aria-current="date"]')
  await ((await selected.count()) > 0 ? selected.first() : items.nth(1)).focus()
}

/** The thumb is centered `fraction` of the way from the slider's left edge. */
async function expectThumbAt(slider: Locator, fraction: number): Promise<void> {
  await expect
    .poll(async () => {
      const root = await slider.boundingBox()
      const thumb = await slider.getByRole('slider').boundingBox()
      if (!root || !thumb) return Number.NaN
      return (thumb.x + thumb.width / 2 - root.x) / root.width
    })
    .toBeCloseTo(fraction, 2)
}

test.describe('Arrow keys follow the computed direction @cross-browser', () => {
  let playground: Awaited<ReturnType<typeof startStaticServer>>

  test.beforeAll(async () => {
    playground = await startStaticServer('apps/playground/dist')
  })

  test.afterAll(async () => {
    await playground.close()
  })

  test('a config provider never reverses keys against the page', async ({
    page,
  }) => {
    await page.goto(`${playground.url}/text-direction.html?provider=rtl`)
    await expect(page.getByTestId('explicit-tree')).toBeVisible()

    for (const [name, itemSelector] of Object.entries(ROW_COMPOSITES)) {
      await test.step(name, async () => {
        const composite = page.getByTestId(`inherited-${name}`)
        await expect(composite).toHaveCSS('direction', 'ltr')
        await focusMiddleItem(composite, itemSelector)
        const middle = await focusedCenter(composite)
        await page.keyboard.press('ArrowRight')
        expect(await focusedCenter(composite)).toBeGreaterThan(middle)
      })
    }

    const slider = page.getByRole('slider', { name: 'inherited slider' })
    await slider.focus()
    await page.keyboard.press('ArrowRight')
    await expect(slider).toHaveAttribute('aria-valuenow', '51')
    await expectThumbAt(page.getByTestId('inherited-slider'), 0.51)
  })

  for (const [source, makeRtl] of Object.entries(RTL_SOURCES)) {
    test(`one-row composites move in rendered order: ${source}`, async ({
      page,
    }) => {
      await page.goto(`${playground.url}/text-direction.html`)
      await expect(page.getByTestId('explicit-tree')).toBeVisible()
      await page.evaluate(makeRtl)

      for (const [name, itemSelector] of Object.entries(ROW_COMPOSITES)) {
        await test.step(`${name} inherits RTL`, async () => {
          const composite = page.getByTestId(`inherited-${name}`)
          await expect(composite).toHaveCSS('direction', 'rtl')
          await focusMiddleItem(composite, itemSelector)
          const middle = await focusedCenter(composite)
          await page.keyboard.press('ArrowRight')
          expect(await focusedCenter(composite)).toBeGreaterThan(middle)
          await page.keyboard.press('ArrowLeft')
          expect(await focusedCenter(composite)).toBeCloseTo(middle, 0)
          await page.keyboard.press('ArrowLeft')
          expect(await focusedCenter(composite)).toBeLessThan(middle)
        })

        await test.step(`${name} asked for LTR`, async () => {
          const composite = page.getByTestId(`explicit-${name}`)
          const layoutIsRtl = UNRENDERED_DIR.has(name)
          await expect(composite).toHaveCSS(
            'direction',
            layoutIsRtl ? 'rtl' : 'ltr',
          )
          await focusMiddleItem(composite, itemSelector)
          const middle = await focusedCenter(composite)
          // LTR keys: ArrowRight is the next item in DOM order. That is on
          // the right, unless the unrendered option left an RTL layout.
          await page.keyboard.press('ArrowRight')
          const next = await focusedCenter(composite)
          expect(Math.sign(next - middle)).toBe(layoutIsRtl ? -1 : 1)
          await page.keyboard.press('ArrowLeft')
          expect(await focusedCenter(composite)).toBeCloseTo(middle, 0)
        })
      }
    })

    test(`GhostSlider keys, value and thumb agree: ${source}`, async ({
      page,
    }) => {
      await page.goto(`${playground.url}/text-direction.html`)
      const inherited = page.getByRole('slider', { name: 'inherited slider' })
      await expect(inherited).toBeVisible()
      await page.evaluate(makeRtl)

      await inherited.focus()
      await page.keyboard.press('ArrowLeft')
      await expect(inherited).toHaveAttribute('aria-valuenow', '51')
      await expectThumbAt(page.getByTestId('inherited-slider'), 0.49)
      await page.keyboard.press('ArrowRight')
      await expect(inherited).toHaveAttribute('aria-valuenow', '50')

      // A press near the left end is near the maximum in RTL.
      const box = await page.getByTestId('inherited-slider').boundingBox()
      if (!box) throw new Error('The slider is not rendered')
      await page.mouse.click(box.x + box.width * 0.1, box.y + box.height / 2)
      await expect
        .poll(async () => Number(await inherited.getAttribute('aria-valuenow')))
        .toBeGreaterThan(80)

      const explicit = page.getByRole('slider', { name: 'explicit slider' })
      await explicit.focus()
      await page.keyboard.press('ArrowRight')
      await expect(explicit).toHaveAttribute('aria-valuenow', '51')
      await expectThumbAt(page.getByTestId('explicit-slider'), 0.51)
    })

    test(`GhostTree keys and data-dir agree: ${source}`, async ({ page }) => {
      await page.goto(`${playground.url}/text-direction.html`)
      const inherited = page.getByTestId('inherited-tree')
      await expect(inherited).toHaveAttribute('data-dir', 'ltr')
      await page.evaluate(makeRtl)

      const folder = inherited.getByRole('treeitem', { name: 'Folder' })
      const file = inherited.getByRole('treeitem', { name: 'File' })
      await folder.focus()
      await page.keyboard.press('ArrowLeft')
      await expect(folder).toHaveAttribute('aria-expanded', 'true')
      await expect(inherited).toHaveAttribute('data-dir', 'rtl')
      await page.keyboard.press('ArrowLeft')
      await expect(file).toBeFocused()
      await page.keyboard.press('ArrowRight')
      await expect(folder).toBeFocused()
      await page.keyboard.press('ArrowRight')
      await expect(folder).toHaveAttribute('aria-expanded', 'false')

      const explicit = page.getByTestId('explicit-tree')
      const explicitFolder = explicit.getByRole('treeitem', { name: 'Folder' })
      await explicitFolder.focus()
      await page.keyboard.press('ArrowRight')
      await expect(explicitFolder).toHaveAttribute('aria-expanded', 'true')
      await expect(explicit).toHaveAttribute('data-dir', 'ltr')
    })
  }
})
