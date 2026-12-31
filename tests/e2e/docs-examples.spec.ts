import { readFileSync } from 'node:fs'

import type { Locator, Page } from '@playwright/test'

import { generatedComponentPageLinks } from '../../apps/docs/.vitepress/docs-nav'
import { docsTest as test, expect } from '../support/docs'
import {
  examplePreviewWidthToggle,
  exampleSourceBlock,
  exampleSourceToggle,
  openExampleSource,
  openPreviewWidth,
  scriptClipboardWrites,
} from './docs-example-source'
import { AxeBuilder } from '../support'
import { expectNoAxeViolations } from '../support/axe'

const componentPages = [...generatedComponentPageLinks]

function isTransparentColor(value: string): boolean {
  return /^(transparent|rgba\(\s*0,\s*0,\s*0,\s*0\s*\)|oklab\(\s*0\s+0\s+0\s*\/\s*0\s*\))$/i.test(
    value,
  )
}

/** Rendered inline size of an example's preview-width query container. */
/**
 * Full-page scan of a docs page. VitePress's search button shows its shortcut
 * hint (Ctrl K) beside the "Search" label, which axe's label-in-name rule
 * counts as part of the visible label. That button belongs to the docs host,
 * not to a GhostVue component, so it is left out of these scans.
 */
function docsPageAxe(page: Page) {
  return new AxeBuilder({ page }).exclude('.DocSearch-Button').analyze()
}

async function viewportWidth(example: Locator): Promise<number> {
  return example
    .getByTestId('ghost-example-viewport')
    .evaluate((el) => el.getBoundingClientRect().width)
}

/** Canvas content width available to the demo (preview minus its padding). */
async function availableWidth(example: Locator): Promise<number> {
  return example.getByTestId('ghost-example-preview').evaluate((el) => {
    const style = getComputedStyle(el)
    return Math.floor(
      el.clientWidth -
        Number.parseFloat(style.paddingInlineStart) -
        Number.parseFloat(style.paddingInlineEnd),
    )
  })
}

async function pageOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
}

