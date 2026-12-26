import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { axeScan, expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { addFocusSentinels, pressSequence } from '../support/keyboard'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostColorPicker evidence (docs/components/color-picker-spec.md, "Test
 * plan"). Native radios and form data, focus between the field and the portaled
 * content, and real pointers depend on the browser. Vitest covers the color
 * math and the value rules.
 */

const EXAMPLES = [
  'color-picker/brand-color',
  'color-picker/inline',
  'color-picker/opacity',
  'color-picker/save-on-change',
  'color-picker/headless',
] as const satisfies readonly GhostExampleId[]

const load = (page: Page, url: string, id: GhostExampleId) =>
  waitForExamplePreview(page, url, id)
const fieldIn = (preview: Locator | Page, name: string) =>
  preview.getByRole('combobox', { name, exact: true })
const popupOf = (page: Page) => page.locator('.ghost-color-picker-content')
const panelOf = (page: Page) => page.locator('.ghost-color-picker-panel')
const slider = (page: Page, name: string) =>
  panelOf(page).getByRole('slider', { name, exact: true })
const swatch = (page: Page, name: string) =>
  panelOf(page).getByRole('radio', { name, exact: true })
const hexOf = (page: Page) =>
  panelOf(page).getByRole('textbox', { name: 'Hex color' })
const areaOf = (page: Page) => panelOf(page).locator('[data-part="area"]')
const errorOf = (page: Page) => panelOf(page).locator('[data-part="error"]')

/** A point of the area, from 0 to 1 in both directions. */
async function areaPoint(page: Page, x: number, y: number) {
  const box = await areaOf(page).boundingBox()
  if (!box) throw new Error('The area has no box')
  return { x: box.x + x * box.width, y: box.y + y * box.height }
}

test.describe('GhostColorPicker @component:GhostColorPicker', () => {
  test('sets a color with the keyboard alone, and submits it @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await load(page, playgroundUrl, 'color-picker/brand-color')
    const field = fieldIn(preview, 'Brand color')
    const save = preview.getByRole('button', { name: 'Save' })
    await expect(field).toHaveText('No color')
    // Required: the browser refuses and sends the user to the field.
    await save.click()
    await expect(field).toBeFocused()
    await expect(field).toHaveAttribute('aria-invalid', 'true')

    await page.keyboard.press('Enter')
    await expect(
      page.getByRole('dialog', { name: 'Brand color' }),
    ).toBeVisible()
    await expect(swatch(page, 'Cobalt')).toBeFocused()
    // Every channel without the area, which is not a stop.
    await page.keyboard.press('Tab')
    await expect(slider(page, 'Hue')).toBeFocused()
    await pressSequence(page, ['PageUp', 'PageUp', 'ArrowRight', 'Tab'])
    await expect(slider(page, 'Saturation')).toBeFocused()
    await pressSequence(page, ['PageDown', 'Tab'])
    await expect(slider(page, 'Brightness')).toBeFocused()
    await pressSequence(page, ['PageDown', 'PageDown', 'Tab'])
    await expect(hexOf(page)).toBeFocused()
    await expect(hexOf(page)).toHaveValue('#a4cc14')
    await expect(field).toHaveText('#a4cc14')

    await page.keyboard.press('Shift+Tab')
    await expect(slider(page, 'Brightness')).toBeFocused()
    // Past the last control the page goes on, and the content stays open.
    await pressSequence(page, ['Tab', 'Tab'])
    await expect(save).toBeFocused()
    await expect(popupOf(page)).toBeVisible()
    await page.keyboard.press('Shift+Tab')
    await expect(hexOf(page)).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(field).toBeFocused()
    await pressSequence(page, ['Tab', 'Enter'])
    await expect(preview.getByRole('status')).toHaveText('Saved: #a4cc14')
  })

  test('every documented key opens and closes the field @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await load(page, playgroundUrl, 'color-picker/opacity')
    const field = fieldIn(preview, 'Shade over the photo')
    await field.focus()
    for (const key of ['Enter', 'Space', 'ArrowDown', 'ArrowUp']) {
      await page.keyboard.press(key)
      await expect(slider(page, 'Hue')).toBeFocused()
      await expect(field).toHaveAttribute('aria-expanded', 'true')
      await page.keyboard.press('Escape')
      await expect(popupOf(page)).toHaveCount(0)
      await expect(field).toBeFocused()
    }
    for (const key of ['Enter', 'Space']) {
      await page.keyboard.press(key)
      await expect(slider(page, 'Hue')).toBeFocused()
      await field.focus()
      await page.keyboard.press(key)
      await expect(popupOf(page)).toHaveCount(0)
      await expect(field).toBeFocused()
    }
    await expect(field).toHaveText('#0f172a99')
  })

  test('the swatches are native radios that keep the field open @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await load(page, playgroundUrl, 'color-picker/brand-color')
    const field = fieldIn(preview, 'Brand color')
    await field.click()
    await expect(swatch(page, 'Cobalt')).toBeFocused()
    await expect(swatch(page, 'Cobalt')).not.toBeChecked()
    await page.keyboard.press('Space')
    await expect(swatch(page, 'Cobalt')).toBeChecked()
    await expect(field).toHaveText('Cobalt')
    await page.keyboard.press('ArrowDown')
    await expect(swatch(page, 'Lagoon')).toBeChecked()
    await page.keyboard.press('ArrowRight')
    await expect(swatch(page, 'Fern')).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowLeft')
    await expect(swatch(page, 'Cobalt')).toBeChecked()

    await swatch(page, 'Iris').click()
    await expect(popupOf(page)).toBeVisible()
    await expect(field).toHaveText('Iris')
    await expect(hexOf(page)).toHaveValue('#6d28d9')
    // No swatch stays checked for a color between them.
    await slider(page, 'Hue').press('ArrowRight')
    await expect(
      panelOf(page).getByRole('radio', { checked: true }),
    ).toHaveCount(0)

    // Opening goes to the checked swatch.
    await swatch(page, 'Amber').click()
    await page.keyboard.press('Escape')
    await expect(field).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(swatch(page, 'Amber')).toBeFocused()
  })

  test('the sliders have the keys of GhostSlider in both directions @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await load(page, playgroundUrl, 'color-picker/inline')
    const hue = slider(page, 'Hue')
    await hue.focus()
    const valueAfter = async (key: string) => {
      await page.keyboard.press(key)
      return Number(await hue.getAttribute('aria-valuenow'))
    }
    expect(await valueAfter('Home')).toBe(0)
    expect(await valueAfter('ArrowRight')).toBe(1)
    expect(await valueAfter('PageUp')).toBeGreaterThan(30)
    expect(await valueAfter('PageDown')).toBe(1)
    expect(await valueAfter('ArrowLeft')).toBe(0)
    expect(await valueAfter('End')).toBe(359)
    await expect(hue).toHaveAttribute('aria-valuetext', '359\u00b0')

    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    await expect(panelOf(page)).toHaveAttribute('data-dir', 'rtl')
    expect(await valueAfter('ArrowRight')).toBe(358)
    expect(await valueAfter('ArrowLeft')).toBe(359)
    // The start of the area is on the right then.
    const start = await areaPoint(page, 0.98, 0.02)
    await page.mouse.click(start.x, start.y)
    expect(
      Number(await slider(page, 'Saturation').getAttribute('aria-valuenow')),
    ).toBeLessThan(5)
    expect(
      Number(await slider(page, 'Brightness').getAttribute('aria-valuenow')),
    ).toBeGreaterThan(95)
    const thumb = await panelOf(page)
      .locator('[data-part="area-thumb"]')
      .boundingBox()
    if (!thumb) throw new Error('The thumb has no box')
    expect(Math.abs(thumb.x + thumb.width / 2 - start.x)).toBeLessThan(4)
    expect(Math.abs(thumb.y + thumb.height / 2 - start.y)).toBeLessThan(4)
  })

  test('invalid text never reaches the value, and Escape takes an edit back @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await load(page, playgroundUrl, 'color-picker/brand-color')
    const field = fieldIn(preview, 'Brand color')
    const status = preview.getByRole('status')
    await field.click()
    await hexOf(page).fill('FFF')
    await page.keyboard.press('Enter')
    await expect(hexOf(page)).toHaveValue('#ffffff')
    await expect(field).toHaveText('#ffffff')

    await hexOf(page).fill('#12')
    await page.keyboard.press('Enter')
    await expect(hexOf(page)).toHaveValue('#12')
    await expect(errorOf(page)).toHaveText(
      'Enter a hex color, such as #1d4ed8.',
    )
    await expect(hexOf(page)).toHaveAccessibleDescription(
      'Enter a hex color, such as #1d4ed8.',
    )
    await expect(field).toHaveText('#ffffff')
    await page.keyboard.press('Escape')
    await expect(hexOf(page)).toHaveValue('#ffffff')
    await expect(errorOf(page)).toHaveText('')
    await expect(popupOf(page)).toBeVisible()

    await hexOf(page).fill('#12')
    await page.keyboard.press('Tab')
    await expect(hexOf(page)).toHaveValue('#ffffff')
    await hexOf(page).fill('')
    await page.keyboard.press('Tab')
    await expect(field).toHaveText('No color')
    await expect(status).toHaveText('')

    // A press outside takes over a valid text before it closes.
    await hexOf(page).fill('#0A0')
    await page.mouse.click(2, 2)
    await expect(popupOf(page)).toHaveCount(0)
    await expect(field).toHaveText('#00aa00')
  })

  test('a press on another control closes the field and keeps its focus @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await load(page, playgroundUrl, 'color-picker/brand-color')
    const field = fieldIn(preview, 'Brand color')
    const { before } = await addFocusSentinels(page)
    // Safari does not focus a pressed button.
    await before.evaluate((button) => {
      const input = document.createElement('input')
      input.setAttribute('aria-label', 'Next field')
      button.before(input)
    })
    await field.click()
    await expect(swatch(page, 'Cobalt')).toBeFocused()
    const next = page.getByRole('textbox', { name: 'Next field' })
    await next.click()
    await expect(popupOf(page)).toHaveCount(0)
    await page.waitForTimeout(100)
    await expect(next).toBeFocused()
  })

  test('a drag on the area sets the color, and Escape takes it back @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await load(
      page,
      playgroundUrl,
      'color-picker/save-on-change',
    )
    const field = fieldIn(preview, 'Color of the Urgent label')
    await field.click()
    await expect(slider(page, 'Hue')).toBeFocused()
    const [first, second, outside] = [
      await areaPoint(page, 0.5, 0.5),
      await areaPoint(page, 0.75, 0.25),
      await areaPoint(page, 1.5, -0.5),
    ]
    await page.mouse.move(first.x, first.y)
    await page.mouse.down()
    await page.mouse.move(second.x, second.y)
    await expect(field).not.toHaveText('#be123c')
    await page.keyboard.press('Escape')
    await expect(field).toHaveText('#be123c')
    await page.mouse.move(first.x, first.y)
    await page.mouse.up()
    await expect(field).toHaveText('#be123c')
    await expect(popupOf(page)).toBeVisible()

    // The pointer can leave the area.
    await page.mouse.move(first.x, first.y)
    await page.mouse.down()
    await page.mouse.move(outside.x, outside.y, { steps: 4 })
    await page.mouse.up()
    await expect(slider(page, 'Saturation')).toHaveAttribute(
      'aria-valuenow',
      '100',
    )
    await expect(slider(page, 'Brightness')).toHaveAttribute(
      'aria-valuenow',
      '100',
    )
    const chosen = await field.textContent()
    await page.keyboard.press('Escape')
    await expect(popupOf(page)).toHaveCount(0)
    await expect(field).toHaveText(chosen ?? '')
    // The app saved once, after the last change.
    await expect(preview.getByText('requests sent: 1')).toBeVisible()
  })

  test('an inline picker submits and resets as one field @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await load(page, playgroundUrl, 'color-picker/inline')
    // A form around the panel, as an app would have.
    await panelOf(page).evaluate((panel) => {
      const form = document.createElement('form')
      form.id = 'around'
      panel.replaceWith(form)
      form.append(panel)
    })
    const entries = () =>
      page
        .locator('#around')
        .evaluate((form) => [
          ...new FormData(form as HTMLFormElement).entries(),
        ])
    expect(await entries()).toEqual([])
    await swatch(page, 'Amber').click()
    await expect(hexOf(page)).toHaveValue('#b45309')
    expect(await entries()).toEqual([])
    await page.locator('#around').evaluate((form) => {
      ;(form as HTMLFormElement).reset()
    })
    // The picker has no default color, so nothing else may stay behind.
    await expect(hexOf(page)).toHaveValue('')
    await expect(
      panelOf(page).getByRole('radio', { checked: true }),
    ).toHaveCount(0)
  })

  test.describe('touch', () => {
    test.use({ hasTouch: true, viewport: { width: 320, height: 740 } })

    test('a cancelled touch restores the color, and everything fits', async ({
      page,
      playgroundUrl,
    }) => {
      const preview = await load(
        page,
        playgroundUrl,
        'color-picker/save-on-change',
      )
      const field = fieldIn(preview, 'Color of the Urgent label')
      await field.tap()
      await expect(popupOf(page)).toBeVisible()
      const box = await popupOf(page).boundingBox()
      if (!box) throw new Error('The content has no box')
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(320)
      expect(
        await popupOf(page).evaluate(
          (element) => element.scrollWidth - element.clientWidth,
        ),
      ).toBe(0)

      const client = await page.context().newCDPSession(page)
      const touch = async (
        type: 'touchStart' | 'touchMove' | 'touchCancel',
        x = 0,
        y = 0,
      ) => {
        await client.send('Input.dispatchTouchEvent', {
          type,
          touchPoints:
            type === 'touchCancel' ? [] : [await areaPoint(page, x, y)],
        })
      }
      await touch('touchStart', 0.3, 0.3)
      await touch('touchMove', 0.6, 0.8)
      await expect(field).not.toHaveText('#be123c')
      await touch('touchCancel')
      await expect(field).toHaveText('#be123c')
    })
  })

  test('forced colors keep the colors and use system borders', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await load(page, playgroundUrl, 'color-picker/inline')
    const styles = await panelOf(page).evaluate((panel) => {
      const of = (selector: string, pseudo?: string) => {
        const element = panel.querySelector(selector)
        if (!element) throw new Error(`${selector} is not rendered`)
        return getComputedStyle(element, pseudo)
      }
      const probe = document.createElement('i')
      probe.style.color = 'CanvasText'
      panel.append(probe)
      const system = getComputedStyle(probe).color
      return {
        system,
        borders: [
          '[data-part="area"]',
          '[data-part="hue"] [data-part="track"]',
          '.ghost-color-swatch',
        ].map((selector) => of(selector).borderTopColor),
        area: of('[data-part="area"]').backgroundImage,
        hue: of('[data-part="hue"] [data-part="track"]').backgroundImage,
        swatch: of('.ghost-color-swatch', '::before').backgroundColor,
      }
    })
    expect(styles.borders).toEqual([
      styles.system,
      styles.system,
      styles.system,
    ])
    expect(styles.area).toContain('gradient')
    expect(styles.hue).toContain('gradient')
    expect(styles.swatch).toBe('rgb(15, 118, 110)')
  })

  test('every example passes axe in light and dark, closed and open', async ({
    page,
    playgroundUrl,
  }) => {
    for (const id of EXAMPLES)
      for (const mode of ['light', 'dark'] as const)
        await axeScan(page, playgroundUrl, id, { mode })

    // Scoped, because the page-level landmark rule reports any portaled popup.
    for (const [id, name] of [
      ['color-picker/brand-color', 'Brand color'],
      ['color-picker/opacity', 'Shade over the photo'],
      ['color-picker/headless', 'Paint'],
    ] as const) {
      const preview = await load(page, playgroundUrl, id)
      await fieldIn(preview, name).click()
      await hexOf(page).fill('#12')
      await page.keyboard.press('Enter')
      await expect(errorOf(page)).not.toHaveText('')
      await expectNoAxeViolations(page, {
        include: ['.ghost-color-picker-trigger', '.ghost-color-picker-content'],
      })
    }
  })
})
