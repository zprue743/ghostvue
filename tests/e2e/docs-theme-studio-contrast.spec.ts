import type { FrameLocator, Locator, Page } from '@playwright/test'

import { measureContrast } from '../../apps/docs/.vitepress/theme/theme-studio/measure-contrast'
import {
  THEME_PREVIEW_PATH,
  themePreviewHash,
} from '../../apps/docs/.vitepress/theme/theme-studio/preview-theme'
import {
  defineTheme,
  type DefineThemeInput,
} from '../../packages/themes/scripts/lib/define-theme.js'
import { expectNoAxeViolations } from '../support/axe'
import { docsTest as test, expect } from '../support/docs'
import { paintedColor } from '../support/painted-color'
import { wcagContrastRatio } from '../support/wcag-contrast'

/*
 * The contrast report of Theme Studio: its numbers are calculated from tokens,
 * so they are compared here with what the browser paints.
 */

/** The fill of a button where its label starts and ends, from a picture. */
async function fillBehindLabel(button: Locator): Promise<string[]> {
  // The state layer has a color of its own, so it stays.
  await button.evaluate((element) => {
    element.style.color = 'transparent'
  })
  const picture = (await button.screenshot()).toString('base64')
  await button.evaluate((element) => {
    element.style.color = ''
  })
  return button.evaluate(async (_, source) => {
    const image = new Image()
    image.src = `data:image/png;base64,${source}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('A 2D canvas is required to read a picture')
    context.drawImage(image, 0, 0)
    return [0.25, 0.75].map((share) => {
      const [red = 0, green = 0, blue = 0] = context.getImageData(
        Math.floor(image.width / 2),
        Math.round(image.height * share),
        1,
        1,
      ).data
      return `#${[red, green, blue]
        .map((channel) => channel.toString(16).padStart(2, '0'))
        .join('')}`
    })
  }, picture)
}

async function renderedContrast(button: Locator): Promise<number> {
  const color = await button.evaluate(
    (element) => getComputedStyle(element).color,
  )
  const text = await paintedColor(button, [{ color }])
  const fills = await fillBehindLabel(button)
  return Math.min(...fills.map((fill) => wcagContrastRatio(text, fill)))
}

const variants = { solid: 'solid', soft: 'soft', plain: 'outline' } as const

test.describe('Contrast report of Theme Studio', () => {
  const themes: Record<string, Omit<DefineThemeInput, 'name'>> = {
    '#0f766e': { primary: '#0f766e' },
    '#767676': { primary: '#767676' },
    '#e11d48': { primary: '#e11d48' },
    // In light mode, only the solid button has this color.
    'an exact yellow fill': {
      primary: '#f97316',
      overrides: { 'action.primary.bg': { light: '#facc15', dark: '#fde047' } },
    },
  }
  for (const [title, input] of Object.entries(themes)) {
    test(`has the numbers that a browser renders for ${title}`, async ({
      page,
      docsUrl,
    }) => {
      const theme = defineTheme({ name: 'brand', ...input })
      const { css } = theme
      const measured = measureContrast(theme)
      await page.goto(
        `${docsUrl}${THEME_PREVIEW_PATH}${themePreviewHash('components')}`,
      )
      await page.addStyleTag({
        // The report measures buttons on the page color, and this card is raised.
        content: `${css}
          *, ::before, ::after { transition: none !important; }
          html [data-specimen='Button'][data-specimen] { background: var(--ghost-surface-bg); }`,
      })
      const card = page.locator('[data-specimen="Button"]')
      for (const mode of ['light', 'dark'] as const) {
        await page.locator('html').evaluate((root, value) => {
          root.setAttribute('data-ghost-theme', 'brand')
          root.setAttribute('data-ghost-mode', value)
        }, mode)
        for (const [treatment, variant] of Object.entries(variants)) {
          const button = card.getByRole('button', { name: `${variant} accent` })
          const compare = async (state: string) => {
            const pair = measured.find(
              ({ subject, part, mode: own }) =>
                subject === `${treatment}.primary` &&
                part === state &&
                own === mode,
            )
            const where = `${variant}, ${state}, ${mode}`
            const rendered = await renderedContrast(button)
            // Channels are whole numbers, and computers round a gradient under
            // a state layer differently. Two steps change a ratio by up to 3%.
            expect
              .soft(Math.abs(rendered / (pair?.ratio ?? 0) - 1), where)
              .toBeLessThan(0.03)
          }
          await page.mouse.move(0, 0)
          await compare('rest')
          await button.hover()
          await compare('hover')
          await page.mouse.down()
          await compare('pressed')
          await page.mouse.up()
        }
      }
    })
  }

  test('leads from a problem to the preview and to its setting', async ({
    page,
    docsUrl,
  }) => {
    const app = await openStudio(page, docsUrl, { primary: '#767676' })
    const open = page.getByRole('button', { name: 'Contrast, 1 problem' })
    await expect(open).toHaveText(/Contrast\s*1/)
    await open.click()
    await expect(
      page.getByRole('heading', { level: 2, name: 'Contrast' }),
    ).toBeVisible()
    const problem = page.getByRole('listitem').filter({
      has: page.getByRole('heading', {
        name: 'Primary solid button, light mode',
      }),
    })
    await expect(problem).toContainText('Too low. It needs 4.5:1.')
    const pressed = measureContrast(
      defineTheme({ name: 'my-theme', primary: '#767676' }),
    ).find(
      ({ subject, part, mode }) =>
        subject === 'solid.primary' && part === 'pressed' && mode === 'light',
    )
    await expect(
      problem.getByRole('listitem').filter({ hasText: 'Pressed' }),
    ).toContainText(`${pressed?.ratio.toFixed(2) ?? ''}:1`)

    // From another view and mode, and with focus staying on the button.
    await page
      .getByRole('group', { name: 'Mode of the preview' })
      .getByRole('button', { name: 'Dark' })
      .click()
    const show = problem.getByRole('button', { name: /^Show/ })
    await show.click()
    await expect(show).toBeFocused()
    const button = app.getByRole('button', { name: 'solid accent' })
    await expect(button).toHaveAttribute('data-visual-state', 'active')
    await expect(button).toBeInViewport({ ratio: 1 })
    await expect(app.locator('html')).toHaveAttribute(
      'data-ghost-mode',
      'light',
    )
    await expect(
      page.getByRole('button', { name: 'Components', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true')
    await app.getByRole('heading', { level: 1 }).click()
    await expect(button).not.toHaveAttribute('data-visual-state')

    await problem.getByRole('button', { name: 'Go to Primary color' }).click()
    const color = page.getByRole('combobox', { name: 'Primary color' })
    await expect(color).toBeFocused()
    await expect(open).toHaveAttribute('aria-expanded', 'false')
  })

  test('says a new count once an edit has settled', async ({
    page,
    docsUrl,
  }) => {
    await openStudio(page, docsUrl, { primary: '#767676' })
    const said = page.getByRole('status').filter({ hasText: 'Contrast:' })
    await page.getByRole('button', { name: 'Contrast, 1 problem' }).click()
    await expect(said).toHaveCount(0)

    // The problem goes while its button has focus.
    await page.getByRole('button', { name: 'Theme settings' }).click()
    await setPrimary(page, '#0f766e')
    await expect(
      page.getByRole('button', { name: 'Contrast, no problems' }),
    ).toBeVisible()
    await expect(said).toHaveText('Contrast: no problems.')
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(said).toHaveText('Contrast: 1 problem.')
    await page.getByRole('button', { name: /^Contrast/ }).click()
    await page.getByRole('button', { name: 'Go to Primary color' }).focus()
    await page.keyboard.press('Control+Shift+z')
    await expect(page.getByText('no problems', { exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  })

  test('names a changed color, and keeps APCA out of the result', async ({
    page,
    docsUrl,
  }) => {
    await openStudio(page, docsUrl, { primary: '#f97316' })
    await page.getByRole('button', { name: /^Contrast/ }).click()
    const changed = page
      .getByRole('list', { name: 'Changed colors' })
      .getByRole('listitem')
    await expect(changed).toContainText('Primary color was changed')
    await expect(changed).toContainText(
      'You chose #f97316, and white text on it is hard to read. Buttons use #b85000',
    )

    await page.getByRole('button', { name: 'Everything checked' }).click()
    const table = page.getByRole('table')
    await expect(
      table.getByRole('row', { name: /^Primary solid button/ }),
    ).toBeVisible()
    const panel = page.locator('.theme-contrast')
    const results = async () =>
      (await panel.innerText()).replace(/\s*Lc -?\d+/g, '').replace(/\s+/g, ' ')
    const before = await results()
    await expect(panel).not.toContainText(/Lc -?\d/)
    await page.getByRole('switch', { name: 'Show APCA' }).click()
    await expect(table).toContainText(/Lc -\d+/)
    expect(await results()).toBe(before)
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`passes axe with everything open in ${mode} mode`, async ({
      page,
      docsUrl,
    }) => {
      await page.addInitScript((appearance) => {
        window.localStorage.setItem('vitepress-theme-appearance', appearance)
      }, mode)
      if (mode === 'dark') {
        await page.setViewportSize({ width: 390, height: 844 })
      }
      await openStudio(page, docsUrl, {
        primary: '#767676',
        status: { warning: '#facc15' },
        overrides: { 'surface.bg': { light: '#b0bccd', dark: '#0f172a' } },
      })
      await page.getByRole('button', { name: /^Contrast/ }).click()
      const panel = page.locator('#theme-settings')
      await panel.getByRole('switch', { name: 'Show APCA' }).click()
      await panel.getByRole('button', { name: 'Everything checked' }).click()
      await expect(panel.getByRole('table')).toBeVisible()
      await expectNoAxeViolations(page, {
        mode,
        include: '.theme-studio',
        // They show the colors that are too low, which the text beside them says.
        // So does the preview.
        exclude: ['.theme-contrast__sample', '.theme-studio__frame'],
      })

      if (mode === 'light') return
      // In the drawer, and with large text, nothing is cut off at the side.
      await page.addStyleTag({ content: 'html { font-size: 200% }' })
      expect(
        await panel.evaluate((sheet) => sheet.scrollWidth - sheet.clientWidth),
      ).toBeLessThanOrEqual(0)
      const show = panel.getByRole('button', { name: /^Show Primary solid/ })
      await show.click()
      await expect(
        page
          .frameLocator('.theme-studio__frame')
          .getByRole('button', { name: 'solid accent' }),
      ).toBeInViewport()
      await expect(panel).toBeVisible()
    })
  }
})

/** Opens the Studio on saved work. */
async function openStudio(
  page: Page,
  docsUrl: string,
  settings: Omit<Parameters<typeof defineTheme>[0], 'name'>,
): Promise<FrameLocator> {
  await page.goto(`${docsUrl}/themes/define-theme`)
  await page.evaluate((own) => {
    window.localStorage.setItem(
      'ghost-theme-studio',
      JSON.stringify({
        state: { start: 'default', settings: { name: 'my-theme', ...own } },
      }),
    )
  }, settings)
  await page.goto(`${docsUrl}/themes/studio`)
  const app = page.frameLocator('.theme-studio__frame')
  await expect(app.locator('.overview__stats')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Contrast/ })).toBeVisible()
  return app
}

async function setPrimary(page: Page, hex: string): Promise<void> {
  await page.getByRole('combobox', { name: 'Primary color' }).click()
  const field = page.getByRole('textbox', { name: 'Hex color' })
  await field.fill(hex)
  await field.press('Enter')
  await page.keyboard.press('Escape')
}
