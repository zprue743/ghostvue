import { expect, test, type Locator, type Page } from '@playwright/test'

import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

const sectionIds = [
  'hero',
  'layers',
  'progression',
  'theming',
  'components',
  'tooling',
  'get-started',
] as const

type SectionId = (typeof sectionIds)[number]

const DESKTOP = { width: 1440, height: 900 }
const WIDE = { width: 1600, height: 900 }

const sectionRail = (page: Page): Locator =>
  page.getByRole('navigation', { name: 'On this page' })

const sectionNumber = (page: Page): Locator =>
  page.getByTestId('landing-section-number')

const mark = (page: Page): Locator => page.locator('#hero .ghost-landing-mark')

function heroAnimationNames(page: Page): Promise<string[]> {
  return mark(page).evaluate((element) =>
    element
      .getAnimations({ subtree: true })
      .map((animation) =>
        animation instanceof CSSAnimation ? animation.animationName : '',
      )
      .sort(),
  )
}

/** Opens the built home page and closes its static server afterwards. */
async function withLanding(
  page: Page,
  run: () => Promise<void>,
): Promise<void> {
  const docs = await startStaticServer('apps/docs/.vitepress/dist')
  try {
    await page.goto(`${docs.url}/index.html`)
    await expect(page.locator('.ghost-landing')).toBeVisible()
    await run()
  } finally {
    await docs.close()
  }
}

/** Scrolls natively so a section sits at a chosen offset. */
async function scrollSection(
  page: Page,
  id: SectionId,
  block: ScrollLogicalPosition,
): Promise<void> {
  await page.evaluate(
    ([sectionId, position]) => {
      document
        .getElementById(sectionId)
        ?.scrollIntoView({ behavior: 'instant', block: position })
    },
    [id, block] as const,
  )
}

/** Places the section's top edge `offset` px below the top of the viewport. */
async function scrollSectionTopTo(
  page: Page,
  id: SectionId,
  offset: number,
): Promise<void> {
  await page.evaluate(
    ([sectionId, topOffset]) => {
      const section = document.getElementById(sectionId)
      if (!section) return
      const top = section.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top: top - topOffset, behavior: 'instant' })
    },
    [id, offset] as const,
  )
}

