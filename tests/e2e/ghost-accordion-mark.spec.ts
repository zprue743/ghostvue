import type { Locator, Page } from '@playwright/test'

import { AxeBuilder } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Default disclosure mark on the themed accordion trigger (accordion spec,
 * "Default disclosure mark amendment", acceptance cases 1-7). The mark is a
 * pseudo-element, so these read its computed style.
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

async function openExample(page: Page, playgroundUrl: string, id: string) {
  await page.goto(`${playgroundUrl}/examples.html?id=${id}`)
  await expect(page.locator('.ghost-accordion').first()).toBeVisible()
}

test('an open panel joins its trigger without rounded corners between them @component:GhostAccordion', async ({
  page,
  playgroundUrl,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openExample(page, playgroundUrl, 'accordion/themed')
  const preview = page.getByTestId('ghost-example-preview')
  const open = preview.locator('button[aria-expanded="true"]').first()
  const closed = preview.locator('button[aria-expanded="false"]').first()
  await expect(open).toHaveCSS('border-end-start-radius', '0px')
  await expect(open).toHaveCSS('border-end-end-radius', '0px')
  await expect(open).not.toHaveCSS('border-start-start-radius', '0px')
  await expect(closed).not.toHaveCSS('border-end-start-radius', '0px')
})

test.describe('Themed GhostAccordion disclosure mark @component:GhostAccordion', () => {
  test('paints a currentColor chevron at the icon size that turns with data-state', async ({
    page,
    playgroundUrl,
  }) => {
    // Read end states without sampling the turn mid-transition.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openExample(page, playgroundUrl, 'accordion/themed')
    const open = page.getByRole('button', { name: 'Inventory holds' })
    const closed = page.getByRole('button', { name: 'Compliance notes' })

    for (const trigger of [open, closed]) {
      const style = await mark(trigger)
      expect(style.content).toBe('""')
      expect(style.width).toBe(style.iconSize)
      expect(style.height).toBe(style.iconSize)
      expect(style.background).toBe(style.color)
    }
    await expect(open).toHaveAttribute('data-state', 'open')
    expect((await mark(open)).rotate).toBe('180deg')
    expect((await mark(closed)).rotate).toBe('none')

    // Multiple mode: click, Enter, and Space each toggle in step.
    await closed.click()
    await expect(closed).toHaveAttribute('aria-expanded', 'true')
    await expect(closed).toHaveAttribute('data-state', 'open')
    expect((await mark(closed)).rotate).toBe('180deg')
    await closed.press('Enter')
    await expect(closed).toHaveAttribute('aria-expanded', 'false')
    expect((await mark(closed)).rotate).toBe('none')
    await closed.press('Space')
    await expect(closed).toHaveAttribute('aria-expanded', 'true')
    expect((await mark(closed)).rotate).toBe('180deg')

    // Names come from the label alone, before and after toggling.
    await expect(open).toHaveAccessibleName('Inventory holds')
    await expect(closed).toHaveAccessibleName('Compliance notes')
    const results = await new AxeBuilder({ page })
      .include('.ghost-accordion')
      .analyze()
    expect(results.violations).toEqual([])
    await open.click()
    await expect(open).toHaveAttribute('aria-expanded', 'false')
    await expect(open).toHaveAccessibleName('Inventory holds')
    const closedResults = await new AxeBuilder({ page })
      .include('.ghost-accordion')
      .analyze()
    expect(closedResults.violations).toEqual([])
  })

  test('keeps the open mark on a locked trigger that carries aria-disabled', async ({
    page,
    playgroundUrl,
  }) => {
    await openExample(page, playgroundUrl, 'accordion/themed')
    // No themed example uses single, non-collapsible mode, so apply what the
    // headless trigger sets there: the locked open trigger keeps
    // `aria-disabled="true"` and stays a focusable native button.
    const open = page.getByRole('button', { name: 'Inventory holds' })
    await open.evaluate((node) => {
      node.setAttribute('aria-disabled', 'true')
    })
    expect((await mark(open)).rotate).toBe('180deg')
    expect((await mark(open)).content).toBe('""')
  })

  test('changes the mark at once with reduced motion', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await openExample(page, playgroundUrl, 'accordion/themed')
    const trigger = page.getByRole('button', { name: 'Compliance notes' })
    expect((await mark(trigger)).transitionDuration).not.toBe('0s')

    await page.emulateMedia({ reducedMotion: 'reduce' })
    expect((await mark(trigger)).transitionDuration).toBe('0s')
  })

  test('keeps the mark painted in forced colors and grays a disabled trigger', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await openExample(page, playgroundUrl, 'accordion/themed')
    const buttonText = await systemColor(page, 'ButtonText')
    const grayText = await systemColor(page, 'GrayText')
    const trigger = page.getByRole('button', { name: 'Compliance notes' })

    let style = await mark(trigger)
    expect(style.content).toBe('""')
    expect(style.forcedColorAdjust).toBe('none')
    expect(style.background).toBe(buttonText)

    await trigger.evaluate((node) => {
      ;(node as HTMLButtonElement).disabled = true
    })
    style = await mark(trigger)
    expect(style.background).toBe(grayText)

    // A non-button `as` is disabled through `aria-disabled` and has no tab
    // stop; the locked open trigger keeps `tabindex="0"` and is not grayed.
    const [disabledHost, lockedHost] = await Promise.all(
      ['disabled', 'locked'].map(async (kind) => {
        const id = `as-div-${kind}`
        await trigger.evaluate(
          (node, { id: hostId, locked }) => {
            const header = node.parentElement
            if (!header) throw new Error('Expected the accordion header')
            const clone = header.cloneNode(false) as HTMLElement
            const host = document.createElement('div')
            for (const attr of Array.from(node.attributes)) {
              if (attr.name !== 'disabled' && attr.name !== 'type') {
                host.setAttribute(attr.name, attr.value)
              }
            }
            host.id = hostId
            host.setAttribute('role', 'button')
            host.setAttribute('aria-disabled', 'true')
            if (locked) host.setAttribute('tabindex', '0')
            host.textContent = locked ? 'Locked' : 'Disabled'
            clone.append(host)
            header.after(clone)
          },
          { id, locked: kind === 'locked' },
        )
        return page.locator(`#${id}`)
      }),
    )
    if (!disabledHost || !lockedHost) throw new Error('Expected both hosts')
    expect((await mark(disabledHost)).background).toBe(grayText)
    expect((await mark(lockedHost)).background).toBe(buttonText)
  })

  test('yields to direct expand-indicator artwork only', async ({
    page,
    playgroundUrl,
  }) => {
    await openExample(page, playgroundUrl, 'accordion/billing-faq')
    const billing = page.getByRole('button', {
      name: 'When is my card charged?',
    })
    expect((await mark(billing)).content).toBe('none')

    await openExample(page, playgroundUrl, 'accordion/themed')
    const trigger = page.getByRole('button', { name: 'Compliance notes' })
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

  test('leaves headless accordions unmarked under every theme opt-in', async ({
    page,
    playgroundUrl,
  }) => {
    await openExample(page, playgroundUrl, 'accordion/navigation')
    const outer = page.getByTestId('accordion-outer-trigger-1')
    const nested = page.getByTestId('accordion-nested-trigger')
    expect((await mark(outer)).content).toBe('none')
    expect((await mark(nested)).content).toBe('none')

    for (const host of ['ghost-theme', 'ghost-themed-scope']) {
      await page
        .getByTestId('accordion-navigation-root')
        .evaluate((node, className) => {
          const wrapper = document.createElement('div')
          wrapper.className = className
          node.before(wrapper)
          wrapper.append(node)
        }, host)
      expect((await mark(outer)).content, host).toBe('none')
      expect((await mark(nested)).content, host).toBe('none')
    }

    // A themed item around a headless trigger: the item's marker does not
    // reach the trigger. A themed trigger inside a headless item is marked.
    await page.getByTestId('accordion-outer-trigger-2').evaluate((node) => {
      node.closest('.ghost-accordion-item')?.setAttribute('data-themed', '')
    })
    expect(
      (await mark(page.getByTestId('accordion-outer-trigger-2'))).content,
    ).toBe('none')
    await outer.evaluate((node) => {
      node.setAttribute('data-themed', '')
    })
    expect((await mark(outer)).content).toBe('""')
    // The nested headless accordion inside that themed trigger's panel stays
    // unmarked.
    expect((await mark(nested)).content).toBe('none')
  })
})