test.describe('docs example previews', () => {
  test('ScrollSpy demos focus the linked section and replace the current history entry', async ({
    page,
    docsUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(`${docsUrl}/components/scroll-spy.html`)
    const historyLength = await page.evaluate(() => window.history.length)

    for (const { example, label, target } of [
      { example: 'basic', label: 'Details', target: 'scroll-spy-details' },
      {
        example: 'themed',
        label: 'Ramp up traffic',
        target: 'rollout-ramp',
      },
      { example: 'composable', label: 'custom-b', target: 'custom-b' },
    ]) {
      const preview = page.locator(`[data-example-id="scroll-spy/${example}"]`)
      await preview
        .getByRole('link', { name: label, exact: true })
        .press('Enter')
      await expect(page.locator(`#${target}`)).toBeFocused()
      await expect(page).toHaveURL(new RegExp(`#${target}$`))
      expect(await page.evaluate(() => window.history.length)).toBe(
        historyLength,
      )
    }
  })

  test('GhostButton themed preview has recipe chrome and highlighted source', async ({
    page,
    docsUrl,
  }) => {
    await page.goto(`${docsUrl}/components/button.html`)

    const preview = page.locator('[data-example-id="button/themed"]')
    const button = preview
      .getByTestId('ghost-example-preview')
      .locator('.ghost-button')
    await expect(button).toBeVisible()

    const styles = await button.evaluate((element) => {
      const computed = getComputedStyle(element)
      return {
        borderTopColor: computed.borderTopColor,
        borderTopWidth: computed.borderTopWidth,
        paddingBlockStart: computed.paddingBlockStart,
        paddingInlineStart: computed.paddingInlineStart,
      }
    })

    expect(Number.parseFloat(styles.paddingBlockStart)).toBeGreaterThan(0)
    expect(Number.parseFloat(styles.paddingInlineStart)).toBeGreaterThan(0)
    expect(Number.parseFloat(styles.borderTopWidth)).toBeGreaterThan(0)
    expect(isTransparentColor(styles.borderTopColor)).toBe(false)

    await openExampleSource(page, 'button/themed')
    const source = exampleSourceBlock(page, 'button/themed')
    await expect(
      source.locator('.vp-code span[style*="--shiki-"]').first(),
    ).toBeVisible()
    await expect(
      preview.getByRole('button', { name: 'Copy Themed source' }),
    ).toBeVisible()
  })

  test('GhostButton headless preview describes the unstyled look', async ({
    page,
    docsUrl,
  }) => {
    await page.goto(`${docsUrl}/components/button.html`)

    const preview = page.locator('[data-example-id="button/basic"]')
    await expect(preview.locator('.ghost-example__badge')).toHaveText(
      'Headless',
    )
    await expect(
      preview.getByTestId('ghost-example-preview').locator('.ghost-button'),
    ).toBeVisible()
  })

  test('GhostPopover docs demos open/close interactively and pass Axe', async ({
    page,
    docsUrl,
  }) => {
    await page.goto(`${docsUrl}/components/popover.html`)

    const basicExample = page.locator('[data-example-id="popover/basic"]')
    await expect(basicExample.locator('.ghost-example__badge')).toHaveText(
      'Headless',
    )

    const basicTrigger = basicExample.getByRole('button', {
      name: 'Toggle details',
    })
    await basicTrigger.click()
    const basicDialog = page.getByRole('dialog', { name: 'Toggle details' })
    await expect(basicDialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(basicDialog).toHaveCount(0)

    const themedExample = page.locator('[data-example-id="popover/themed"]')
    const themedTrigger = themedExample.getByRole('button', {
      name: 'Share settings',
    })
    await themedTrigger.click()

    const themedDialog = page.getByRole('dialog', {
      name: 'Share settings',
    })
    await expect(themedDialog).toBeVisible()

    const themedStyles = await themedDialog.evaluate((el) => {
      const computed = getComputedStyle(el)
      return {
        backgroundColor: computed.backgroundColor,
        borderTopWidth: computed.borderTopWidth,
        borderRadius: computed.borderRadius,
        boxShadow: computed.boxShadow,
      }
    })

    expect(isTransparentColor(themedStyles.backgroundColor)).toBe(false)
    expect(Number.parseFloat(themedStyles.borderTopWidth)).toBeGreaterThan(0)
    expect(Number.parseFloat(themedStyles.borderRadius)).toBeGreaterThan(0)
    expect(themedStyles.boxShadow).not.toBe('none')

    const openDocsAxe = await docsPageAxe(page)
    expect(openDocsAxe.violations).toEqual([])

    await themedDialog.getByRole('button', { name: 'Done' }).click()
    await expect(themedDialog).toHaveCount(0)

    await openExampleSource(page, 'popover/themed')
    const source = exampleSourceBlock(page, 'popover/themed')
    await expect(
      source.locator('.vp-code span[style*="--shiki-"]').first(),
    ).toBeVisible()
  })

  test('GhostHoverCard docs demos show on hover/focus and pass Axe', async ({
    page,
    docsUrl,
  }) => {
    await page.goto(`${docsUrl}/components/hover-card.html`)

    const basicExample = page.locator('[data-example-id="hover-card/basic"]')
    await expect(basicExample.locator('.ghost-example__badge')).toHaveText(
      'Headless',
    )

    const basicTrigger = basicExample.getByRole('button', {
      name: '@ghostvue profile preview',
    })
    const closedAxe = await docsPageAxe(page)
    expect(closedAxe.violations).toEqual([])

    await basicTrigger.hover()
    const basicDialog = page
      .getByRole('dialog')
      .filter({ hasText: 'headless Vue primitives' })
    await expect(basicDialog).toBeVisible({ timeout: 2000 })
    await expect(basicDialog.getByRole('link')).toBeVisible()

    const themedExample = page.locator('[data-example-id="hover-card/themed"]')
    const themedTrigger = themedExample.getByRole('button', {
      name: '@ghostvue/themes',
    })
    await themedTrigger.focus()
    const themedDialog = page
      .getByRole('dialog')
      .filter({ hasText: 'Semantic DTCG tokens' })
    await expect(themedDialog).toBeVisible({ timeout: 2000 })

    const themedStyles = await themedDialog.evaluate((el) => {
      const computed = getComputedStyle(el)
      return {
        backgroundColor: computed.backgroundColor,
        borderTopWidth: computed.borderTopWidth,
        borderRadius: computed.borderRadius,
      }
    })

    expect(isTransparentColor(themedStyles.backgroundColor)).toBe(false)
    expect(Number.parseFloat(themedStyles.borderTopWidth)).toBeGreaterThan(0)
    expect(Number.parseFloat(themedStyles.borderRadius)).toBeGreaterThan(0)
  })

  test('GhostTooltip docs demos show on hover/focus and pass Axe', async ({
    page,
    docsUrl,
  }) => {
    await page.goto(`${docsUrl}/components/tooltip.html`)

    const basicExample = page.locator('[data-example-id="tooltip/basic"]')
    await expect(basicExample.locator('.ghost-example__badge')).toHaveText(
      'Headless',
    )

    const basicTrigger = basicExample.getByRole('button', {
      name: 'Archive row',
    })
    const closedAxe = await docsPageAxe(page)
    expect(closedAxe.violations).toEqual([])

    await basicTrigger.hover()
    const basicTooltip = page
      .getByRole('tooltip')
      .filter({ hasText: 'long-term archive' })
    await expect(basicTooltip).toBeVisible({ timeout: 2000 })

    const themedExample = page.locator('[data-example-id="tooltip/themed"]')
    const themedTrigger = themedExample.getByRole('button', {
      name: 'Explain Latency p95',
    })
    await themedTrigger.focus()
    const themedTooltip = page
      .getByRole('tooltip')
      .filter({ hasText: '95th percentile' })
    await expect(themedTooltip).toBeVisible({ timeout: 2000 })

    const themedStyles = await themedTooltip.evaluate((el) => {
      const computed = getComputedStyle(el)
      return {
        backgroundColor: computed.backgroundColor,
        borderTopWidth: computed.borderTopWidth,
        borderRadius: computed.borderRadius,
      }
    })

    expect(isTransparentColor(themedStyles.backgroundColor)).toBe(false)
    expect(Number.parseFloat(themedStyles.borderTopWidth)).toBeGreaterThan(0)
    expect(Number.parseFloat(themedStyles.borderRadius)).toBeGreaterThan(0)
  })

  // One test per page: the run time of a single test over all pages grows with
  // every new component until it passes the timeout.
  test('lists component pages to check', () => {
    expect(componentPages.length).toBeGreaterThan(0)
  })

  for (const link of componentPages) {
    test(`${link} renders each demo preview`, async ({ page, docsUrl }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))

      await page.goto(`${docsUrl}${link}`)
      const stages = page.locator('.ghost-example__stage')
      await expect(stages.first()).toBeVisible()
      for (const stage of await stages.all()) {
        await expect(
          stage.locator(':scope > *').first(),
          `Demo preview on ${link}`,
        ).toBeAttached()
      }
      expect(errors).toEqual([])
    })
  }

  test('a tab left open across a redeploy reloads instead of rendering empty previews', async ({
    page,
    docsUrl,
  }) => {
    await page.goto(`${docsUrl}/components/popover`)
    await page.waitForLoadState('networkidle')

    // A redeploy replaces every hashed chunk. Lazy example chunks the old
    // tab never fetched now 404 once; a fresh document load gets them.
    const removed = new Set<string>()
    await page.route('**/assets/chunks/*.js', async (route) => {
      const url = route.request().url()
      if (removed.has(url)) {
        await route.continue()
        return
      }
      removed.add(url)
      await route.fulfill({ status: 404, body: 'Not found' })
    })

    // Actions is closed while the page shown is in another group.
    await page
      .locator('.VPSidebar')
      .getByRole('heading', { name: 'Actions', exact: true })
      .click()
    await page
      .locator('.VPSidebar a[href="/components/button"]')
      .first()
      .click()
    await expect(page).toHaveURL(/\/components\/button$/)

    const stages = page.locator('.ghost-example__stage')
    await expect(stages).toHaveCount(10)
    for (const stage of await stages.all()) {
      await expect(stage.locator(':scope > *').first()).toBeAttached()
    }
  })

  test('demo canvas drops .vp-doc prose decoration but keeps recipes and authored styles', async ({
    page,
    docsUrl,
  }) => {
    const previewOf = (id: string) =>
      page
        .locator(`[data-example-id="${id}"]`)
        .getByTestId('ghost-example-preview')

    await page.goto(`${docsUrl}/components/card.html`)
    const cardHeading = previewOf('card/themed').locator('h2')
    await expect(cardHeading).toBeVisible()
    // `.vp-doc h2` adds a divider, 24px top padding, and tight tracking.
    await expect(cardHeading).toHaveCSS('border-top-width', '0px')
    await expect(cardHeading).toHaveCSS('padding-top', '0px')
    await expect(cardHeading).toHaveCSS('letter-spacing', 'normal')

    const inlineCode = previewOf('card/themed').locator('code')
    await expect(inlineCode).toHaveCSS('padding-left', '0px')
    expect(
      isTransparentColor(
        await inlineCode.evaluate((el) => getComputedStyle(el).backgroundColor),
      ),
    ).toBe(true)

    // Unlayered consumer rules still beat the demo reset layer.
    await page.addStyleTag({
      content: '.custom-heading { border-top: 3px solid rgb(220, 38, 38); }',
    })
    await cardHeading.evaluate((el) => {
      el.classList.add('custom-heading')
    })
    await expect(cardHeading).toHaveCSS('border-top-width', '3px')
    await expect(cardHeading).toHaveCSS('border-top-color', 'rgb(220, 38, 38)')

    await page.goto(`${docsUrl}/components/accordion.html`)
    const accordionHeader = previewOf('accordion/themed')
      .locator('.ghost-accordion-header')
      .first()
    await expect(accordionHeader).toBeVisible()
    await expect(accordionHeader).toHaveCSS('border-top-width', '0px')
    await expect(accordionHeader).toHaveCSS('padding-top', '0px')
    await expect(accordionHeader).toHaveCSS('margin-top', '0px')

    await page.goto(`${docsUrl}/components/tabs.html`)
    const tabs = previewOf('tabs/themed')
    const list = tabs.getByRole('tablist')
    const selected = tabs.getByRole('tab', { selected: true })
    const panel = tabs.getByRole('tabpanel')
    await expect(panel).toBeVisible()

    const triggerStyles = await selected.evaluate((el) => {
      const computed = getComputedStyle(el)
      return {
        markColor: getComputedStyle(el, '::after').borderBottomColor,
        markWidth: getComputedStyle(el, '::after').borderBottomWidth,
        paddingBlockStart: computed.paddingBlockStart,
        paddingInlineStart: computed.paddingInlineStart,
      }
    })
    expect(Number.parseFloat(triggerStyles.paddingBlockStart)).toBeGreaterThan(
      0,
    )
    expect(Number.parseFloat(triggerStyles.paddingInlineStart)).toBeGreaterThan(
      0,
    )
    expect(Number.parseFloat(triggerStyles.markWidth)).toBeGreaterThan(0)
    expect(isTransparentColor(triggerStyles.markColor)).toBe(false)

    const listBox = await list.boundingBox()
    const panelBox = await panel.boundingBox()
    expect(listBox).not.toBeNull()
    expect(panelBox).not.toBeNull()
    if (listBox && panelBox) {
      expect(panelBox.y).toBeGreaterThanOrEqual(listBox.y + listBox.height)
      expect(Math.abs(panelBox.x - listBox.x)).toBeLessThan(1)
    }

    // Hover must not shift layout (no border/padding swap on hover).
    const idle = tabs.getByRole('tab', { name: 'Members' })
    await idle.scrollIntoViewIfNeeded()
    const before = await idle.boundingBox()
    await idle.hover()
    expect(await idle.boundingBox()).toEqual(before)

    // Keyboard focus uses the recipe ring, not a docs-host outline.
    await selected.focus()
    await page.keyboard.press('ArrowRight')
    await expect(idle).toBeFocused()
    await expect(idle).toHaveCSS('outline-style', 'solid')

    // The stage scrolls horizontally, so it clips on both axes; the whole
    // ring (outline width + offset) must stay inside its padding box.
    const ringFits = await idle.evaluate((el) => {
      const stage = el.closest('.ghost-example__stage')
      if (!stage) return false
      const computed = getComputedStyle(el)
      const ring =
        Number.parseFloat(computed.outlineWidth) +
        Number.parseFloat(computed.outlineOffset)
      const box = el.getBoundingClientRect()
      const clip = stage.getBoundingClientRect()
      return (
        box.top - ring >= clip.top &&
        box.left - ring >= clip.left &&
        box.bottom + ring <= clip.bottom &&
        box.right + ring <= clip.right
      )
    })
    expect(ringFits).toBe(true)

    await page.goto(`${docsUrl}/components/number-input.html`)
    const numberInput = previewOf('number-input/themed').getByRole('spinbutton')
    await expect(numberInput).toBeVisible()
    // One frame around the number and its buttons has the border and the ring.
    const numberFrame = previewOf('number-input/themed').locator(
      '.ghost-number-input',
    )
    const frameStyles = await numberFrame.evaluate((el) => {
      const computed = getComputedStyle(el)
      return {
        borderTopColor: computed.borderTopColor,
        borderTopWidth: computed.borderTopWidth,
      }
    })
    expect(Number.parseFloat(frameStyles.borderTopWidth)).toBeGreaterThan(0)
    expect(isTransparentColor(frameStyles.borderTopColor)).toBe(false)
    await expect(numberInput).not.toHaveCSS('padding-inline-start', '0px')

    // The themed focus treatment uses a solid outline ring with contrast offset.
    await numberInput.focus()
    await expect(numberFrame).toHaveCSS('outline-style', 'solid')

    // Themed invalid state still overrides the default border color.
    await numberFrame.evaluate((el) => {
      el.setAttribute('data-state', 'invalid')
    })
    await expect(numberFrame).not.toHaveCSS(
      'border-top-color',
      frameStyles.borderTopColor,
    )

    // Headless demos stay unthemed: native control chrome, no recipe.
    await page.goto(`${docsUrl}/components/button.html`)
    const headlessButton = previewOf('button/basic').getByRole('button')
    await expect(headlessButton).toBeVisible()
    expect(
      Number.parseFloat(
        await headlessButton.evaluate(
          (el) => getComputedStyle(el).borderTopWidth,
        ),
      ),
    ).toBeGreaterThan(0)
    await expect(headlessButton).not.toHaveAttribute('data-themed')
  })

  test('VitePress reset/prose layers stay below theme recipes and unlayered consumer overrides win without !important', async ({
    page,
    docsUrl,
  }) => {
    await page.goto(`${docsUrl}/components/input.html`)

    const layerOrder = await page.evaluate(() => {
      const rules: string[] = []
      for (const sheet of document.styleSheets) {
        try {
          for (const rule of sheet.cssRules) {
            if (rule instanceof CSSLayerStatementRule) {
              rules.push(rule.nameList.join(','))
            }
          }
        } catch {
          // Skip cross-origin sheets if any.
        }
      }
      return rules
    })
    expect(layerOrder).toContain(
      'ghostvue-vitepress,ghostvue-demo-reset,ghostvue-theme',
    )

    // Inject ordinary unlayered consumer rules (no !important) and verify they
    // override @layer ghostvue-theme and @layer ghostvue-vitepress on GhostInput.
    const input = page
      .locator('[data-example-id="input/themed"]')
      .getByTestId('ghost-example-preview')
      .locator('.ghost-input')
      .first()
    await expect(input).toBeVisible()

    await page.addStyleTag({
      content:
        '.custom-input { border-color: rgb(220, 38, 38); padding-inline-start: 28px; }',
    })
    await input.evaluate((el) => {
      el.classList.add('custom-input')
    })

    await expect(input).toHaveCSS('border-top-color', 'rgb(220, 38, 38)')
    await expect(input).toHaveCSS('padding-inline-start', '28px')

    // Verify ordinary .custom-link wins over .vp-doc a and @layer ghostvue-theme without !important.
    await page.goto(`${docsUrl}/components/link.html`)
    const link = page
      .locator('[data-example-id="link/themed"]')
      .getByTestId('ghost-example-preview')
      .locator('.ghost-link')
      .first()
    await expect(link).toBeVisible()

    await page.addStyleTag({
      content:
        '.custom-link { color: rgb(22, 163, 74); text-decoration: none; }',
    })
    await link.evaluate((el) => {
      el.classList.add('custom-link')
    })

    await expect(link).toHaveCSS('color', 'rgb(22, 163, 74)')
    await expect(link).toHaveCSS('text-decoration-line', 'none')

    // Navigation remains visible and interactive.
    await expect(page.locator('.VPNavBar')).toBeVisible()
    await expect(page.locator('.VPSidebar')).toBeVisible()
  })

  test('themed demos follow the site appearance and headless Accordion stays unthemed', async ({
    browser,
    docsUrl,
  }) => {
    /** Relative luminance (0..1) of a computed sRGB `rgb()`/`rgba()` color. */
    const luminance = (color: string): number => {
      const channels = /rgba?\(([^)]+)\)/.exec(color)?.[1]?.split(',') ?? []
      const [r = 0, g = 0, b = 0] = channels
        .slice(0, 3)
        .map((value) => Number.parseFloat(value) / 255)
        .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }

    for (const mode of ['light', 'dark'] as const) {
      const context = await browser.newContext({ colorScheme: mode })
      // The docs restore script reads this before first paint.
      await context.addInitScript((appearance) => {
        localStorage.setItem('vitepress-theme-appearance', appearance)
      }, mode)
      const page = await context.newPage()
      const previewOf = (id: string) =>
        page
          .locator(`[data-example-id="${id}"]`)
          .getByTestId('ghost-example-preview')

      await page.goto(`${docsUrl}/components/accordion.html`)
      await expect(page.locator('html')).toHaveAttribute(
        'data-ghost-mode',
        mode,
      )

      // Inline themed text follows the page mode (no forced-light island).
      const trigger = previewOf('accordion/themed')
        .getByRole('button', { name: 'Inventory holds' })
        .first()
      await expect(trigger).toBeVisible()
      const triggerInk = luminance(
        await trigger.evaluate((el) => getComputedStyle(el).color),
      )
      if (mode === 'dark') expect(triggerInk).toBeGreaterThan(0.5)
      else expect(triggerInk).toBeLessThan(0.2)

      // default.css is loaded site-wide; the headless accordion's behavior
      // hooks must not opt it into the stacked theme layout.
      const headlessRoot =
        previewOf('accordion/basic').locator('.ghost-accordion')
      await expect(headlessRoot).toHaveAttribute('data-ghost-accordion', '')
      await expect(headlessRoot).toHaveCSS('display', 'block')
      await expect(
        previewOf('accordion/basic').locator('.ghost-accordion-item').first(),
      ).toHaveCSS('display', 'block')
      await expect(
        previewOf('accordion/themed').locator('.ghost-accordion'),
      ).toHaveCSS('display', 'flex')

      // Portaled content and its inline trigger share the page mode.
      await page.goto(`${docsUrl}/components/tooltip.html`)
      await previewOf('tooltip/themed')
        .getByRole('button', { name: 'Explain Latency p95' })
        .focus()
      const tooltip = page
        .getByRole('tooltip')
        .filter({ hasText: '95th percentile' })
      await expect(tooltip).toBeVisible({ timeout: 2000 })
      const tooltipSurface = luminance(
        await tooltip.evaluate((el) => getComputedStyle(el).backgroundColor),
      )
      if (mode === 'dark') expect(tooltipSurface).toBeLessThan(0.1)
      else expect(tooltipSurface).toBeGreaterThan(0.8)

      for (const [slug, id] of [
        ['collapsible', 'collapsible/themed'],
        ['empty-state', 'empty-state/themed'],
        ['hover-card', 'hover-card/themed'],
        ['scroll-area', 'scroll-area/themed'],
      ] as const) {
        await page.goto(`${docsUrl}/components/${slug}.html`)
        const preview = previewOf(id)
        await expect(preview.locator(':scope > *').first()).toBeAttached()
        // No local mode/theme host: tokens come from <html>, like portals.
        await expect(
          preview.locator('[data-ghost-mode], .ghost-theme'),
        ).toHaveCount(0)
      }

      await context.close()
    }
  })

  test('docs canvas and the playground examples route render the same control chrome and token host', async ({
    browser,
    docsUrl,
    playgroundUrl,
  }) => {
    // Headless native controls, themed recipes, a themed calendar (its
    // recipe was once missing from default.css), and themed overlay triggers
    // the example leaves unstyled. VitePress strips native chrome from every
    // control, so the docs canvas must restore it to match a consumer app.
    const parityExamples = [
      'button/basic',
      'checkbox/indeterminate',
      'switch/basic',
      'number-input/themed',
      'radio-group/themed',
      'calendar/themed',
      'tooltip/themed',
    ] as const
    const properties = [
      'appearance',
      'background-color',
      'border-top-style',
      'border-top-width',
      'border-top-left-radius',
      'font-size',
      'font-weight',
      'padding-top',
      'padding-left',
      'margin-top',
    ]

    interface Chrome {
      tag: string
      values: Record<string, string>
    }
    const chromeIn = (stage: Locator): Promise<Chrome[]> =>
      stage.evaluate((element, names) => {
        return [
          ...element.querySelectorAll(
            'button, input:not([type="hidden"]), select, textarea, .ghost-number-input',
          ),
        ].map((control) => {
          const style = getComputedStyle(control)
          return {
            tag: `${control.tagName.toLowerCase()}${control.getAttribute('type') ? `[${String(control.getAttribute('type'))}]` : ''}`,
            values: Object.fromEntries(
              names.map((name) => [name, style.getPropertyValue(name)]),
            ),
          }
        })
      }, properties)

    for (const mode of ['light', 'dark'] as const) {
      const context = await browser.newContext({ colorScheme: mode })
      await context.addInitScript((appearance) => {
        localStorage.setItem('vitepress-theme-appearance', appearance)
      }, mode)
      const docsPage = await context.newPage()
      const hostPage = await context.newPage()

      for (const id of parityExamples) {
        const component = id.split('/')[0] ?? ''
        await docsPage.goto(`${docsUrl}/components/${component}.html`)
        const docsStage = docsPage.locator(
          `[data-example-id="${id}"] .ghost-example__stage`,
        )
        await expect(docsStage.locator(':scope > *').first()).toBeAttached()

        await hostPage.goto(
          `${playgroundUrl}/examples.html?id=${encodeURIComponent(id)}&mode=${mode}`,
        )
        const hostStage = hostPage.getByTestId('ghost-example-stage')
        await expect(hostStage.locator(':scope > *').first()).toBeAttached()

        // Same token host: default theme, density left unset, no global
        // recipe activation on either surface.
        for (const page of [docsPage, hostPage]) {
          const html = page.locator('html')
          await expect(html).toHaveAttribute('data-ghost-theme', 'default')
          await expect(html).toHaveAttribute('data-ghost-mode', mode)
          await expect(html).not.toHaveAttribute('data-ghost-density')
          await expect(html).not.toHaveClass(/\bghost-theme\b/)
        }

        const docsChrome = await chromeIn(docsStage)
        const hostChrome = await chromeIn(hostStage)
        expect(docsChrome.length, `${id} renders controls`).toBeGreaterThan(0)
        expect(docsChrome, `${id} control chrome (${mode})`).toEqual(hostChrome)
        // Native or recipe chrome, never VitePress's bare-text reset. The only
        // text input here is the number input, whose frame has the chrome.
        for (const control of docsChrome) {
          if (
            control.tag === 'input[text]' ||
            control.tag === 'input[radio]' ||
            control.tag === 'input[checkbox]'
          ) {
            continue
          }
          const painted =
            Number.parseFloat(control.values['border-top-width'] ?? '0') > 0 ||
            !isTransparentColor(control.values['background-color'] ?? '')
          expect(painted, `${id} ${control.tag} keeps chrome`).toBe(true)
        }
      }

      await context.close()
    }
  })

  test('each example owns one collapsible highlighted source that never resets the demo', async ({
    page,
    docsUrl,
  }) => {
    await page.goto(`${docsUrl}/components/input.html`)

    // Every host holds exactly one highlighted SFC in its own source slot;
    // nothing is left as a sibling fence next to the card.
    const counts = await page.evaluate(() =>
      [...document.querySelectorAll('figure[data-example-id]')].map(
        (figure) => ({
          owned: figure.querySelectorAll(
            '[data-testid="ghost-example-source"] > div[class*="language-"]',
          ).length,
          sibling:
            figure.nextElementSibling?.matches('div[class*="language-"]') ??
            false,
        }),
      ),
    )
    expect(counts.length).toBeGreaterThan(0)
    for (const entry of counts) {
      expect(entry).toEqual({ owned: 1, sibling: false })
    }

    const id = 'input/themed'
    const example = page.locator(`[data-example-id="${id}"]`)
    const toggle = exampleSourceToggle(page, id)
    const region = example.getByTestId('ghost-example-source')
    const widthToggle = examplePreviewWidthToggle(page, id)

    // Collapsed by default; the toggle names and controls the region.
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(region).toBeHidden()
    await expect(region).toHaveAttribute('role', 'region')
    expect(await toggle.getAttribute('aria-controls')).toBe(
      await region.getAttribute('id'),
    )

    // Put the live demo into a user-driven state and tag the node so a
    // remount would be detectable.
    const field = example
      .getByTestId('ghost-example-preview')
      .getByRole('textbox')
      .nth(1)
    await field.fill('typed before toggling')
    await field.evaluate((element) => {
      element.setAttribute('data-probe', 'original-node')
    })

    const widthBox = await widthToggle.boundingBox()
    await openExampleSource(page, id)
    await expect(region).toBeVisible()
    await expect(
      exampleSourceBlock(page, id)
        .locator('.vp-code span[style*="--shiki-"]')
        .first(),
    ).toBeVisible()
    // The toggle label is constant, so the header controls do not move.
    expect(await widthToggle.boundingBox()).toEqual(widthBox)

    // Keyboard: the native button toggles with Enter and Space and keeps focus.
    await toggle.focus()
    await page.keyboard.press('Enter')
    await expect(toggle).toBeFocused()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(region).toBeHidden()
    await page.keyboard.press('Space')
    await expect(toggle).toBeFocused()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')

    // Demo state survives both transitions: same node, same value.
    await expect(field).toHaveValue('typed before toggling')
    await expect(field).toHaveAttribute('data-probe', 'original-node')

    // Collapsing one example leaves its neighbours' sources alone.
    await expect(exampleSourceToggle(page, 'input/basic')).toHaveAttribute(
      'aria-expanded',
      'false',
    )

    const axe = await new AxeBuilder({ page })
      .include(`[data-example-id="${id}"]`)
      .analyze()
    expect(axe.violations).toEqual([])
  })
  test('Copy writes the original source and announces success through a live status', async ({
    browser,
    docsUrl,
  }) => {
    const context = await browser.newContext()
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const page = await context.newPage()

    try {
      await page.goto(`${docsUrl}/components/input.html`)
      const id = 'input/themed'
      const example = page.locator(`[data-example-id="${id}"]`)
      const copy = example.getByRole('button', { name: 'Copy Themed source' })
      const status = example.getByRole('status')

      // Copy is not in the card header; it is in the open source's strip.
      await expect(
        example
          .locator('.ghost-example__toolbar')
          .getByRole('button', { name: /copy/i }),
      ).toHaveCount(0)
      await expect(copy).toBeHidden()
      await openExampleSource(page, id)
      const strip = example.getByTestId('ghost-example-source-strip')
      await expect(strip.getByRole('button')).toHaveCount(1)
      await expect(strip.getByRole('button')).toHaveAccessibleName(
        'Copy Themed source',
      )
      await expect(strip).toContainText('themed.vue')

      // The live region exists (empty) before the first message.
      await expect(status).toHaveCount(1)
      await expect(status).toHaveText('')

      await expect(async () => {
        await copy.click()
        await expect(status).toHaveText('Copied', { timeout: 500 })
      }).toPass()
      // The accessible name never changes, and the icon transitions to the
      // checkmark state.
      await expect(copy).toHaveAttribute('aria-label', 'Copy Themed source')
      await expect(copy).toHaveAttribute('data-copied', '')
      await expect(copy.locator('.ghost-copy-icon__copy')).toHaveCount(1)
      await expect(copy.locator('.ghost-copy-icon__check')).toHaveCount(1)

      // The unhighlighted SFC from disk, not the Shiki markup.
      const clipboard = await page.evaluate(() =>
        navigator.clipboard.readText(),
      )
      expect(clipboard).toBe(readFileSync(`examples/${id}.vue`, 'utf8'))
    } finally {
      await context.close()
    }
  })

  test('Copy without a clipboard reports failure and selects the source for manual copy', async ({
    page,
    docsUrl,
  }) => {
    // Insecure origins and locked-down embeds have no Clipboard API.
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'clipboard', {
        configurable: true,
        get: () => undefined,
      })
    })
    await page.goto(`${docsUrl}/components/input.html`)
    const id = 'input/themed'
    const example = page.locator(`[data-example-id="${id}"]`)
    const copy = example.getByRole('button', { name: 'Copy Themed source' })
    const status = example.getByRole('status')
    await openExampleSource(page, id)

    // Keyboard only: Enter on the native button.
    await expect(async () => {
      await copy.focus()
      await page.keyboard.press('Enter')
      await expect(status).toContainText('Copy failed', { timeout: 500 })
    }).toPass()
    await expect(copy).toBeFocused()
    await expect(exampleSourceToggle(page, id)).toHaveAttribute(
      'aria-expanded',
      'true',
    )
    await expect(example.getByTestId('ghost-example-source')).toBeVisible()
    const selected = await page.evaluate(() =>
      String(window.getSelection() ?? ''),
    )
    expect(selected).toContain('<template>')
    expect(selected).toContain('</script>')

    // The failure message stays legible inside the frame on a phone.
    await page.setViewportSize({ width: 320, height: 800 })
    expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
  })

  test('a denied clipboard write reports failure, and a slow earlier copy never overrides the latest result', async ({
    page,
    docsUrl,
  }) => {
    /*
     * The Clipboard API exists but rejects (permission denied), which is a
     * different path from a missing API. Each call's outcome is scripted:
     * the first write is denied after a delay, the second succeeds at
     * once, so the first rejection settles after the second success.
     */
    await scriptClipboardWrites(page, [
      { delay: 0, ok: false },
      { delay: 400, ok: false },
      { delay: 0, ok: true },
    ])
    await page.goto(`${docsUrl}/components/input.html`)
    const id = 'input/themed'
    const example = page.locator(`[data-example-id="${id}"]`)
    const copy = example.getByRole('button', { name: 'Copy Themed source' })
    const status = example.getByRole('status')
    await openExampleSource(page, id)

    // A denied write fails visibly and keeps focus on Copy.
    await expect(async () => {
      await copy.focus()
      await page.keyboard.press('Enter')
      await expect(status).toContainText('Copy failed', { timeout: 500 })
    }).toPass()
    await expect(copy).toBeFocused()
    await expect(example.getByTestId('ghost-example-source')).toBeVisible()

    // Second press starts a slow denied write; the third succeeds first.
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Copied')
    // Outlast the slow rejection: the latest result must stay on screen.
    await page.waitForTimeout(600)
    await expect(status).toHaveText('Copied')
    await expect(copy).toBeFocused()
  })

  test('Preview width presets and range are keyboard operable, capped, and keep demo state and focus', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`${docsUrl}/components/input.html`)
    const id = 'input/themed'
    const example = page.locator(`[data-example-id="${id}"]`)
    const toggle = examplePreviewWidthToggle(page, id)
    const band = example.getByTestId('ghost-example-width')
    const report = example.getByTestId('ghost-example-width-report')

    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(band).toBeHidden()
    expect(await toggle.getAttribute('aria-controls')).toBe(
      await band.getAttribute('id'),
    )

    // The page is no query container: a copied example would miss it.
    const container = await example
      .getByTestId('ghost-example-viewport')
      .evaluate((el) => {
        const style = getComputedStyle(el)
        return { name: style.containerName, type: style.containerType }
      })
    expect(container).toEqual({ name: 'none', type: 'normal' })

    // Put the demo into a user-driven state; a remount would lose both.
    const field = example
      .getByTestId('ghost-example-preview')
      .getByRole('textbox')
      .nth(1)
    await field.fill('typed before resizing')
    await field.evaluate((element) => {
      element.setAttribute('data-probe', 'original-node')
    })

    const available = await availableWidth(example)
    expect(available).toBeGreaterThan(480)
    await openPreviewWidth(page, id)
    await expect(band).toBeVisible()
    await expect(
      band.getByRole('group', { name: 'Preview width' }),
    ).toHaveCount(0)
    const auto = band.getByRole('radio', { name: 'Auto' })
    await expect(auto).toBeChecked()
    await expect(report).toHaveText(`Auto: ${String(available)} px`)

    // Tab into the radio group, then arrows move the selection natively.
    await toggle.focus()
    await page.keyboard.press('Tab')
    await expect(auto).toBeFocused()
    await page.keyboard.press('ArrowRight')
    const small = band.getByRole('radio', { name: '320' })
    await expect(small).toBeFocused()
    await expect(small).toBeChecked()
    await expect(report).toHaveText('320 px')
    expect(await viewportWidth(example)).toBeCloseTo(320, 0)
    await page.keyboard.press('ArrowRight')
    await expect(band.getByRole('radio', { name: '480' })).toBeChecked()
    expect(await viewportWidth(example)).toBeCloseTo(480, 0)

    // 768 does not fit the canvas: capped, and the report says so.
    await page.keyboard.press('ArrowRight')
    const tablet = band.getByRole('radio', { name: '768' })
    await expect(tablet).toBeFocused()
    const capped = Math.min(768, available)
    expect(await viewportWidth(example)).toBeCloseTo(capped, 0)
    if (available < 768) {
      await expect(report).toHaveText(
        `${String(available)} px (capped from 768 px to fit)`,
      )
    }

    // The native range shares the legend's name and reports pixels.
    const range = band.getByRole('slider', { name: 'Preview width' })
    await page.keyboard.press('Tab')
    await expect(range).toBeFocused()
    await page.keyboard.press('Home')
    await expect(range).toHaveAttribute('aria-valuetext', '200 pixels')
    expect(await viewportWidth(example)).toBeCloseTo(200, 0)
    await page.keyboard.press('ArrowRight')
    await expect(report).toHaveText('201 px')
    // No preset matches a custom width.
    await expect(band.getByRole('radio', { checked: true })).toHaveCount(0)
    await page.keyboard.press('End')
    await expect(range).toHaveAttribute(
      'aria-valuetext',
      `${String(available)} pixels`,
    )
    await expect(range).toBeFocused()

    await auto.check()
    await expect(report).toHaveText(`Auto: ${String(available)} px`)
    await band.getByRole('radio', { name: '320' }).check()

    // Collapsing keeps the chosen width, so the demo does not jump.
    await toggle.focus()
    await page.keyboard.press('Enter')
    await expect(toggle).toBeFocused()
    await expect(band).toBeHidden()
    expect(await viewportWidth(example)).toBeCloseTo(320, 0)

    // Demo state survives every width change: same node, same value.
    await expect(field).toHaveValue('typed before resizing')
    await expect(field).toHaveAttribute('data-probe', 'original-node')

    await openPreviewWidth(page, id)
    const axe = await new AxeBuilder({ page })
      .include(`[data-example-id="${id}"]`)
      .analyze()
    expect(axe.violations).toEqual([])
  })

  test('collapsing a region that holds focus moves focus to its toggle', async ({
    page,
    docsUrl,
  }) => {
    await page.goto(`${docsUrl}/components/input.html`)
    const id = 'input/themed'
    const example = page.locator(`[data-example-id="${id}"]`)

    // A pointer click in Safari does not focus the button, so focus can
    // still sit inside the region; a synthetic click reproduces that.
    await openExampleSource(page, id)
    const sourceToggle = exampleSourceToggle(page, id)
    // The scrollable code block is a Tab stop (VitePress sets tabindex=0).
    const inner = exampleSourceBlock(page, id).locator('pre')
    await inner.focus()
    await expect(inner).toBeFocused()
    await sourceToggle.dispatchEvent('click')
    await expect(sourceToggle).toHaveAttribute('aria-expanded', 'false')
    await expect(sourceToggle).toBeFocused()

    await openPreviewWidth(page, id)
    const widthToggle = examplePreviewWidthToggle(page, id)
    const radio = example.getByRole('radio', { name: '480' })
    await radio.focus()
    await widthToggle.dispatchEvent('click')
    await expect(widthToggle).toHaveAttribute('aria-expanded', 'false')
    await expect(widthToggle).toBeFocused()
  })

  for (const width of [320, 390] as const) {
    test(`Preview width at a ${String(width)}px phone caps every preset without page overflow`, async ({
      browser,
      docsUrl,
    }) => {
      const context = await browser.newContext({
        viewport: { width, height: 800 },
      })
      const page = await context.newPage()

      try {
        await page.goto(`${docsUrl}/components/input.html`)
        const id = 'input/themed'
        const example = page.locator(`[data-example-id="${id}"]`)
        await example.scrollIntoViewIfNeeded()
        await openPreviewWidth(page, id)
        const available = await availableWidth(example)
        const frame = await example.boundingBox()

        for (const name of ['320', '480', '768']) {
          await example.getByRole('radio', { name }).check()
          expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
          expect(await viewportWidth(example)).toBeLessThanOrEqual(
            available + 0.5,
          )
          if (Number(name) > available) {
            await expect(
              example.getByTestId('ghost-example-width-report'),
            ).toHaveText(
              `${String(available)} px (capped from ${name} px to fit)`,
            )
          }
        }

        // The band itself wraps inside the frame.
        for (const control of await example
          .getByTestId('ghost-example-width')
          .locator('input, legend, [data-testid="ghost-example-width-report"]')
          .all()) {
          const box = await control.boundingBox()
          if (box && frame) {
            expect(box.x).toBeGreaterThanOrEqual(frame.x)
            expect(box.x + box.width).toBeLessThanOrEqual(
              frame.x + frame.width + 0.5,
            )
          }
        }
      } finally {
        await context.close()
      }
    })
  }

  test('portal=false popovers keep the canvas as their containing block at every preview width', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`${docsUrl}/components/select.html`)
    const id = 'select/form'
    const example = page.locator(`[data-example-id="${id}"]`)
    await openPreviewWidth(page, id)
    const trigger = example.getByRole('combobox', { name: 'Email cadence' })

    for (const name of ['Auto', '320', '480', '768']) {
      await example.getByRole('radio', { name }).check()
      await trigger.click()
      const listbox = page.getByRole('listbox')
      await expect(listbox).toBeVisible()

      const layout = await listbox.evaluate((el) => {
        const content = el.closest('.ghost-select-content') ?? el
        const stage = el.closest('.ghost-example__stage')
        const options = [...el.querySelectorAll('[role="option"]')]
        // Every option is hit-testable: nothing clips the popover.
        const visible = options.every((option) => {
          const rect = option.getBoundingClientRect()
          const hit = document.elementFromPoint(
            rect.x + rect.width / 2,
            rect.y + rect.height / 2,
          )
          return option === hit || option.contains(hit)
        })
        return {
          position: getComputedStyle(content).position,
          // A `contain`, transform, or `position` on the query container
          // (or anything between it and the canvas) would change this.
          containingBlock:
            content instanceof HTMLElement
              ? (content.offsetParent?.className ?? null)
              : null,
          stageScrolls: stage
            ? stage.scrollHeight > stage.clientHeight + 1
            : true,
          visible,
        }
      })
      expect(layout).toEqual({
        position: 'absolute',
        containingBlock: 'ghost-example__preview',
        stageScrolls: false,
        visible: true,
      })

      await page.keyboard.press('Escape')
      await expect(listbox).toBeHidden()
    }
  })
})

