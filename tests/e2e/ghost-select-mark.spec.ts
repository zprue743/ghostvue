import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Default open mark on the themed select trigger (select spec, "Default open
 * mark amendment", acceptance cases 1-7). The mark is a pseudo-element, so
 * these read its computed style and infer its box from the value part, which
 * takes all free space up to the mark.
 */

interface MarkStyle {
  content: string
  width: string
  height: string
  background: string
  forcedColorAdjust: string
  color: string
  iconSize: string
  /** Space between the value part and the trigger's inline-end content edge. */
  endSpace: number
  /** Space between the trigger's inline-start content edge and the value. */
  startSpace: number
  gap: number
}

function mark(trigger: Locator): Promise<MarkStyle> {
  return trigger.evaluate((node) => {
    const after = getComputedStyle(node, '::after')
    const own = getComputedStyle(node)
    // Resolve the token to pixels in the trigger's own font context.
    const probe = document.createElement('span')
    probe.style.cssText =
      'position:absolute;inline-size:var(--ghost-action-icon-size)'
    node.append(probe)
    const iconSize = getComputedStyle(probe).width
    probe.remove()

    const box = node.getBoundingClientRect()
    const contentLeft =
      box.left + parseFloat(own.borderLeftWidth) + parseFloat(own.paddingLeft)
    const contentRight =
      box.right -
      parseFloat(own.borderRightWidth) -
      parseFloat(own.paddingRight)
    const value = node.querySelector(':scope > [data-part="value"]')
    const valueBox = value?.getBoundingClientRect()
    const rtl = own.direction === 'rtl'
    const leftSpace = valueBox ? valueBox.left - contentLeft : Number.NaN
    const rightSpace = valueBox ? contentRight - valueBox.right : Number.NaN
    return {
      content: after.content,
      width: after.width,
      height: after.height,
      background: after.backgroundColor,
      forcedColorAdjust: after.forcedColorAdjust,
      color: own.color,
      iconSize,
      endSpace: rtl ? leftSpace : rightSpace,
      startSpace: rtl ? rightSpace : leftSpace,
      gap: parseFloat(own.columnGap),
    }
  })
}

function expectPaintedAtInlineEnd(style: MarkStyle, name: string): void {
  expect(style.content, name).toBe('""')
  expect(style.width, name).toBe(style.iconSize)
  expect(style.height, name).toBe(style.iconSize)
  expect(style.background, name).toBe(style.color)
  // The value starts at the inline-start edge and ends one gap before the
  // mark, which fills the rest of the row up to the inline-end edge.
  expect(style.startSpace, name).toBeCloseTo(0, 0)
  expect(
    Math.abs(style.endSpace - (parseFloat(style.iconSize) + style.gap)),
    name,
  ).toBeLessThan(0.5)
}

async function systemColor(page: Page, name: string): Promise<string> {
  return page.evaluate((color) => {
    const probe = document.createElement('span')
    probe.style.cssText = `forced-color-adjust:none;background-color:${color}`
    document.body.append(probe)
    const value = getComputedStyle(probe).backgroundColor
    probe.remove()
    return value
  }, name)
}

async function openExample(page: Page, playgroundUrl: string, id: string) {
  await page.goto(`${playgroundUrl}/examples.html?id=${id}`)
  await expect(page.locator('.ghost-select-trigger').first()).toBeVisible()
}

test.describe('Themed GhostSelect open mark @component:GhostSelect', () => {
  test('paints a currentColor chevron at the inline end in every size and density', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(new URL('/control-sizes.html', playgroundUrl).href)
    const triggers = page.locator('[data-control="select-trigger"]')
    await expect(triggers).toHaveCount(9)
    for (const trigger of await triggers.all()) {
      const name = (await trigger.getAttribute('aria-label')) ?? ''
      expectPaintedAtInlineEnd(await mark(trigger), name)
    }
  })

  test('moves the chevron to the left in RTL', async ({
    page,
    playgroundUrl,
  }) => {
    await openExample(page, playgroundUrl, 'select/themed')
    const trigger = page.getByRole('combobox', { name: 'Sort by' })
    expectPaintedAtInlineEnd(await mark(trigger), 'ltr')

    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    const rtl = await mark(trigger)
    expectPaintedAtInlineEnd(rtl, 'rtl')
    // Inline end is the left edge: the value sits to the mark's right.
    const box = await trigger.boundingBox()
    const value = await trigger.locator('[data-part="value"]').boundingBox()
    if (!box || !value) throw new Error('Expected trigger and value boxes')
    expect(value.x - box.x).toBeGreaterThan(parseFloat(rtl.iconSize))
  })

  test('keeps the name and passes axe with the list closed and open', async ({
    page,
    playgroundUrl,
  }) => {
    await openExample(page, playgroundUrl, 'select/themed')
    const trigger = page.getByRole('combobox', { name: 'Sort by' })
    await expect(trigger).toHaveAccessibleName('Sort by')
    await expectNoAxeViolations(page)

    await trigger.press('Enter')
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(trigger).toHaveAccessibleName('Sort by')
    expect((await mark(trigger)).content).toBe('""')
    // The list portals to <body>, outside the example host's landmark, so
    // scope the open scan to the toolbar and the list. Landmark structure is
    // the page's concern, not the mark's.
    await expectNoAxeViolations(page, {
      include: ['.toolbar', '.ghost-select-content[data-state="open"]'],
    })
  })

  test('keeps the chevron painted in forced colors and grays a disabled trigger', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await openExample(page, playgroundUrl, 'select/themed')
    const buttonText = await systemColor(page, 'ButtonText')
    const grayText = await systemColor(page, 'GrayText')
    const trigger = page.getByRole('combobox', { name: 'Sort by' })

    let style = await mark(trigger)
    expect(style.content).toBe('""')
    expect(style.forcedColorAdjust).toBe('none')
    expect(style.background).toBe(buttonText)

    await trigger.evaluate((node) => {
      ;(node as HTMLButtonElement).disabled = true
    })
    style = await mark(trigger)
    expect(style.background).toBe(grayText)

    await trigger.evaluate((node) => {
      ;(node as HTMLButtonElement).disabled = false
      node.setAttribute('aria-disabled', 'true')
    })
    style = await mark(trigger)
    expect(style.background).toBe(grayText)
  })

  test('shows the pointer cursor until the trigger is disabled', async ({
    page,
    playgroundUrl,
  }) => {
    await openExample(page, playgroundUrl, 'select/themed')
    const trigger = page.getByRole('combobox', { name: 'Sort by' })
    await expect(trigger).toHaveCSS('cursor', 'pointer')
    await trigger.evaluate((node) => {
      ;(node as HTMLButtonElement).disabled = true
    })
    await expect(trigger).toHaveCSS('cursor', 'not-allowed')
  })

  test('yields to direct expand-indicator artwork only', async ({
    page,
    playgroundUrl,
  }) => {
    await openExample(page, playgroundUrl, 'select/billing-preferences')
    const replaced = page.locator('.ghost-select-trigger').first()
    await expect(
      replaced.locator(':scope > [data-part="expand-indicator"]'),
    ).toHaveCount(1)
    expect((await mark(replaced)).content).toBe('none')

    await openExample(page, playgroundUrl, 'select/themed')
    const trigger = page.getByRole('combobox', { name: 'Sort by' })
    await trigger.evaluate((node) => {
      const icon = document.createElement('span')
      icon.dataset['part'] = 'icon'
      icon.setAttribute('aria-hidden', 'true')
      node.prepend(icon)
      const wrapper = document.createElement('span')
      const nested = document.createElement('span')
      nested.dataset['part'] = 'expand-indicator'
      nested.setAttribute('aria-hidden', 'true')
      wrapper.append(nested)
      node.append(wrapper)
    })
    expect((await mark(trigger)).content).toBe('""')

    await trigger.evaluate((node) => {
      const direct = document.createElement('span')
      direct.dataset['part'] = 'expand-indicator'
      direct.setAttribute('aria-hidden', 'true')
      node.append(direct)
    })
    expect((await mark(trigger)).content).toBe('none')
  })

  test('marks the board and query builder triggers and leaves headless triggers bare', async ({
    page,
    playgroundUrl,
  }) => {
    // The fixture puts `.ghost-theme` on <body>; the composites come from
    // headless @ghostvue/vue and carry only the recipe class.
    await page.goto(new URL('/builtin-controls.html', playgroundUrl).href)
    await expect(page.getByTestId('standalone-select-trigger')).toBeVisible()
    const builderField = page
      .getByRole('group', { name: 'Query builder' })
      .locator('[data-part="rule"] [data-part="field"] [role="combobox"]')
    const builderStyle = await mark(builderField)
    expect(builderStyle.content).toBe('""')
    expect(builderStyle.background).toBe(builderStyle.color)

    await page.getByRole('button', { name: 'Move to… Fix login' }).click()
    const position = page
      .getByRole('dialog')
      .getByRole('combobox', { name: 'Position' })
    await expect(position).toBeVisible()
    expect((await mark(position)).content).toBe('""')

    // Without the recipe class a trigger is headless, even under the theme.
    await builderField.evaluate((node) => {
      node.classList.remove('ghost-select-trigger')
    })
    expect((await mark(builderField)).content).toBe('none')
  })
})
