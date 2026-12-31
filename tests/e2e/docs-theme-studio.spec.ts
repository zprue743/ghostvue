import type { FrameLocator, Locator, Page } from '@playwright/test'

import {
  defineTheme,
  type DefineThemeInput,
} from '../../packages/themes/scripts/lib/define-theme.js'
import { expectNoAxeViolations } from '../support/axe'
import { docsTest as test, expect } from '../support/docs'

/*
 * The editor around the preview app, on the built site: its generator runs in a
 * worker, and the theme it makes must be the one that a build makes in Node.
 */

const STORAGE_KEY = 'ghost-theme-studio'

const start: DefineThemeInput = {
  name: 'my-theme',
  primary: '#1d4ed8',
  neutralTint: '#334155',
}

function preview(page: Page): FrameLocator {
  return page.frameLocator('.theme-studio__frame')
}

async function openStudio(page: Page, docsUrl: string): Promise<FrameLocator> {
  await page.goto(`${docsUrl}/themes/studio`)
  const app = preview(page)
  await expect(app.locator('.overview__stats')).toBeVisible()
  await expect(app.locator('html')).not.toHaveAttribute(
    'data-ghost-theme',
    'default',
  )
  return app
}

/** The stylesheet in the preview is the one that Node makes. */
async function expectTheme(
  page: Page,
  settings: DefineThemeInput,
): Promise<void> {
  const { css } = defineTheme(settings)
  await expect
    .poll(async () => {
      const shown = await preview(page)
        .locator('head style')
        .last()
        .evaluate((style) => style.textContent)
      // A short answer: a difference would print two sheets of 75 kB.
      return shown === css
    })
    .toBe(true)
  await expect(preview(page).locator('html')).toHaveAttribute(
    'data-ghost-theme',
    settings.name,
  )
}

/** Nothing lies over the upper or the lower edge of the element. */
function isUncovered(focused: Locator): Promise<boolean> {
  return focused.evaluate((element) => {
    const { left, top, bottom, width } = element.getBoundingClientRect()
    return [top + 4, bottom - 4].every((y) =>
      element.contains(document.elementFromPoint(left + width / 2, y)),
    )
  })
}

async function openSection(page: Page, name: string): Promise<void> {
  const trigger = page.getByRole('button', { name, exact: true })
  await trigger.click()
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
}

async function openAllSections(page: Page): Promise<void> {
  const closed = page.locator(
    '.theme-studio-panel :is(h3, h4) [aria-expanded="false"]',
  )
  while ((await closed.count()) > 0) await closed.first().click()
}

async function setColor(
  page: Page,
  name: string | RegExp,
  hex: string,
): Promise<void> {
  await page.getByRole('combobox', { name, exact: true }).click()
  const field = page.getByRole('textbox', { name: 'Hex color' })
  await field.fill(hex)
  await field.press('Enter')
  await page.keyboard.press('Escape')
  await expect(field).toBeHidden()
}

function settingsPanel(page: Page): Locator {
  return page.locator('#theme-settings')
}

async function expectNoPageOverflow(page: Page): Promise<void> {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBeLessThanOrEqual(0)
}