test.describe('docs landing page', () => {
  test('home GhostLanding passes axe', async ({ page }) => {
    await page.setViewportSize(WIDE)
    // Axe checks the settled hero logo and the side rail.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await withLanding(page, async () => {
      const axe = await new AxeBuilder({ page })
        .include('.ghost-landing')
        .analyze()
      expect(axe.violations).toEqual([])
    })
  })

  test('every component category showcase passes axe', async ({ page }) => {
    await page.setViewportSize(DESKTOP)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await withLanding(page, async () => {
      const components = page.locator('#components')
      const tabs = components
        .getByRole('tablist', { name: 'Component categories' })
        .getByRole('tab')
      const count = await tabs.count()
      expect(count).toBeGreaterThan(1)

      for (let index = 0; index < count; index += 1) {
        const tab = tabs.nth(index)
        await tab.click()
        await expect(tab).toHaveAttribute('aria-selected', 'true')
        await expect(components.getByRole('tabpanel')).toHaveCount(1)
        // Each category links into the catalogue.
        await expect(
          components.getByRole('tabpanel').getByRole('link').first(),
        ).toHaveAttribute('href', /^\/components\//)
        const axe = await new AxeBuilder({ page })
          .include('#components')
          .analyze()
        expect(axe.violations).toEqual([])
      }
    })
  })

  /*
   * A reader should never see the end of one section and the start of the
   * next as two half pages. Short content is the case that used to slip:
   * the taller the window, the more sections fell short of it. The phone
   * viewport covers the other direction, where content outgrows the page
   * and the minimum must not clip it.
   */
  for (const viewport of [
    { name: 'desktop', ...DESKTOP },
    { name: 'tall desktop', width: 1920, height: 1400 },
    { name: 'phone', width: 390, height: 844 },
  ]) {
    test(`every section fills the page below the nav (${viewport.name})`, async ({
      page,
    }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      })
      // The hero logo stays at rest, so nothing on the page is moving.
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await withLanding(page, async () => {
        await expect(
          page.locator('.ghost-landing .ghost-example__status'),
        ).toHaveCount(0)

        const navBottom = await page
          .locator('.VPNav')
          .evaluate((nav) => nav.getBoundingClientRect().bottom)
        const pageHeight = viewport.height - navBottom

        for (const id of sectionIds) {
          const section = page.locator(`#${id}`)
          const { height, contentOverflow } = await section.evaluate(
            (element) => ({
              height: element.getBoundingClientRect().height,
              contentOverflow: element.scrollHeight - element.clientHeight,
            }),
          )
          expect(
            height,
            `#${id} is at least one page tall`,
          ).toBeGreaterThanOrEqual(pageHeight - 0.5)
          expect(contentOverflow, `#${id} contains its content`).toBe(0)

          // Parked under the nav, where a fragment link leaves it, the
          // section covers the rest of the viewport: the next one has not
          // started.
          await scrollSectionTopTo(page, id, navBottom)
          const box = await section.evaluate((element) => {
            const rect = element.getBoundingClientRect()
            return { top: rect.top, bottom: rect.bottom }
          })
          expect(Math.abs(box.top - navBottom)).toBeLessThanOrEqual(1)
          expect(box.bottom).toBeGreaterThanOrEqual(viewport.height - 0.5)
        }
      })
    })
  }

  test('progression GhostTabs exposes tabpanel and arrow keys move focus', async ({
    page,
  }) => {
    await withLanding(page, async () => {
      const progression = page.locator('#progression')
      await progression.scrollIntoViewIfNeeded()

      const list = progression.getByRole('tablist', {
        name: 'Progressive escape hatch examples',
      })
      const triggers = list.getByRole('tab')
      await expect(triggers).toHaveCount(4)

      const panels = progression.getByRole('tabpanel')
      await expect(panels).toHaveCount(1)

      await triggers.first().focus()
      await page.keyboard.press('ArrowDown')
      await expect(triggers.nth(1)).toBeFocused()
    })
  })

  for (const viewport of [{ width: 390, height: 844 }, DESKTOP]) {
    for (const appearance of ['light', 'dark'] as const) {
      test(`themed comparison comes first at ${String(viewport.width)}px in ${appearance}`, async ({
        page,
      }) => {
        await page.setViewportSize(viewport)
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.addInitScript((mode) => {
          localStorage.setItem('vitepress-theme-appearance', mode)
        }, appearance)

        await withLanding(page, async () => {
          await expect(page.locator('html')).toHaveAttribute(
            'data-ghost-mode',
            appearance,
          )
          const layers = page.locator('#layers')
          const themed = layers.locator('[data-landing-layer="themed"]')
          const headless = layers.locator('[data-landing-layer="headless"]')
          const tablists = layers.getByRole('tablist')
          await expect(tablists).toHaveCount(2)
          await expect(tablists.first()).toHaveAccessibleName('Project')
          await expect(tablists.last()).toHaveAccessibleName('Project')

          await expect
            .poll(async () => {
              const first = await themed.boundingBox()
              const second = await headless.boundingBox()
              if (!first || !second) return false
              return viewport.width === DESKTOP.width
                ? first.x + first.width <= second.x
                : first.y + first.height <= second.y
            })
            .toBe(true)

          await layers
            .getByRole('button', { name: 'Tabs', exact: true })
            .focus()
          await page.keyboard.press('Tab')
          await expect(
            themed.getByRole('tab', { name: 'Overview' }),
          ).toBeFocused()
        })
      })
    }
  }

  for (const viewport of [DESKTOP, { width: 390, height: 844 }]) {
    test(`the hero layer switch keeps focus and tab state at ${String(viewport.width)}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport)
      await withLanding(page, async () => {
        const hero = page.locator('#hero')
        const demo = hero.getByRole('region', {
          name: 'One component, two layers',
        })
        const layerSwitch = demo.getByRole('group', { name: 'Component layer' })
        const themedOption = layerSwitch.getByRole('button', { name: 'Themed' })
        const headlessOption = layerSwitch.getByRole('button', {
          name: 'Headless',
        })
        const importLine = demo.locator('[aria-live="polite"]')
        const tabs = demo.getByRole('tablist', { name: 'Project' })

        await expect(themedOption).toHaveAttribute('aria-pressed', 'true')
        await expect(importLine).toHaveText(
          "import { GhostTabs } from '@ghostvue/themes'",
        )

        // Pick a non-default tab by keyboard so there is state to keep.
        await tabs.getByRole('tab', { name: 'Overview' }).focus()
        await page.keyboard.press('ArrowRight')
        await expect(tabs.getByRole('tab', { name: 'Members' })).toBeFocused()
        await expect(
          tabs.getByRole('tab', { name: 'Members' }),
        ).toHaveAttribute('aria-selected', 'true')

        // Switch to the headless layer by keyboard.
        await themedOption.focus()
        await page.keyboard.press('ArrowRight')
        await expect(headlessOption).toBeFocused()
        await page.keyboard.press('Space')
        await expect(headlessOption).toHaveAttribute('aria-pressed', 'true')
        await expect(themedOption).toHaveAttribute('aria-pressed', 'false')
        await expect(demo).toHaveAttribute(
          'data-landing-hero-layer',
          'headless',
        )
        await expect(importLine).toHaveText(
          "import { GhostTabs } from '@ghostvue/vue'",
        )
        // Focus stays on the switch, and the selected tab survives the swap.
        await expect(headlessOption).toBeFocused()
        await expect(
          tabs.getByRole('tab', { name: 'Members' }),
        ).toHaveAttribute('aria-selected', 'true')
        await expect(demo.getByRole('tabpanel')).toHaveText(
          'Invite collaborators and manage roles.',
        )

        // The headless tabs still work from the keyboard.
        await tabs.getByRole('tab', { name: 'Members' }).focus()
        await page.keyboard.press('ArrowRight')
        await expect(
          tabs.getByRole('tab', { name: 'Audit log' }),
        ).toHaveAttribute('aria-selected', 'true')

        // And back to themed, keeping the newer selection.
        await headlessOption.focus()
        await page.keyboard.press('ArrowLeft')
        await expect(themedOption).toBeFocused()
        await page.keyboard.press('Enter')
        await expect(themedOption).toHaveAttribute('aria-pressed', 'true')
        await expect(themedOption).toBeFocused()
        await expect(importLine).toHaveText(
          "import { GhostTabs } from '@ghostvue/themes'",
        )
        await expect(
          tabs.getByRole('tab', { name: 'Audit log' }),
        ).toHaveAttribute('aria-selected', 'true')

        // Neither layer makes the page scroll sideways.
        for (const option of [headlessOption, themedOption]) {
          await option.click()
          await expect(option).toHaveAttribute('aria-pressed', 'true')
          const overflow = await page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          )
          expect(overflow).toBeLessThanOrEqual(0)
        }
      })
    })
  }

  test('the comparison picker changes both examples and imports by keyboard', async ({
    page,
  }) => {
    await withLanding(page, async () => {
      const layers = page.locator('#layers')
      await layers.scrollIntoViewIfNeeded()
      const headless = layers.locator('[data-landing-layer="headless"]')
      const themed = layers.locator('[data-landing-layer="themed"]')

      const picker = layers.getByRole('group', {
        name: 'Component to compare',
      })
      const tabsOption = picker.getByRole('button', { name: 'Tabs' })
      const switchOption = picker.getByRole('button', { name: 'Switch' })

      await tabsOption.focus()
      await page.keyboard.press('ArrowRight')
      await expect(switchOption).toBeFocused()
      await expect(tabsOption).toHaveAttribute('aria-pressed', 'true')
      await page.keyboard.press('Space')
      await expect(switchOption).toHaveAttribute('aria-pressed', 'true')
      await expect(themed).toContainText(
        "import { GhostSwitch } from '@ghostvue/themes'",
      )
      await expect(headless).toContainText(
        "import { GhostSwitch } from '@ghostvue/vue'",
      )

      await page.keyboard.press('Tab')
      await expect(
        themed.getByRole('switch', { name: 'Dark mode' }),
      ).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(
        themed.getByRole('switch', { name: 'Danger alerts' }),
      ).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(
        headless.getByRole('switch', { name: 'Dark mode' }),
      ).toBeFocused()

      await switchOption.focus()
      for (const [key, label] of [
        ['ArrowRight', 'Checkbox'],
        ['End', 'Button'],
        ['Home', 'Tabs'],
      ] as const) {
        await page.keyboard.press(key)
        const option = picker.getByRole('button', { name: label, exact: true })
        await expect(option).toBeFocused()
        await page.keyboard.press('Enter')
        await expect(option).toHaveAttribute('aria-pressed', 'true')
        await expect(themed).toContainText(
          `import { Ghost${label} } from '@ghostvue/themes'`,
        )
        await expect(headless).toContainText(
          `import { Ghost${label} } from '@ghostvue/vue'`,
        )
      }
    })
  })

  /*
   * The headless side must read as a team's own design, not as unstyled
   * markup, and the CSS printed beside it must be the CSS that styles it.
   * For every tab this reads the injected <style> and the printed snippet
   * back from the page, requires the snippet verbatim inside the style, and
   * then proves each printed rule is scoped by a consumer-owned class and
   * targets the public hooks, matches a real part in the preview, and changes
   * that part's computed style. The class scope keeps a copied snippet from
   * restyling other primitives that share parts such as `root`.
   */
  test('every headless comparison is styled by the consumer CSS it prints', async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP)
    await withLanding(page, async () => {
      const layers = page.locator('#layers')
      await layers.scrollIntoViewIfNeeded()
      const headless = layers.locator('[data-landing-layer="headless"]')
      const picker = layers.getByRole('group', {
        name: 'Component to compare',
      })

      for (const [label, id] of [
        ['Tabs', 'tabs'],
        ['Switch', 'switch'],
        ['Checkbox', 'checkbox'],
        ['Button', 'button'],
      ] as const) {
        await picker.getByRole('button', { name: label, exact: true }).click()
        const preview = headless.locator(
          `[data-landing-consumer-preview="${id}"]`,
        )
        await expect(preview).toHaveCount(1)
        await expect(headless).toContainText(
          `import { Ghost${label} } from '@ghostvue/vue'`,
        )

        const shown = await headless
          .locator('[data-landing-consumer-source]')
          .textContent()
        const styles = preview.locator('style[data-landing-consumer-css]')
        await expect(styles).toHaveCount(1)
        const applied = await styles.textContent()
        expect(shown, `${label} prints its CSS`).toBeTruthy()
        expect(applied, `${label} applies the printed CSS`).toContain(shown)

        const rules = await preview.evaluate((root, source) => {
          const style = root.querySelector('style')
          const sheet = style?.sheet
          if (!sheet) throw new Error('consumer <style> has no stylesheet')
          const printed = new CSSStyleSheet()
          printed.replaceSync(source)
          return Array.from(printed.cssRules)
            .filter((rule) => rule instanceof CSSStyleRule)
            .map((rule) => {
              const properties = Array.from(rule.style)
              const targets = Array.from(
                root.querySelectorAll(rule.selectorText),
              )
              const read = (): string[][] =>
                targets.map((target) => {
                  const computed = getComputedStyle(target)
                  return properties.map((name) =>
                    computed.getPropertyValue(name),
                  )
                })
              const styled = read()
              sheet.disabled = true
              const unstyled = read()
              sheet.disabled = false
              return {
                selector: rule.selectorText,
                matches: targets.length,
                changed: styled.some(
                  (values, index) =>
                    values.join('|') !== unstyled[index]?.join('|'),
                ),
              }
            })
        }, shown ?? '')

        expect(rules.length, `${label} prints CSS rules`).toBeGreaterThan(1)
        expect(
          rules.some((rule) => rule.selector.includes('data-state')),
          `${label} styles a data-state`,
        ).toBe(true)
        for (const rule of rules) {
          expect(
            rule.selector,
            `${label} is class-scoped and targets public hooks`,
          ).toMatch(new RegExp(`^\\.my-${id} ?\\[data-(part|state)=`))
          expect(
            rule.matches,
            `${label} ${rule.selector} matches`,
          ).toBeGreaterThan(0)
          expect(rule.changed, `${label} ${rule.selector} applies`).toBe(true)
        }
      }
    })
  })

  /*
   * Fill- and shadow-only states disappear when forced colors repaint
   * backgrounds, so the printed Tabs and Checkbox snippets carry a
   * forced-colors block. Under emulated forced colors the active tab and the
   * checked and mixed checkboxes must still paint differently from their
   * resting siblings.
   */
  test('consumer-styled states stay distinct in forced colors', async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP)
    await page.emulateMedia({ forcedColors: 'active' })
    await withLanding(page, async () => {
      const layers = page.locator('#layers')
      await layers.scrollIntoViewIfNeeded()
      const picker = layers.getByRole('group', {
        name: 'Component to compare',
      })
      const paint = (selector: string) =>
        layers.locator(selector).evaluateAll((parts) =>
          parts.map((part) => {
            const computed = getComputedStyle(part)
            return `${computed.backgroundColor} ${computed.backgroundImage}`
          }),
        )

      await picker.getByRole('button', { name: 'Tabs', exact: true }).click()
      const active = await paint(
        '[data-landing-consumer-preview="tabs"] [data-part="trigger"][data-state="active"]',
      )
      const inactive = await paint(
        '[data-landing-consumer-preview="tabs"] [data-part="trigger"][data-state="inactive"]',
      )
      expect(active).toHaveLength(1)
      expect(inactive.length).toBeGreaterThan(0)
      for (const resting of inactive) expect(active[0]).not.toBe(resting)

      await picker
        .getByRole('button', { name: 'Checkbox', exact: true })
        .click()
      // An unchecked GhostCheckbox carries no data-state at all.
      const boxes = (state: string) =>
        paint(
          `[data-landing-consumer-preview="checkbox"] [data-part="root"]${state}`,
        )
      const [unchecked, checked, mixed] = await Promise.all([
        boxes(':not([data-state])'),
        boxes('[data-state="checked"]'),
        boxes('[data-state="indeterminate"]'),
      ])
      expect(unchecked).toHaveLength(1)
      expect(checked).toHaveLength(1)
      expect(mixed).toHaveLength(1)
      expect(new Set([unchecked[0], checked[0], mixed[0]]).size).toBe(3)
    })
  })

  test.describe('theme switching', () => {
    const themes = ['default', 'calm', 'vibrant', 'mono'] as const
    const themeLabels = {
      default: 'Default',
      calm: 'Calm',
      vibrant: 'Vibrant',
      mono: 'Mono',
    } as const

    /**
     * Counts `document.startViewTransition` calls on `<html>`, so a test can
     * tell a crossfaded switch from an instant one without timing anything.
     */
    async function countViewTransitions(page: Page): Promise<void> {
      await page.addInitScript(() => {
        if (typeof document.startViewTransition !== 'function') return
        const start = document.startViewTransition.bind(document)
        document.startViewTransition = (
          ...args: Parameters<typeof start>
        ): ReturnType<typeof start> => {
          const root = document.documentElement
          const count = Number(root.dataset.viewTransitions ?? '0')
          root.dataset.viewTransitions = String(count + 1)
          return start(...args)
        }
      })
    }

    test('flagship and appearance switches crossfade', async ({ page }) => {
      await page.setViewportSize(DESKTOP)
      await page.emulateMedia({ colorScheme: 'light' })
      await countViewTransitions(page)
      await withLanding(page, async () => {
        const theming = page.locator('#theming')
        await theming.scrollIntoViewIfNeeded()
        const root = page.locator('html')
        // Restoring the theme on load is not a switch and must not animate.
        await expect(root).not.toHaveAttribute('data-view-transitions')

        await theming
          .getByRole('group', { name: 'Flagship theme' })
          .getByRole('button', { name: 'Vibrant' })
          .click()
        await expect(root).toHaveAttribute('data-ghost-theme', 'vibrant')
        await expect(root).toHaveAttribute('data-view-transitions', '1')

        // The nav switcher shares the helper, so it crossfades too.
        await page.getByTestId('docs-theme-mono').first().click()
        await expect(root).toHaveAttribute('data-ghost-theme', 'mono')
        await expect(root).toHaveAttribute('data-view-transitions', '2')

        await theming.getByRole('switch', { name: 'Dark appearance' }).click()
        await expect(root).toHaveAttribute('data-ghost-mode', 'dark')
        await expect(root).toHaveAttribute('data-view-transitions', '3')
      })
    })

    test('quick switches inside one crossfade end on the last theme', async ({
      page,
    }) => {
      await page.setViewportSize(DESKTOP)
      await withLanding(page, async () => {
        const theming = page.locator('#theming')
        await theming.scrollIntoViewIfNeeded()
        const group = theming.getByRole('group', { name: 'Flagship theme' })
        // No waiting between clicks: each lands while the previous crossfade
        // is still running, which only works if the page stays clickable.
        await group.getByRole('button', { name: 'Vibrant' }).click()
        await group.getByRole('button', { name: 'Mono' }).click()
        await group.getByRole('button', { name: 'Default' }).click()

        const root = page.locator('html')
        await expect(root).toHaveAttribute('data-ghost-theme', 'default')
        await expect(
          group.getByRole('button', { name: 'Default' }),
        ).toHaveAttribute('aria-pressed', 'true')
        expect(
          await page.evaluate(() => localStorage.getItem('ghost-docs-theme')),
        ).toBe('default')
        // Still the last theme once every crossfade has finished. Only the
        // crossfade's own animations are awaited: the page also runs idle
        // and scroll-driven animations that never finish.
        await expect
          .poll(() =>
            page.evaluate(
              () =>
                document
                  .getAnimations()
                  .filter(
                    (item) =>
                      item.effect instanceof KeyframeEffect &&
                      (item.effect.pseudoElement ?? '').startsWith(
                        '::view-transition',
                      ),
                  ).length,
            ),
          )
          .toBe(0)
        await expect(root).toHaveAttribute('data-ghost-theme', 'default')
      })
    })

    test('reduced motion switches the theme without a view transition', async ({
      page,
    }) => {
      await page.setViewportSize(DESKTOP)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await countViewTransitions(page)
      await withLanding(page, async () => {
        const theming = page.locator('#theming')
        await theming.scrollIntoViewIfNeeded()
        await theming
          .getByRole('group', { name: 'Flagship theme' })
          .getByRole('button', { name: 'Vibrant' })
          .click()
        const root = page.locator('html')
        await expect(root).toHaveAttribute('data-ghost-theme', 'vibrant')
        await expect(root).not.toHaveAttribute('data-view-transitions')
      })
    })

    test('the page keeps its layout across flagship themes', async ({
      page,
    }) => {
      await page.setViewportSize(DESKTOP)
      // Instant switches: this measures layout, not the crossfade.
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await withLanding(page, async () => {
        const theming = page.locator('#theming')
        await theming.scrollIntoViewIfNeeded()
        await expect(theming.locator('.ghost-example__status')).toHaveCount(0)
        const group = theming.getByRole('group', { name: 'Flagship theme' })

        /*
         * Size and document position of both theming demos, plus the page
         * height. `calm` defaults to compact density and the other flagships
         * to comfortable, so without the page's density pin all of these
         * changed with the theme.
         */
        const measure = () =>
          page.evaluate(() => ({
            demos: Array.from(
              document.querySelectorAll('#theming [data-landing-example]'),
            ).map((element) => {
              const box = element.getBoundingClientRect()
              return {
                top: Math.round(box.top + window.scrollY),
                left: Math.round(box.left),
                width: Math.round(box.width),
                height: Math.round(box.height),
              }
            }),
            pageHeight: document.documentElement.scrollHeight,
          }))

        await group.getByRole('button', { name: themeLabels.calm }).click()
        await expect(page.locator('html')).toHaveAttribute(
          'data-ghost-theme',
          'calm',
        )
        const atCalm = await measure()
        expect(atCalm.demos).toHaveLength(2)

        for (const theme of themes) {
          await group.getByRole('button', { name: themeLabels[theme] }).click()
          await expect(page.locator('html')).toHaveAttribute(
            'data-ghost-theme',
            theme,
          )
          expect(await measure(), `layout under ${theme}`).toEqual(atCalm)
        }
      })
    })
  })

  test('theming controls switch the flagship theme and appearance', async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP)
    await page.emulateMedia({ colorScheme: 'light' })
    await withLanding(page, async () => {
      const theming = page.locator('#theming')
      await theming.scrollIntoViewIfNeeded()
      const root = page.locator('html')

      const vibrant = theming
        .getByRole('group', { name: 'Flagship theme' })
        .getByRole('button', { name: 'Vibrant' })
      await vibrant.click()
      await expect(vibrant).toHaveAttribute('aria-pressed', 'true')
      await expect(root).toHaveAttribute('data-ghost-theme', 'vibrant')
      await expect(
        page.locator('#layers [data-landing-layer="themed"]'),
      ).toContainText('@ghostvue/themes · vibrant')
      // The nav switcher reads the same state.
      await expect(
        page.getByTestId('docs-theme-vibrant').first(),
      ).toHaveAttribute('aria-checked', 'true')

      const dark = theming.getByRole('switch', { name: 'Dark appearance' })
      await expect(dark).toHaveAttribute('aria-checked', 'false')
      await dark.click()
      await expect(root).toHaveClass(/dark/)
      await expect(root).toHaveAttribute('data-ghost-mode', 'dark')
      await expect(dark).toHaveAttribute('aria-checked', 'true')
    })
  })

  test.describe('section rail', () => {
    test.use({ viewport: WIDE })

    test('tracks the active link and split-flap number in both directions', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await withLanding(page, async () => {
        const rail = sectionRail(page)
        const number = sectionNumber(page)
        const overview = rail.getByRole('link', { name: 'Overview' })
        await expect(rail.getByRole('link')).toHaveCount(sectionIds.length)
        await expect(number).toBeInViewport()
        await overview.focus()

        for (const [id, name, position] of [
          ['hero', 'Overview', '01'],
          ['theming', 'Theming', '04'],
          ['get-started', 'Get started', '07'],
          ['progression', 'Escape hatches', '03'],
        ] as const) {
          await scrollSection(page, id, 'start')
          const activeLink = rail.getByRole('link', { name })
          await expect(activeLink).toHaveAttribute('aria-current', 'location')
          await expect(rail.locator('[aria-current="location"]')).toHaveCount(1)
          await expect(number).toHaveAttribute('data-value', position)
          await expect(number).not.toHaveAttribute('data-flip')
          const digits = await number
            .locator(
              '.ghost-landing-number__half--top .ghost-landing-number__glyph',
            )
            .allTextContents()
          expect(digits.join('')).toBe(position)
        }

        await expect(overview).toBeFocused()
        await expect(page).toHaveURL(/\/index\.html$/)
      })
    })

    test('the ghost travels between markers while the same section is active', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await withLanding(page, async () => {
        const rail = sectionRail(page)
        const ghost = rail.locator('.ghost-landing-rail__ghost')
        const traveller = rail.locator('.ghost-landing-rail__traveller')
        const overview = rail.getByRole('link', { name: 'Overview' })
        const nextMarker = rail.getByRole('link', {
          name: 'Headless or themed',
        })
        const top = () =>
          traveller.evaluate((element) => element.getBoundingClientRect().top)
        await expect(ghost).toBeInViewport()
        await expect(overview).toHaveAttribute('aria-current', 'location')
        const start = await top()
        const nextCenter = await nextMarker.evaluate((element) => {
          const box = element.getBoundingClientRect()
          return box.top + box.height / 2
        })
        const step = await page
          .locator('#hero')
          .evaluate((element) => element.getBoundingClientRect().height / 8)
        await scrollSectionTopTo(page, 'hero', -step)
        await expect.poll(top).toBeGreaterThan(start + 1)
        const first = await top()
        await scrollSectionTopTo(page, 'hero', -step * 2)
        await expect.poll(top).toBeGreaterThan(first + 1)
        expect(await top()).toBeLessThan(nextCenter)
        await expect(overview).toHaveAttribute('aria-current', 'location')
        await expect(sectionNumber(page)).toHaveAttribute('data-value', '01')
      })
    })

    test('the ghost follows the page scroll like the scrollbar thumb', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await withLanding(page, async () => {
        const rail = sectionRail(page)
        await expect(rail.locator('.ghost-landing-rail__ghost')).toBeVisible()
        // How far along the thread the ghost is, and how far the page is.
        const positions = () =>
          rail.evaluate((element) => {
            const thread = element
              .querySelector('.ghost-landing-rail__thread')
              ?.getBoundingClientRect()
            const traveller = element
              .querySelector('.ghost-landing-rail__traveller')
              ?.getBoundingClientRect()
            const root = document.documentElement
            return {
              ghost:
                thread && traveller
                  ? (traveller.top - thread.top) / thread.height
                  : Number.NaN,
              page: window.scrollY / (root.scrollHeight - root.clientHeight),
            }
          })
        for (const fraction of [0, 0.25, 0.5, 0.75, 1]) {
          await page.evaluate((at) => {
            const root = document.documentElement
            window.scrollTo({
              top: (root.scrollHeight - root.clientHeight) * at,
              behavior: 'instant',
            })
          }, fraction)
          await expect
            .poll(async () => {
              const { ghost, page: scrolled } = await positions()
              return Math.abs(ghost - scrolled)
            })
            .toBeLessThan(0.01)
        }
        // The track spans the viewport below the nav, like the scrollbar.
        const box = await rail.boundingBox()
        const viewport = page.viewportSize()
        if (!box || !viewport) throw new Error('Expected a visible rail')
        expect(box.y).toBeLessThan(100)
        expect(box.y + box.height).toBeGreaterThan(viewport.height - 20)
      })
    })

    test('each marker sits where its section link scrolls the page', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await withLanding(page, async () => {
        const rail = sectionRail(page)
        const traveller = rail.locator('.ghost-landing-rail__traveller')
        for (const [id, name] of [
          ['layers', 'Headless or themed'],
          ['theming', 'Theming'],
          ['tooling', 'Agents and tooling'],
        ] as const) {
          await scrollSection(page, id, 'start')
          const marker = rail
            .getByRole('link', { name })
            .locator('.ghost-landing-rail__marker')
          await expect
            .poll(async () => {
              const [ghostTop, markerBox] = await Promise.all([
                traveller.evaluate(
                  (element) => element.getBoundingClientRect().top,
                ),
                marker.boundingBox(),
              ])
              if (!markerBox) return Number.POSITIVE_INFINITY
              return Math.abs(ghostTop - (markerBox.y + markerBox.height / 2))
            }, `ghost on the ${name} marker`)
            .toBeLessThanOrEqual(2)
        }
        // Markers keep the page's order from top to bottom.
        const centres = await rail
          .locator('.ghost-landing-rail__marker')
          .evaluateAll((markers) =>
            markers.map((marker) => marker.getBoundingClientRect().top),
          )
        expect(centres).toEqual([...centres].sort((a, b) => a - b))
      })
    })

    for (const appearance of ['light', 'dark'] as const) {
      test(`the rail ghost has the logo's eye colour (${appearance})`, async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme: appearance })
        await page.addInitScript((mode) => {
          localStorage.setItem('vitepress-theme-appearance', mode)
        }, appearance)
        await withLanding(page, async () => {
          for (const flagship of ['default', 'calm', 'vibrant', 'mono']) {
            const eyes = await page.evaluate((theme) => {
              document.documentElement.setAttribute('data-ghost-theme', theme)
              const fill = (selector: string) => {
                const element = document.querySelector(selector)
                return element ? getComputedStyle(element).fill : ''
              }
              return {
                logo: fill('.ghost-nav-logo circle'),
                rail: fill('.ghost-landing-rail__ghost-eyes'),
              }
            }, flagship)
            expect(eyes.logo, flagship).not.toBe('')
            expect(eyes.rail, flagship).toBe(eyes.logo)
          }
        })
      })
    }

    test('the changed counter digit flips forward and backward', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await withLanding(page, async () => {
        const number = sectionNumber(page)
        const flaps = number.locator('.ghost-landing-number__flap')
        // Hold the two faces long enough to observe the direction on a slow run.
        await page.addStyleTag({
          content:
            '.ghost-landing-number__flap { animation-play-state: paused !important; }',
        })
        await scrollSection(page, 'layers', 'start')
        await expect(number).toHaveAttribute('data-flip', 'forward')
        await expect(flaps).toHaveCount(2)
        await number.evaluate((element) => {
          for (const animation of element.getAnimations({ subtree: true })) {
            animation.finish()
          }
        })
        await expect(number).not.toHaveAttribute('data-flip')
        await scrollSection(page, 'hero', 'start')
        await expect(number).toHaveAttribute('data-flip', 'backward')
        await expect(flaps).toHaveCount(2)
      })
    })

    test('keyboard navigation focuses the section and replays the hero on Overview', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await withLanding(page, async () => {
        await expect(mark(page)).toHaveAttribute('data-landing-mark', 'playing')
        await expect.poll(() => heroAnimationNames(page)).toEqual([])

        const rail = sectionRail(page)
        const overview = rail.getByRole('link', { name: 'Overview' })
        const layers = rail.getByRole('link', { name: 'Headless or themed' })
        await overview.focus()
        await page.keyboard.press('Tab')
        await expect(layers).toBeFocused()
        await expect(layers.locator('.ghost-landing-rail__label')).toHaveCSS(
          'opacity',
          '1',
        )
        await page.keyboard.press('Enter')
        await expect(page.locator('#layers')).toBeFocused()
        await expect(page).toHaveURL(/#layers$/)
        await expect(layers).toHaveAttribute('aria-current', 'location')
        expect(await heroAnimationNames(page)).toEqual([])

        // Start far enough away to observe intermediate scroll positions and
        // distinguish a replay on arrival from one that starts off screen.
        await scrollSection(page, 'get-started', 'start')
        await expect(mark(page)).not.toBeInViewport()
        const trip = await page.evaluateHandle(() => {
          const start = window.scrollY
          const trace = { travelled: false, starts: [] as string[] }
          window.addEventListener('scroll', () => {
            if (window.scrollY > 0 && window.scrollY < start)
              trace.travelled = true
          })
          document.addEventListener('animationstart', (event) => {
            const artwork =
              event.target instanceof Element &&
              event.target.closest('.ghost-landing-mark')
            const hero = artwork && artwork.closest('section')
            if (!artwork || !hero) return
            const box = artwork.getBoundingClientRect()
            const clearance = Number.parseFloat(
              getComputedStyle(hero).scrollMarginTop,
            )
            const visible =
              box.top >= clearance - 1 && box.bottom <= window.innerHeight + 1
            trace.starts.push(visible ? event.animationName : 'off screen')
          })
          return trace
        })
        await overview.focus()
        await page.keyboard.press('Enter')
        await expect(page.locator('#hero')).toBeFocused()
        await expect(page).toHaveURL(/#hero$/)
        await expect(overview).toHaveAttribute('aria-current', 'location')
        await expect
          .poll(() => trip.jsonValue())
          .toEqual({
            travelled: true,
            starts: ['ghost-landing-mark-twirl', 'ghost-landing-mark-wink'],
          })
      })
    })

    test('interrupting the return to Overview cancels its pending replay', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await withLanding(page, async () => {
        await expect(mark(page)).toHaveAttribute('data-landing-mark', 'playing')
        await expect.poll(() => heroAnimationNames(page)).toEqual([])
        await scrollSection(page, 'get-started', 'start')
        const original = await mark(page).evaluateHandle((element) => element)
        await sectionRail(page).getByRole('link', { name: 'Overview' }).click()
        await page.mouse.wheel(0, 800)
        await expect(mark(page)).not.toBeInViewport()
        // Returning by ordinary scrolling after the interruption must leave
        // the resting artwork intact, even after visibility observers run.
        await scrollSection(page, 'hero', 'start')
        await expect(mark(page)).toBeInViewport({ ratio: 1 })
        await page.evaluate(
          () =>
            new Promise<void>((resolve) => {
              requestAnimationFrame(() =>
                requestAnimationFrame(() => {
                  resolve()
                }),
              )
            }),
        )
        expect(await original.evaluate((element) => element.isConnected)).toBe(
          true,
        )
        expect(await heroAnimationNames(page)).toEqual([])
      })
    })
  })

  test.describe('hero mark', () => {
    test.use({ viewport: DESKTOP })

    test('twirls and winks on load and stays at rest during passive scrolling', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await withLanding(page, async () => {
        await expect(mark(page)).toHaveAttribute('data-landing-mark', 'playing')
        expect(await heroAnimationNames(page)).toEqual([
          'ghost-landing-mark-twirl',
          'ghost-landing-mark-wink',
        ])
        await mark(page).evaluate((element) =>
          Promise.all(
            element
              .getAnimations({ subtree: true })
              .map((animation) => animation.finished),
          ),
        )

        // A passive return leaves the artwork at rest.
        await scrollSection(page, 'theming', 'start')
        await page.evaluate(() => {
          window.scrollTo({ top: 0, behavior: 'instant' })
        })
        await expect(mark(page)).toHaveAttribute('data-landing-mark', 'playing')
        expect(await heroAnimationNames(page)).toEqual([])
      })
    })

    test('ends on the resting pose with one accessible image', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await withLanding(page, async () => {
        await expect(mark(page)).toHaveAttribute('data-landing-mark', 'playing')
        await expect(
          page.locator('#hero').getByRole('img', {
            name: 'GhostVue Phantom V logo',
          }),
        ).toHaveCount(1)
        // Nothing fills forwards: once finished, no transform is left over.
        await mark(page).evaluate((element) =>
          Promise.all(
            element
              .getAnimations({ subtree: true })
              .map((animation) => animation.finished),
          ),
        )
        expect(
          await mark(page).evaluate((element) =>
            [
              element.querySelector('.ghost-landing-mark__turn'),
              element.querySelector('.ghost-landing-mark__wink'),
            ].map((part) => (part ? getComputedStyle(part).transform : '')),
          ),
        ).toEqual(['none', 'none'])
      })
    })

    test('stays still under reduced motion', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await withLanding(page, async () => {
        await expect(page.locator('.ghost-landing')).toHaveAttribute(
          'data-landing-motion',
          'static',
        )
        await expect(mark(page)).not.toHaveAttribute('data-landing-mark')
        expect(
          await mark(page).evaluate(
            (element) => element.getAnimations({ subtree: true }).length,
          ),
        ).toBe(0)

        const rail = sectionRail(page)
        const theming = rail.getByRole('link', { name: 'Theming' })
        // Observe the same click, after the anchor's handler: a native smooth
        // scroll would still be at the hero when the click bubbles here.
        const click = await page
          .locator('#theming')
          .evaluateHandle((section) => {
            const result = { landed: false }
            document.addEventListener(
              'click',
              () => {
                const clearance = Number.parseFloat(
                  getComputedStyle(section).scrollMarginTop,
                )
                result.landed =
                  Math.abs(section.getBoundingClientRect().top - clearance) <= 1
              },
              { once: true },
            )
            return result
          })
        await theming.click()
        expect(await click.jsonValue()).toEqual({ landed: true })
        await expect(theming).toHaveAttribute('aria-current', 'location')
        const number = sectionNumber(page)
        await expect(number).toHaveAttribute('data-value', '04')
        await expect(number).not.toHaveAttribute('data-flip')
        await expect(number.locator('.ghost-landing-number__flap')).toHaveCount(
          0,
        )
        await expect(
          rail.locator('.ghost-landing-rail__traveller'),
        ).toBeHidden()
        expect(
          await rail.evaluate(
            (element) => element.getAnimations({ subtree: true }).length,
          ),
        ).toBe(0)
        await rail.getByRole('link', { name: 'Overview' }).click()
        await expect(page.locator('#hero')).toBeFocused()
        await expect(mark(page)).not.toHaveAttribute('data-landing-mark')
        expect(await heroAnimationNames(page)).toEqual([])
      })
    })
  })

  test.describe('page chrome', () => {
    test.use({ viewport: DESKTOP })

    test('paints a static glow on the hero and closing backgrounds', async ({
      page,
    }) => {
      await withLanding(page, async () => {
        for (const id of sectionIds) {
          await expect(page.locator(`#${id}`)).toHaveCSS(
            'background-image',
            id === 'hero' || id === 'get-started' ? /^radial-gradient/ : 'none',
          )
        }
      })
    })

    test('every section headline stands alone, with no eyebrow above it', async ({
      page,
    }) => {
      await withLanding(page, async () => {
        const headers = page.locator('.ghost-landing__header')
        await expect(headers).toHaveCount(sectionIds.length - 1)
        const firstChildren = await headers.evaluateAll((elements) =>
          elements.map((header) => header.firstElementChild?.tagName),
        )
        expect(firstChildren.every((tag) => tag === 'H2')).toBe(true)
      })
    })

    test('hero and closing call to action are left-aligned', async ({
      page,
    }) => {
      // The hero logo stays at rest, so nothing on the page is moving.
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await withLanding(page, async () => {
        for (const id of ['hero', 'get-started'] as const) {
          const section = page.locator(`#${id}`)
          const heading = section.getByRole('heading').first()
          const primary = section.locator('a[data-appearance="button"]').first()
          const [headingBox, primaryBox] = await Promise.all([
            heading.boundingBox(),
            primary.boundingBox(),
          ])
          expect(headingBox).not.toBeNull()
          expect(primaryBox).not.toBeNull()
          if (!headingBox || !primaryBox) return
          // The call to action starts on the headline's left edge.
          expect(Math.abs(primaryBox.x - headingBox.x)).toBeLessThanOrEqual(1)
          await expect(heading).toHaveCSS('text-align', 'start')
        }

        // Both share the left edge of every other section's headline.
        const lefts = await page
          .locator('.ghost-landing h1, .ghost-landing__header h2')
          .evaluateAll((headings) =>
            headings.map((heading) =>
              Math.round(heading.getBoundingClientRect().left),
            ),
          )
        expect(new Set(lefts).size).toBe(1)
      })
    })

    test('page actions use the solid and outline button variants only', async ({
      page,
    }) => {
      await withLanding(page, async () => {
        const actions = page.locator(
          ':is(.ghost-landing__actions, .ghost-landing__section-actions, .ghost-landing__closing-actions) a',
        )
        await expect(actions).toHaveCount(5)
        const variants = await actions.evaluateAll((links) =>
          links.map((link) => ({
            appearance: link.getAttribute('data-appearance'),
            variant: link.getAttribute('data-variant') ?? 'solid',
          })),
        )
        for (const { appearance, variant } of variants) {
          expect(appearance).toBe('button')
          expect(['solid', 'outline']).toContain(variant)
        }
      })
    })

    for (const width of [390, 852, DESKTOP.width]) {
      test(`rail and number stay in the right gutter at ${String(width)}px`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 })
        await page.emulateMedia({ reducedMotion: 'no-preference' })
        await withLanding(page, async () => {
          const rail = sectionRail(page)
          const number = sectionNumber(page)
          await expect(rail).toHaveCSS('position', 'fixed')
          await expect(
            rail.locator('.ghost-landing-rail__ghost'),
          ).toBeInViewport()
          await expect(number).toBeInViewport()
          await expect(number).toHaveCSS('position', 'fixed')
          await expect(number).toHaveCSS('pointer-events', 'none')
          await expect(
            page.locator('.ghost-landing-number-layer'),
          ).toHaveAttribute('aria-hidden', 'true')
          const [railBox, numberBox] = await Promise.all([
            rail.boundingBox(),
            number.boundingBox(),
          ])
          if (!railBox || !numberBox)
            throw new Error('Expected a visible rail and number')
          expect(railBox.x).toBeGreaterThan(width * 0.75)
          expect(railBox.x + railBox.width).toBeLessThanOrEqual(width)
          expect(railBox.width).toBeLessThan(100)
          expect(numberBox.x + numberBox.width / 2).toBeGreaterThan(width / 2)
          expect(numberBox.y).toBeGreaterThan(0)
          // The number never sits on the rail: beside its column on wide
          // screens, above its first marker in the compact gutter.
          const apart =
            numberBox.x + numberBox.width <= railBox.x ||
            numberBox.y + numberBox.height <= railBox.y
          expect(apart).toBe(true)
          expect(numberBox.height).toBeGreaterThanOrEqual(24)
          expect(
            await number.evaluate((element) =>
              Number(getComputedStyle(element).opacity),
            ),
          ).toBeGreaterThan(0)

          const theming = rail.getByRole('link', { name: 'Theming' })
          await theming.click()
          await expect(page.locator('#theming')).toBeFocused()
          await expect(theming).toHaveAttribute('aria-current', 'location')
          await expect(number).toHaveAttribute('data-value', '04')
          expect(await rail.boundingBox()).toEqual(railBox)
          const overflow = await page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          )
          expect(overflow).toBeLessThanOrEqual(1)
        })
      })
    }
  })

  test.describe('section motion', () => {
    test.use({ viewport: DESKTOP })

    /*
     * Every block of section content, wherever it sits in a section's
     * layout. Any element with `data-reveal` is included too, so a per-element
     * reveal added later is checked by the same rule.
     */
    const CONTENT = [
      '.ghost-landing__section [data-reveal]',
      '.ghost-landing__section .ghost-landing__inner > *',
      '.ghost-landing__section .ghost-landing__inner > * > *',
      '.ghost-landing__section :is(h1, h2, h3, p, pre, li)',
    ].join(', ')

    /**
     * Returns every content element that overlaps the reading band (the
     * middle fifth of the viewport below the fixed nav) and is not fully
     * shown: transparent through itself or an ancestor, hidden, or moved by
     * a transform. Also lists any running animation that reaches section
     * content other than the two section fades, and the opacity of each
     * section's content wrapper.
     */
    async function auditReadingBand(page: Page) {
      // Scroll timelines advance with the next frame, not with `scrollTo`.
      await page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                resolve()
              }),
            )
          }),
      )
      return page.evaluate((selector) => {
        const top =
          document.querySelector('.VPNav')?.getBoundingClientRect().bottom ?? 0
        const visible = window.innerHeight - top
        const bandTop = top + visible * 0.4
        const bandBottom = top + visible * 0.6
        const hidden: string[] = []
        for (const element of document.querySelectorAll(selector)) {
          const rect = element.getBoundingClientRect()
          if (rect.width === 0 || rect.height === 0) continue
          if (rect.bottom <= bandTop || rect.top >= bandBottom) continue
          let opacity = 1
          let moved = false
          for (
            let node: Element | null = element;
            node && !node.classList.contains('ghost-landing');
            node = node.parentElement
          ) {
            const style = getComputedStyle(node)
            opacity *= Number.parseFloat(style.opacity)
            // A finished fade leaves an identity matrix, which moves nothing.
            if (
              node.closest('.ghost-landing__section') &&
              !node.closest('.ghost-landing-mark') &&
              style.transform !== 'none' &&
              style.transform !== 'matrix(1, 0, 0, 1, 0, 0)'
            ) {
              moved = true
            }
          }
          const style = getComputedStyle(element)
          if (opacity < 0.999 || moved || style.visibility !== 'visible') {
            const section = element.closest('section')?.id ?? '?'
            hidden.push(`#${section} ${element.tagName.toLowerCase()}`)
          }
        }
        const fades = new Set([
          'ghost-landing-section-in',
          'ghost-landing-section-out',
        ])
        const animations = document
          .getAnimations()
          .filter((animation) => {
            const target =
              animation.effect instanceof KeyframeEffect
                ? animation.effect.target
                : null
            if (
              animation instanceof CSSAnimation &&
              fades.has(animation.animationName)
            ) {
              return false
            }
            // The artwork, current position, and component demos own their
            // motion. Everything else must stay readable while scrolling.
            return !target?.closest(
              '.ghost-landing-mark, .ghost-example__preview, .ghost-landing-rail, .ghost-landing-number-layer',
            )
          })
          .map((animation) =>
            animation instanceof CSSAnimation
              ? animation.animationName
              : 'transition',
          )
        const opacities = Array.from(
          document.querySelectorAll(
            '.ghost-landing__section > .ghost-landing__inner',
          ),
          (inner) => Number.parseFloat(getComputedStyle(inner).opacity),
        )
        return { hidden, animations, opacities }
      }, CONTENT)
    }

    test('sections fade at the viewport edges and never in the middle', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await withLanding(page, async () => {
        await expect(page.locator('.ghost-landing')).toHaveAttribute(
          'data-landing-motion',
          'hero',
        )
        await expect(
          page.locator('.ghost-landing .ghost-example__status'),
        ).toHaveCount(0)
        const pageHeight = () =>
          page.evaluate(() => document.documentElement.scrollHeight)
        const heightAtRest = await pageHeight()

        // Top to bottom in quarter-viewport steps, so every section passes
        // through the band and through both edges.
        const step = DESKTOP.height / 4
        let faded = 0
        for (let top = 0; top < heightAtRest + step; top += step) {
          await page.evaluate((y) => {
            window.scrollTo({ top: y, behavior: 'instant' })
          }, top)
          const { hidden, animations, opacities } = await auditReadingBand(page)
          expect({ top, hidden, animations }).toEqual({
            top,
            hidden: [],
            animations: [],
          })
          if (opacities.some((opacity) => opacity < 0.999)) faded += 1
        }
        // The fades are really there: some steps catch a section part-way.
        expect(faded).toBeGreaterThan(0)

        // And back up again: the hero is fully shown at the top.
        await page.evaluate(() => {
          window.scrollTo({ top: 0, behavior: 'instant' })
        })
        expect(await auditReadingBand(page)).toMatchObject({
          hidden: [],
          animations: [],
        })
        await expect(page.locator('#hero > .ghost-landing__inner')).toHaveCSS(
          'opacity',
          '1',
        )
        expect(await pageHeight()).toBe(heightAtRest)
      })
    })

    test('a section entering the bottom of the viewport fades in', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await withLanding(page, async () => {
        const inner = page.locator('#theming > .ghost-landing__inner')
        const opacity = () =>
          inner.evaluate((element) =>
            Number.parseFloat(getComputedStyle(element).opacity),
          )
        await scrollSectionTopTo(page, 'theming', DESKTOP.height - 40)
        await expect.poll(opacity).toBeLessThan(0.5)
        await scrollSectionTopTo(page, 'theming', DESKTOP.height / 2)
        await expect.poll(opacity).toBe(1)
        // Leaving the top: its bottom edge just under the nav.
        await page.locator('#theming').evaluate((section) => {
          const bottom = section.getBoundingClientRect().bottom + window.scrollY
          window.scrollTo({ top: bottom - 80, behavior: 'instant' })
        })
        await expect.poll(opacity).toBeLessThan(0.5)
      })
    })

    test('reduced motion shows every section in its final state', async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await withLanding(page, async () => {
        await expect(page.locator('.ghost-landing')).toHaveAttribute(
          'data-landing-motion',
          'static',
        )
        const settled = () =>
          page.locator(CONTENT).evaluateAll((elements) =>
            elements.every((element) => {
              const style = getComputedStyle(element)
              return style.opacity === '1' && style.transform === 'none'
            }),
          )
        const animationCount = () =>
          page.evaluate(() => document.getAnimations().length)

        expect(await settled()).toBe(true)
        expect(await animationCount()).toBe(0)
        // Same with a section just entering the bottom of the viewport.
        await scrollSectionTopTo(page, 'theming', DESKTOP.height - 40)
        expect(await settled()).toBe(true)
        expect(await animationCount()).toBe(0)
      })
    })
  })

  test('content and section fragments work without JavaScript', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: DESKTOP,
      // Stands in for an engine with no motion at all: nothing may be hidden.
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.goto(`${docs.url}/index.html`)
      await expect(
        page.getByRole('heading', {
          level: 1,
          name: 'Vue-first, headless-first UI.',
        }),
      ).toBeVisible()
      for (const id of sectionIds) {
        await expect(
          page.locator(`#${id}`).getByRole('heading').first(),
        ).toBeVisible()
      }
      // The hero's layer switch is server-rendered in its themed layer.
      const heroDemo = page.locator('#hero [data-landing-hero-layer]')
      await expect(heroDemo).toHaveAttribute(
        'data-landing-hero-layer',
        'themed',
      )
      await expect(
        heroDemo.getByRole('tab', { name: 'Overview' }),
      ).toBeVisible()
      await expect(heroDemo).toContainText(
        "import { GhostTabs } from '@ghostvue/themes'",
      )

      await sectionRail(page)
        .getByRole('link', { name: 'Agents and tooling' })
        .click()
      await expect(page).toHaveURL(/#tooling$/)
      await expect(page.locator('#tooling')).toBeInViewport()
    } finally {
      await context.close()
      await docs.close()
    }
  })
})
