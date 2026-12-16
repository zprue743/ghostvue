import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Default expand mark on the themed data table's expand button (data table
 * spec, "Default expand mark amendment", acceptance cases 2-7 and 9). The
 * mark is a pseudo-element, so these read its computed style.
 */

interface MarkStyle {
  content: string
  width: string
  height: string
  background: string
  rotate: string
  transitionDuration: string
  forcedColorAdjust: string
  color: string
  iconSize: string
}

function mark(button: Locator): Promise<MarkStyle> {
  return button.evaluate((node) => {
    const after = getComputedStyle(node, '::after')
    const own = getComputedStyle(node)
    const probe = document.createElement('span')
    probe.style.cssText =
      'position:absolute;inline-size:var(--ghost-action-icon-size)'
    node.append(probe)
    const iconSize = getComputedStyle(probe).width
    probe.remove()
    return {
      content: after.content,
      width: after.width,
      height: after.height,
      background: after.backgroundColor,
      rotate: after.rotate,
      transitionDuration: after.transitionDuration,
      forcedColorAdjust: after.forcedColorAdjust,
      color: own.color,
      iconSize,
    }
  })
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

async function openInvoices(page: Page, playgroundUrl: string) {
  await page.goto(
    `${playgroundUrl}/examples.html?id=data-table/themed-invoices`,
  )
  const table = page.getByRole('table', { name: 'Invoices' })
  await expect(table).toBeVisible()
  return table
}

test.describe('Themed GhostDataTablePreset expand mark @component:GhostDataTablePreset', () => {
  test('hides the glyph and paints a currentColor chevron that turns with aria-expanded', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const table = await openInvoices(page, playgroundUrl)
    const expanded = table.getByRole('button', {
      name: 'Show details for INV-1047',
    })
    await expect(expanded).toHaveAttribute('aria-expanded', 'true')
    const collapsed = table.getByRole('button', {
      name: 'Show details for INV-1046',
    })
    await expect(collapsed).toHaveAttribute('aria-expanded', 'false')

    for (const button of [expanded, collapsed]) {
      await expect(
        button.locator(':scope > [data-part="expand-glyph"]'),
      ).toBeHidden()
      const style = await mark(button)
      expect(style.content).toBe('""')
      expect(style.width).toBe(style.iconSize)
      expect(style.height).toBe(style.iconSize)
      expect(style.background).toBe(style.color)
    }
    expect((await mark(expanded)).rotate).toBe('0deg')
    expect((await mark(collapsed)).rotate).toBe('-90deg')

    await collapsed.click()
    await expect(collapsed).toHaveAttribute('aria-expanded', 'true')
    expect((await mark(collapsed)).rotate).toBe('0deg')
    await collapsed.press('Enter')
    await expect(collapsed).toHaveAttribute('aria-expanded', 'false')
    expect((await mark(collapsed)).rotate).toBe('-90deg')
    await collapsed.press('Space')
    await expect(collapsed).toHaveAttribute('aria-expanded', 'true')
    expect((await mark(collapsed)).rotate).toBe('0deg')

    // The name stays `rowExpansionLabel(rowId)` in both states.
    await expect(collapsed).toHaveAccessibleName('Show details for INV-1046')
    await collapsed.press('Space')
    await expect(collapsed).toHaveAccessibleName('Show details for INV-1046')
    await expectNoAxeViolations(page, { include: ['.ghost-data-table'] })

    // Right to left: collapsed points to the other inline end, expanded down.
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    expect((await mark(collapsed)).rotate).toBe('90deg')
    expect((await mark(expanded)).rotate).toBe('0deg')
    // An `ltr` island inside the `rtl` page points to its own inline end.
    await table.evaluate((node) => {
      node.setAttribute('dir', 'ltr')
    })
    expect((await mark(collapsed)).rotate).toBe('-90deg')

    // The nearest `dir` wins: an `rtl` table inside that `ltr` island inside
    // the `rtl` page points left again, and expanded still points down.
    await table.evaluate((node) => {
      const island = node.parentElement
      if (!island) throw new Error('Expected the table to have a parent')
      island.setAttribute('dir', 'ltr')
      node.setAttribute('dir', 'rtl')
    })
    expect((await mark(collapsed)).rotate).toBe('90deg')
    expect((await mark(expanded)).rotate).toBe('0deg')
    // A `dir` on the button itself is the nearest of all.
    await collapsed.evaluate((node) => {
      node.setAttribute('dir', 'ltr')
    })
    expect((await mark(collapsed)).rotate).toBe('-90deg')
  })

  test('leaves a headless preset glyph visible and unmarked', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(
      `${playgroundUrl}/examples.html?id=data-table/preset-invoices`,
    )
    const button = page.getByRole('button', { name: 'Show details for inv-1' })
    await expect(button).toBeVisible()
    await expect(
      button.locator(':scope > [data-part="expand-glyph"]'),
    ).toBeVisible()
    expect((await mark(button)).content).toBe('none')
  })

  test('changes the mark at once with reduced motion', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const table = await openInvoices(page, playgroundUrl)
    const button = table.getByRole('button', {
      name: 'Show details for INV-1046',
    })
    expect((await mark(button)).transitionDuration).not.toBe('0s')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    expect((await mark(button)).transitionDuration).toBe('0s')
  })

  test('paints ButtonText in selected and unselected rows and GrayText when disabled', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
    const table = await openInvoices(page, playgroundUrl)
    const buttonText = await systemColor(page, 'ButtonText')
    const grayText = await systemColor(page, 'GrayText')

    // INV-1047 is selected on load; INV-1046 is not.
    await expect(
      table.locator('tr[data-selected="true"]', { hasText: 'INV-1047' }),
    ).toHaveCount(1)
    for (const id of ['INV-1047', 'INV-1046']) {
      const style = await mark(
        table.getByRole('button', { name: `Show details for ${id}` }),
      )
      expect(style.content, id).toBe('""')
      expect(style.forcedColorAdjust, id).toBe('none')
      expect(style.background, id).toBe(buttonText)
    }

    // A disabled table disables every expand button.
    const button = table.getByRole('button', {
      name: 'Show details for INV-1046',
    })
    await button.evaluate((node) => {
      ;(node as HTMLButtonElement).disabled = true
    })
    expect((await mark(button)).background).toBe(grayText)
  })

  test('yields to direct expand-indicator artwork and needs the expand-button hook', async ({
    page,
    playgroundUrl,
  }) => {
    const table = await openInvoices(page, playgroundUrl)
    const button = table.getByRole('button', {
      name: 'Show details for INV-1046',
    })
    // A manual composition: the button carries only the root's props and
    // the `expand-button` hook, with consumer artwork as its child.
    await button.evaluate((node) => {
      node.replaceChildren()
      const wrapper = document.createElement('span')
      const nested = document.createElement('span')
      nested.dataset['part'] = 'expand-indicator'
      wrapper.append(nested)
      node.append(wrapper)
    })
    expect((await mark(button)).content).toBe('""')

    await button.evaluate((node) => {
      const direct = document.createElement('span')
      direct.dataset['part'] = 'expand-indicator'
      direct.setAttribute('aria-hidden', 'true')
      node.append(direct)
    })
    expect((await mark(button)).content).toBe('none')

    const other = table.getByRole('button', {
      name: 'Show details for INV-1045',
    })
    expect((await mark(other)).content).toBe('""')
    await other.evaluate((node) => {
      node.removeAttribute('data-part')
    })
    expect((await mark(other)).content).toBe('none')
  })

  test('renders opted-in #expandIndicator artwork in place of the mark', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(
      `${playgroundUrl}/examples.html?id=data-table/expand-indicator`,
    )
    const table = page.getByRole('table', { name: 'Deployments' })
    await expect(table).toBeVisible()
    const button = table.getByRole('button', {
      name: 'Show details for DEP-412',
    })
    await expect(button).toHaveAttribute('aria-expanded', 'false')

    const indicator = button.locator(':scope > [data-part="expand-indicator"]')
    await expect(indicator).toHaveCount(1)
    await expect(indicator).toHaveAttribute('aria-hidden', 'true')
    await expect(button.locator('[data-part="expand-glyph"]')).toHaveCount(0)
    await expect(indicator.locator('path')).toHaveCount(2)
    expect((await mark(button)).content).toBe('none')

    await button.click()
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    // The slot gets `expanded`: the plus loses its vertical stroke.
    await expect(indicator.locator('path')).toHaveCount(1)
    await expect(button).toHaveAccessibleName('Show details for DEP-412')
    await expectNoAxeViolations(page, { include: ['.ghost-data-table'] })
  })
})