/*
 * The examples index (`docs/examples/index.md`): one card per screen, each a
 * live scaled-down render under the page's theme, appearance and density
 * controls. Each screen's own page is covered in its showcase spec.
 */
test.describe('examples gallery index', () => {
  const screens = [
    { title: 'Billing & Invoices', path: '/examples/billing' },
    { title: 'Workspace settings', path: '/examples/workspace-settings' },
    { title: 'Deploy console', path: '/examples/deploy-console' },
  ]

  async function openGallery(page: Page, docsUrl: string): Promise<Locator> {
    await page.goto(`${docsUrl}/examples/`)
    const controls = page.getByRole('group', { name: 'Previews', exact: true })
    // Wait for hydration: the theme group reads the live theme on mount.
    await expect(
      controls
        .getByRole('radiogroup', { name: 'Theme' })
        .getByRole('radio', { checked: true }),
    ).toHaveCount(1)
    return controls
  }

  /**
   * Computed skin of each preview, in card order: the screen's root surface
   * and every button in it, so any token a theme, appearance or density
   * changes shows up whichever controls a screen happens to start with.
   */
  async function previewSkins(page: Page): Promise<string[]> {
    return page.getByTestId('example-card-preview').evaluateAll((previews) =>
      previews.map((preview) => {
        const root = preview.firstElementChild?.firstElementChild
        const nodes = [
          ...(root ? [root] : []),
          ...preview.querySelectorAll('button'),
        ]
        return nodes
          .map((node) => {
            const style = getComputedStyle(node)
            return [
              style.backgroundColor,
              style.color,
              style.borderRadius,
              style.paddingInlineStart,
              style.paddingBlockStart,
            ].join(' ')
          })
          .join(' | ')
      }),
    )
  }

  test('shows one named link per screen with its purpose and components', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await openGallery(page, docsUrl)
    const cards = page.getByTestId('example-card')
    await expect(cards).toHaveCount(screens.length)

    for (const [index, screen] of screens.entries()) {
      const card = cards.nth(index)
      // The preview's own buttons and links are hidden, so the title link
      // is the only link a reader meets in the card.
      const links = card.getByRole('link')
      await expect(links).toHaveCount(1)
      await expect(links).toHaveAccessibleName(screen.title)
      await expect(links).toHaveAttribute('href', screen.path)
      await expect(links).toHaveAccessibleDescription(/\S/)
      await expect(card.getByRole('list')).toContainText('GhostButton')

      const preview = card.getByTestId('example-card-preview')
      await expect(preview).toHaveAttribute('inert', '')
      await expect(preview).toHaveAttribute('aria-hidden', 'true')
      // Scaled to the card: the screen never spills past its frame.
      const fit = await preview.evaluate((frame) => {
        const screenBox = frame.firstElementChild?.getBoundingClientRect()
        return screenBox
          ? screenBox.width - frame.getBoundingClientRect().width
          : Infinity
      })
      expect(fit).toBeLessThanOrEqual(1)
    }

    // One Tab stop per card: nothing inside a preview can take focus.
    const firstLink = cards.first().getByRole('link')
    await firstLink.focus()
    for (const index of [1, 2]) {
      await page.keyboard.press('Tab')
      await expect(cards.nth(index).getByRole('link')).toBeFocused()
    }

    await expectNoAxeViolations(page, { include: '.ghost-example-gallery' })

    // Anywhere on the card opens the screen, the preview included.
    await cards.first().click({ position: { x: 40, y: 40 } })
    await expect(page).toHaveURL(/\/examples\/billing$/)
    await expect(
      page.getByRole('table', { name: 'Invoices', exact: true }),
    ).toBeVisible()
  })

  test('restyles every preview at once from its theme, appearance and density controls', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    const controls = await openGallery(page, docsUrl)
    const html = page.locator('html')

    const before = await previewSkins(page)
    expect(before).toHaveLength(screens.length)
    await controls
      .getByRole('radiogroup', { name: 'Theme' })
      .getByRole('radio', { name: 'Mono', exact: true })
      .click()
    await expect(html).toHaveAttribute('data-ghost-theme', 'mono')
    const themed = await previewSkins(page)
    for (const [index, skin] of themed.entries()) {
      expect(skin, screens[index]?.title).not.toBe(before[index])
    }

    await controls
      .getByRole('radiogroup', { name: 'Appearance' })
      .getByRole('radio', { name: 'Dark', exact: true })
      .click()
    await expect(html).toHaveAttribute('data-ghost-mode', 'dark')
    const dark = await previewSkins(page)
    for (const [index, skin] of dark.entries()) {
      expect(skin, screens[index]?.title).not.toBe(themed[index])
    }

    await controls
      .getByRole('radiogroup', { name: 'Density' })
      .getByRole('radio', { name: 'Spacious', exact: true })
      .click()
    await expect(html).toHaveAttribute('data-ghost-density', 'spacious')
    const spacious = await previewSkins(page)
    for (const [index, skin] of spacious.entries()) {
      expect(skin, screens[index]?.title).not.toBe(dark[index])
    }
  })

  test('forwards an old billing anchor to the billing page', async ({
    page,
    docsUrl,
  }) => {
    await page.goto(`${docsUrl}/examples/#billing-workspace-title`)
    await expect(page).toHaveURL(/\/examples\/billing#billing-workspace-title$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Billing & Invoices' }),
    ).toBeVisible()

    // Any other hash stays on the index.
    await page.goto(`${docsUrl}/examples/#top`)
    await expect(page.getByTestId('example-card')).toHaveCount(screens.length)
    await expect(page).toHaveURL(/\/examples\/#top$/)
  })
})