test.describe('Theme Studio', () => {
  test('previews the theme that a build makes, after changes, undos and resets', async ({
    page,
    docsUrl,
  }) => {
    await openStudio(page, docsUrl)
    await expectTheme(page, start)
    const docsAccent = () =>
      page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue(
          '--ghost-action-primary-bg',
        ),
      )
    const accentBefore = await docsAccent()

    await setColor(page, 'Primary color', '#0f766e')
    await expectTheme(page, { ...start, primary: '#0f766e' })

    await openSection(page, 'Shape and size')
    const corners = page.getByRole('slider', { name: 'Corners' })
    await corners.focus()
    for (let press = 0; press < 4; press += 1) await corners.press('ArrowLeft')
    await page.getByRole('button', { name: 'Compact' }).click()
    await openSection(page, 'Exact colors')
    await setColor(page, 'Secondary text Light', '#475569')
    const dark = await page
      .getByRole('combobox', { name: 'Secondary text Dark' })
      .innerText()
    const changed: DefineThemeInput = {
      ...start,
      primary: '#0f766e',
      roundness: 0.8,
      density: 'compact',
      overrides: { 'text.muted': { light: '#475569', dark: dark.trim() } },
    }
    await expectTheme(page, changed)

    // The four presses are one step. The color and the density come before it.
    const undo = page.getByRole('button', { name: 'Undo' })
    await undo.click()
    await undo.click()
    await undo.click()
    await expectTheme(page, { ...start, primary: '#0f766e' })
    await expect(page.getByRole('status').last()).toHaveText('Undone: Corners.')
    const redo = page.getByRole('button', { name: 'Redo' })
    await redo.click()
    await redo.click()
    await redo.click()
    await expectTheme(page, changed)

    // The work is there after a reload, but not the steps.
    await page.reload()
    await expectTheme(page, changed)
    await expect(undo).toHaveAttribute('aria-disabled', 'true')

    await page.getByRole('button', { name: 'Reset Primary color' }).click()
    await expect(
      page.getByRole('combobox', { name: 'Primary color' }),
    ).toBeFocused()
    await expectTheme(page, { ...changed, primary: start.primary })
    await page.getByRole('button', { name: 'Reset all' }).click()
    await expectTheme(page, start)
    await undo.click()
    await expectTheme(page, { ...changed, primary: start.primary })

    expect(await docsAccent()).toBe(accentBefore)
  })

  test('starts from a built-in theme and keeps what was changed', async ({
    page,
    docsUrl,
  }) => {
    const app = await openStudio(page, docsUrl)
    await setColor(page, 'Primary color', '#0f766e')
    await page.getByRole('combobox', { name: 'Start from' }).click()
    await page.getByRole('option', { name: 'Mono' }).click()
    await expectTheme(page, {
      name: 'my-theme',
      primary: '#0f766e',
      neutralTint: 'none',
      roundness: 0,
      density: 'comfortable',
      motionIntensity: 0.45,
      elevation: 'subtle',
      gradient: 'none',
      interactivity: 'subtle',
    })

    await page
      .getByRole('group', { name: 'Mode of the preview' })
      .getByRole('button', { name: 'Dark' })
      .click()
    await expect(app.locator('html')).toHaveAttribute('data-ghost-mode', 'dark')
    await expect(page.locator('html')).toHaveAttribute(
      'data-ghost-mode',
      'light',
    )
  })

  test('says when a chosen color is hard to read and what is used', async ({
    page,
    docsUrl,
  }) => {
    await openStudio(page, docsUrl)
    await setColor(page, 'Primary color', '#f97316')
    await expect(
      page.getByText('You chose #f97316. Buttons use #b85000 in light mode'),
    ).toBeVisible()
    // Nothing is known about a color that the theme in the preview is not from.
    const name = page.getByRole('textbox', { name: 'Theme name' })
    await name.fill('My Theme')
    await expect(
      page.getByRole('button', { name: 'Fix Theme name' }),
    ).toBeVisible()
    await setColor(page, 'Primary color', '#0f766e')
    await expect(page.getByText('You chose')).toHaveCount(0)
  })

  test('shows the choice that applies after a reset and an undo', async ({
    page,
    docsUrl,
  }) => {
    await openStudio(page, docsUrl)
    await openSection(page, 'Fonts')
    const font = page.getByRole('combobox', { name: 'Text font' })
    const names = page.getByRole('textbox', {
      name: 'Font names for Text font',
    })
    const before = await font.innerText()
    for (const back of ['Reset Text font', 'Undo']) {
      await font.click()
      await page.getByRole('option', { name: 'Own font' }).click()
      await names.fill('Inter, sans-serif')
      await page.getByRole('button', { name: back }).click()
      await expect(names).toHaveCount(0)
      await expect(font).toHaveText(before)
    }
  })

  test('keeps the last good preview and leads to the setting to fix', async ({
    page,
    docsUrl,
  }) => {
    await openStudio(page, docsUrl)
    await openSection(page, 'Exact colors')
    await setColor(page, 'Secondary text Light', '#e2e8f0')
    const problem = page.getByRole('heading', {
      name: 'The preview shows your last working theme',
    })
    await expect(problem).toBeVisible()
    await expectTheme(page, start)
    await expect(
      page.getByText(/^Secondary text on Page has a contrast of 1\.\d\d:1/),
    ).toBeVisible()

    // Also after a reload, when the section is closed.
    await page.reload()
    await expect(problem).toBeVisible()
    await expectTheme(page, start)
    await page.getByRole('button', { name: 'Fix Secondary text' }).click()
    const color = page.getByRole('combobox', { name: 'Secondary text Light' })
    await expect(color).toBeFocused()
    await expect(color).toBeInViewport({ ratio: 1 })
    await expect(color).toHaveAccessibleDescription(/needs 4\.5:1/)

    // The dark color alone leads to the field for dark mode.
    await setColor(page, 'Secondary text Light', '#475569')
    await expect(problem).toBeHidden()
    const name = page.getByRole('textbox', { name: 'Theme name' })
    await name.fill('acme')
    await setColor(page, 'Secondary text Dark', '#334155')
    await expect(page.getByText(/contrast of .* in dark mode/)).toBeVisible()
    await page.getByRole('button', { name: 'Fix Secondary text' }).click()
    await expect(
      page.getByRole('combobox', { name: 'Secondary text Dark' }),
    ).toBeFocused()

    // An undo solves it while the button has focus, and that button goes.
    await page.getByRole('button', { name: 'Fix Secondary text' }).focus()
    await page.keyboard.press('Control+z')
    await expect(problem).toBeHidden()
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
    await page.getByRole('button', { name: 'Reset all' }).click()

    await name.fill('My Theme')
    await expect(
      page.getByRole('button', { name: 'Fix Theme name' }),
    ).toBeVisible()
    await expectTheme(page, start)
  })

  test('sets the finer parts of a theme under All settings', async ({
    page,
    docsUrl,
  }) => {
    await openStudio(page, docsUrl)
    await openSection(page, 'Text sizes and weights')
    const size = page.getByRole('spinbutton', { name: 'Medium text' })
    await size.fill('1')
    await size.press('Tab')
    const overrides: NonNullable<DefineThemeInput['overrides']> = {
      'type.size.md': '1rem',
    }
    await expectTheme(page, { ...start, overrides })
    const features = page.getByRole('textbox', { name: 'Font features' })
    await features.fill('kern 1, ss01')
    overrides['type.feature.default'] = { kern: 1, ss01: 1 }
    await expectTheme(page, { ...start, overrides })
    await expect(features).toHaveValue('kern 1, ss01')

    // Opening follows Slowing down, and has a curve of its own after that.
    await openSection(page, 'Curves and springs')
    const opening = page.getByRole('combobox', { name: 'Opening curve' })
    await page.getByRole('combobox', { name: 'Slowing down' }).click()
    await page.getByRole('option', { name: 'Even' }).click()
    await expect(opening).toHaveText('Even')
    await expect(
      page.getByRole('button', { name: 'Reset Opening curve' }),
    ).toHaveCount(0)
    await opening.click()
    await page.getByRole('option', { name: 'Own curve' }).click()
    const y2 = page.getByRole('spinbutton', { name: /^Opening curve y2/ })
    await y2.fill('1.4')
    await y2.press('Tab')
    overrides['motion.easing.decelerate'] = [0, 0, 1, 1]
    overrides['motion.enter.easing'] = [0, 0, 1, 1.4]
    await expectTheme(page, { ...start, overrides })
    await page.getByRole('button', { name: 'Reset Opening curve' }).click()
    await expect(opening).toBeFocused()
    await expect(opening).toHaveText('Even')
    await expect(y2).toHaveCount(0)

    await page.getByRole('button', { name: 'Reset Medium text' }).click()
    await expect(size).toBeFocused()
    await expect(size).toHaveValue('0.875')
  })

  test('says what a spring needs, and what no theme changes', async ({
    page,
    docsUrl,
  }) => {
    await openStudio(page, docsUrl)
    await openSection(page, 'Curves and springs')
    const damping = page.getByRole('spinbutton', {
      name: 'Bouncy spring Damping',
    })
    for (const amount of ['1', '200']) {
      await damping.fill(amount)
      await damping.press('Tab')
      await expect(damping).toHaveAttribute('aria-invalid', 'true')
      await expect(damping).toHaveAccessibleDescription(
        /takes more than 2 seconds to rest/,
      )
    }
    await expectTheme(page, start)
    await page.reload()
    await page.getByRole('button', { name: 'Fix Bouncy spring' }).click()
    await expect(
      page.getByRole('spinbutton', { name: 'Bouncy spring Stiffness' }),
    ).toBeFocused()

    await page
      .getByRole('searchbox', { name: 'Search settings' })
      .fill('control.touch.min')
    await expect(
      page.getByText('On touch screens, controls are at least 44px high.'),
    ).toBeVisible()
  })

  test('draws each curve in the text color in forced colors', async ({
    page,
    docsUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await openStudio(page, docsUrl)
    await openSection(page, 'Curves and springs')
    // SVG strokes keep their own color in forced colors, so the drawing has to
    // ask for the system one. The second path is the curve itself.
    const curve = page.locator('.theme-setting__curve path + path').first()
    const text = await curve.evaluate((path) => {
      const probe = path.ownerDocument.createElement('span')
      probe.style.color = 'CanvasText'
      path.ownerDocument.body.append(probe)
      const { color } = getComputedStyle(probe)
      probe.remove()
      return color
    })
    await expect(curve).toHaveCSS('stroke', text)
  })

  test('works from the keyboard alone', async ({ page, docsUrl }) => {
    const app = await openStudio(page, docsUrl)
    await page.getByRole('button', { name: 'Theme settings' }).focus()
    // The screens, the width of the preview, and the link around the frame.
    await page.keyboard.press('Tab')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await expect(app.getByRole('heading', { level: 1 })).toHaveText('Billing')
    await expect(
      page.getByRole('button', { name: 'Billing', exact: true }),
    ).toBeFocused()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    const skip = page.getByRole('button', { name: 'Skip the preview' })
    await expect(skip).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(
      page.getByRole('heading', { level: 2, name: 'Theme settings' }),
    ).toBeFocused()
    await expect(page).toHaveURL(/\/themes\/studio$/)

    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await page.keyboard.type('corners')
    await expect(page.getByText('1 setting found')).toBeVisible()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    const corners = page.getByRole('slider', { name: 'Corners' })
    await expect(corners).toBeFocused()
    await page.keyboard.press('Home')
    await expectTheme(page, { ...start, roundness: 0 })
    await page.keyboard.press('Control+z')
    await expectTheme(page, start)
    await page.keyboard.press('Control+Shift+z')
    await expectTheme(page, { ...start, roundness: 0 })
    await page.keyboard.press('Shift+Tab')
    await expect(
      page.getByRole('button', { name: 'Reset Corners' }),
    ).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(corners).toBeFocused()
    await expectTheme(page, start)

    // An undo takes the button away while it has focus.
    await page.keyboard.press('End')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('Shift+Tab')
    await expect(
      page.getByRole('button', { name: 'Reset Corners' }),
    ).toBeFocused()
    await page.keyboard.press('Control+z')
    await expect(corners).toBeFocused()
  })

  test('goes to the screen that is chosen before the preview has loaded', async ({
    page,
    docsUrl,
  }) => {
    let load = (): void => undefined
    const chosen = new Promise<void>((resolve) => {
      load = resolve
    })
    await page.route('**/theme-studio-preview/', async (route) => {
      await chosen
      await route.continue()
    })
    await page.goto(`${docsUrl}/themes/studio`, { waitUntil: 'commit' })
    const billing = page.getByRole('button', { name: 'Billing', exact: true })
    await billing.click()
    load()
    await expect(
      preview(page).getByRole('heading', { level: 1, name: 'Billing' }),
    ).toBeVisible()
    await expect(billing).toHaveAttribute('aria-pressed', 'true')
  })

  test('follows the links inside the preview', async ({ page, docsUrl }) => {
    const app = await openStudio(page, docsUrl)
    await app.getByRole('link', { name: 'Components' }).click()
    await expect(
      page.getByRole('button', { name: 'Components', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true')
    await expect(
      page.locator('iframe[title="Components, a screen in your theme"]'),
    ).toBeVisible()
  })

  test('has its settings in a drawer on a phone, next to a usable preview', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const app = await openStudio(page, docsUrl)
    await expect(settingsPanel(page)).toHaveCount(0)
    await expectNoPageOverflow(page)

    await page.getByRole('button', { name: 'Theme settings' }).click()
    const drawer = page.getByRole('dialog', { name: 'Theme settings' })
    await expect(drawer).toBeVisible()
    await openSection(page, 'Shape and size')
    await page.getByRole('button', { name: 'Spacious' }).click()
    await expectTheme(page, { ...start, density: 'spacious' })

    // The preview ends where the drawer starts, and using it closes nothing.
    await expect
      .poll(async () => {
        const [frame, sheet] = await Promise.all([
          page.locator('.theme-studio__frame').boundingBox(),
          drawer.boundingBox(),
        ])
        return (
          Math.round((frame?.y ?? 0) + (frame?.height ?? 0)) -
          Math.round(sheet?.y ?? 0)
        )
      })
      .toBeLessThanOrEqual(1)
    await app.getByRole('button', { name: 'Menu' }).click()
    await expect(app.getByRole('link', { name: 'Billing' })).toBeVisible()
    await expect(drawer).toBeVisible()

    await page.addStyleTag({ content: 'html { font-size: 200% }' })
    await expect(drawer.getByRole('combobox', { name: 'Density' })).toHaveText(
      'Spacious',
    )
    // Beside a list, the own color of a setting has a name of its own.
    await expect(
      drawer.getByRole('combobox', { name: 'Neutrals', exact: true }),
    ).toHaveCount(1)
    await expect(
      drawer.getByRole('combobox', { name: 'Neutrals, own color' }),
    ).toHaveCount(1)
    await openAllSections(page)
    await expectNoPageOverflow(page)
    expect(
      await drawer.evaluate((sheet) => sheet.scrollWidth - sheet.clientWidth),
    ).toBeLessThanOrEqual(0)
  })

  // A phone on its side, and a laptop at 400% zoom.
  for (const { width, height } of [
    { width: 844, height: 390 },
    { width: 320, height: 200 },
  ]) {
    test(`shows what has focus above the drawer at ${String(width)} by ${String(height)}`, async ({
      page,
      docsUrl,
    }) => {
      await page.setViewportSize({ width, height })
      await openStudio(page, docsUrl)
      await page.getByRole('button', { name: 'Theme settings' }).click()
      const drawer = page.getByRole('dialog', { name: 'Theme settings' })
      await expect(drawer).toBeVisible()

      const names = ['Undo', 'Redo', 'Reset all', 'Screen in the preview']
      names.push('Light', 'Open', 'Export', 'Contrast', 'Theme settings')
      names.push('Skip the preview')
      await page.evaluate(() => {
        window.scrollTo(0, 0)
      })
      await page.locator('#theme-studio-title').focus()
      for (const name of names) {
        await page.keyboard.press('Tab')
        const focused = page.locator(':focus')
        await expect(focused).toHaveAccessibleName(new RegExp(`^${name}`))
        await expect.poll(() => isUncovered(focused)).toBe(true)
      }
    })
  }

  test('shows what has focus below the navigation in a low window', async ({
    page,
    docsUrl,
  }) => {
    await page.setViewportSize({ width: 1280, height: 200 })
    await openStudio(page, docsUrl)
    // The browser scrolls to what is outside the window, not to what is covered.
    await page.getByRole('button', { name: 'Desktop' }).evaluate((button) => {
      window.scrollBy(0, button.getBoundingClientRect().top - 8)
    })
    await page
      .getByRole('button', { name: /^Skip the preview/ })
      .evaluate((button) => {
        button.focus({ preventScroll: true })
      })
    const names = ['Desktop', 'Overview']
    for (const name of names) {
      await page.keyboard.press('Shift+Tab')
      const focused = page.locator(':focus')
      await expect(focused).toHaveAccessibleName(new RegExp(`^${name}`))
      await expect.poll(() => isUncovered(focused)).toBe(true)
    }
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`passes axe with every section open in ${mode} mode`, async ({
      page,
      docsUrl,
    }) => {
      await page.addInitScript((appearance) => {
        window.localStorage.setItem('vitepress-theme-appearance', appearance)
      }, mode)
      if (mode === 'dark') {
        await page.setViewportSize({ width: 390, height: 844 })
      }
      const app = await openStudio(page, docsUrl)
      await expect(app.locator('html')).toHaveAttribute('data-ghost-mode', mode)
      if (mode === 'dark') {
        await page.getByRole('button', { name: 'Theme settings' }).click()
      }
      // A mark, a note and a problem are part of the page as well.
      await setColor(page, 'Primary color', '#f97316')
      await page.getByRole('textbox', { name: 'Theme name' }).fill('')
      await expect(
        page.getByRole('button', { name: 'Fix Theme name' }),
      ).toBeVisible()
      await openAllSections(page)
      await expectNoAxeViolations(page, { mode, include: '.theme-studio' })
    })
  }

  test('keeps a slider smooth on a slow computer', async ({
    page,
    docsUrl,
  }) => {
    await openStudio(page, docsUrl)
    await openSection(page, 'Shape and size')
    const corners = page.getByRole('slider', { name: 'Corners' })
    await corners.scrollIntoViewIfNeeded()
    const client = await page.context().newCDPSession(page)
    await client.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    // The Studio learns from a change how long the preview takes here.
    await corners.press('ArrowLeft')
    await expectTheme(page, { ...start, roundness: 0.95 })

    const thumb = await corners.boundingBox()
    const track = await page
      .locator('[data-setting="roundness"] .ghost-slider')
      .boundingBox()
    if (!thumb || !track) throw new Error('The slider is not on the page')
    const y = thumb.y + thumb.height / 2
    await page.mouse.move(thumb.x + thumb.width / 2, y)
    await page.mouse.down()
    const frames = page.evaluate(
      () =>
        new Promise<number[]>((resolve) => {
          const times: number[] = []
          const tick = (time: number) => {
            times.push(time)
            requestAnimationFrame(tick)
          }
          requestAnimationFrame(tick)
          window.addEventListener(
            'pointerup',
            () => {
              resolve(times.slice(1).map((time, i) => time - (times[i] ?? 0)))
            },
            { once: true },
          )
        }),
    )
    // Along the whole track and back to its middle, in about 1.5 seconds.
    for (let step = 0; step <= 60; step += 1) {
      const place = Math.abs(1 - step / 40)
      await page.mouse.move(track.x + track.width * place, y)
      await page.waitForTimeout(16)
    }
    await page.mouse.up()
    const gaps = (await frames).sort((a, b) => a - b)
    expect(gaps.length).toBeGreaterThan(20)
    expect(gaps[Math.floor(gaps.length * 0.95)]).toBeLessThan(100)
    await expectTheme(page, { ...start, roundness: 0.5 })
  })

  test('leaves its code out of the other pages', async ({ page, docsUrl }) => {
    const scripts: Promise<string>[] = []
    page.on('response', (response) => {
      if (new URL(response.url()).pathname.endsWith('.js')) {
        scripts.push(response.text())
      }
    })
    const load = async (path: string) => {
      scripts.length = 0
      await page.goto(`${docsUrl}${path}`, { waitUntil: 'networkidle' })
      const code = (await Promise.all(scripts)).join('\n')
      return {
        // The key of the saved work, and an error of the generator.
        studio: code.includes(STORAGE_KEY),
        generator: code.includes('DefineThemeError'),
      }
    }
    // The site also loads the pages ahead that this one links to.
    expect(await load('/themes/define-theme')).toEqual({
      studio: false,
      generator: false,
    })
    expect(await load('/themes/studio')).toEqual({
      studio: true,
      generator: true,
    })
  })
})
