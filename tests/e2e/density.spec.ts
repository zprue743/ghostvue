import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { expect, test, type Page } from '@playwright/test'

import { startStaticServer } from './static-server'

const screenshotOptions = {
  animations: 'disabled' as const,
  maxDiffPixelRatio: 0.03,
}

const densities = ['compact', 'comfortable', 'spacious'] as const
const roundnesses = [0, 0.5, 1] as const

const heights = {
  compact: { sm: '28px', md: '32px', lg: '36px' },
  comfortable: { sm: '32px', md: '36px', lg: '40px' },
  spacious: { sm: '36px', md: '40px', lg: '44px' },
} as const

const radii = {
  compact: { 0: '0px', 0.5: '2px', 1: '4px' },
  comfortable: { 0: '0px', 0.5: '3px', 1: '6px' },
  spacious: { 0: '0px', 0.5: '4px', 1: '8px' },
} as const

test.describe('density, type, and roundness', () => {
  test.use({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
  })

  test(
    'renders GhostButton at every density and roundness',
    { tag: '@visual' },
    async ({ page }) => {
      const playground = await startStaticServer('apps/playground/dist')

      try {
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.goto(playground.url)
        await page.evaluate(() => document.fonts.ready)

        const preview = page.getByTestId('density-preview')
        expect(
          await preview.evaluate((element) =>
            getComputedStyle(element)
              .getPropertyValue('--ghost-roundness')
              .trim(),
          ),
        ).toBe('1')

        for (const density of densities) {
          const row = page.getByTestId(`density-row-${density}`)
          await expect(row).toHaveAttribute('data-ghost-density', density)

          for (const amount of roundnesses) {
            const key = String(amount)
            const md = page.getByTestId(
              `density-${density}-roundness-${key}-md`,
            )
            await expect(md).toHaveCSS('min-height', heights[density].md)
            await expect(md).toHaveCSS('border-radius', radii[density][amount])

            await expect(
              page.getByTestId(`density-${density}-roundness-${key}-sm`),
            ).toHaveCSS('min-height', heights[density].sm)
            await expect(
              page.getByTestId(`density-${density}-roundness-${key}-lg`),
            ).toHaveCSS('min-height', heights[density].lg)
          }

          const shot = page.getByTestId(`density-shot-${density}`)
          // Pin the clip so snapshot dimensions stay invariant and mask playground labels.
          await shot.evaluate((element) => {
            element.style.boxSizing = 'border-box'
            element.style.height = '88px'
            element.style.overflow = 'hidden'
            element.style.width = '1168px'
          })
          await expect(shot).toHaveScreenshot(`density-${density}.png`, {
            ...screenshotOptions,
            mask: [shot.locator('.roundness-cell > span')],
          })
        }
      } finally {
        await playground.close()
      }
    },
  )
})

test.describe('coarse pointer touch floor', () => {
  test.use({
    viewport: { width: 393, height: 851 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  })

  test('floors compact and comfortable control heights to 44px', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)

      const coarse = await page.evaluate(
        () => matchMedia('(pointer: coarse)').matches,
      )
      expect(coarse).toBe(true)

      await expect(
        page.getByTestId('density-compact-roundness-1-sm'),
      ).toHaveCSS('min-height', '44px')
      await expect(
        page.getByTestId('density-compact-roundness-1-md'),
      ).toHaveCSS('min-height', '44px')
      await expect(
        page.getByTestId('density-compact-roundness-1-lg'),
      ).toHaveCSS('min-height', '44px')
      await expect(
        page.getByTestId('density-comfortable-roundness-1-sm'),
      ).toHaveCSS('min-height', '44px')
      await expect(
        page.getByTestId('density-comfortable-roundness-1-md'),
      ).toHaveCSS('min-height', '44px')
      await expect(
        page.getByTestId('density-comfortable-roundness-1-lg'),
      ).toHaveCSS('min-height', '44px')
      await expect(
        page.getByTestId('density-spacious-roundness-1-sm'),
      ).toHaveCSS('min-height', '44px')
      await expect(
        page.getByTestId('density-spacious-roundness-1-md'),
      ).toHaveCSS('min-height', '44px')
      await expect(
        page.getByTestId('density-spacious-roundness-1-lg'),
      ).toHaveCSS('min-height', '44px')
    } finally {
      await playground.close()
    }
  })
})

/*
 * Nested theme hosts. Every element follows its nearest `.ghost-theme` /
 * `data-ghost-theme` host, whatever an ancestor host sets and whatever order
 * the theme sheets load in. The fixtures load the generated sheets directly
 * so the assertions cover the token CSS, not component logic.
 */
const generatedThemes = resolve(process.cwd(), 'packages/themes/src/generated')

async function loadThemeFixture(page: Page, html: string, sheets: string[]) {
  await page.setContent(html)
  for (const sheet of sheets) {
    await page.addStyleTag({
      content: await readFile(resolve(generatedThemes, sheet), 'utf8'),
    })
  }
}

function readTokens(page: Page, ids: string[], properties: string[]) {
  return page.evaluate(
    ([elementIds, names]) =>
      Object.fromEntries(
        elementIds.map((id) => {
          const element = document.getElementById(id)
          if (!element) throw new Error(`Missing test element #${id}`)
          const style = getComputedStyle(element)
          return [
            id,
            names.map((name) => style.getPropertyValue(name).trim()).join(' '),
          ]
        }),
      ),
    [ids, properties] as const,
  )
}

const primaryBg = {
  default: { light: '#1d4ed8', dark: '#60a5fa' },
  calm: { light: '#006c7e', dark: '#00b6d4' },
  mono: { light: '#171717', dark: '#a2a2a2' },
  vibrant: { light: '#6935cd', dark: '#a590f4' },
} as const

const paletteSheets = ['tokens.css', 'calm.css', 'mono.css', 'vibrant.css']

test.describe('nested theme hosts', () => {
  test.use({ colorScheme: 'dark' })

  for (const [order, sheets] of [
    ['ancestor theme last', paletteSheets],
    ['ancestor theme first', [...paletteSheets].reverse()],
  ] as const) {
    test(`keep their own palette with their own data-ghost-mode (${order})`, async ({
      page,
    }) => {
      await loadThemeFixture(
        page,
        `<!doctype html>
        <html data-ghost-theme="vibrant">
          <body>
            <div id="default-light" data-ghost-theme="default" data-ghost-mode="light">
              <div id="calm-dark" data-ghost-theme="calm" data-ghost-mode="dark">
                <span id="calm-dark-child"></span>
                <section id="calm-light-section" data-ghost-mode="light">
                  <div id="default-inherits-light" class="ghost-theme">
                    <section id="default-dark-section" data-ghost-mode="dark"></section>
                  </div>
                </section>
              </div>
            </div>
            <div id="mono-light" data-ghost-theme="mono" data-ghost-mode="light"></div>
            <div id="vibrant-light" data-ghost-theme="vibrant" data-ghost-mode="light"></div>
            <div id="calm-unset" data-ghost-theme="calm"></div>
          </body>
        </html>`,
        [...sheets],
      )

      expect(
        await readTokens(
          page,
          [
            'default-light',
            'calm-dark',
            'calm-dark-child',
            'calm-light-section',
            'default-inherits-light',
            'default-dark-section',
            'mono-light',
            'vibrant-light',
            'calm-unset',
          ],
          ['--ghost-action-primary-bg'],
        ),
      ).toEqual({
        'default-light': primaryBg.default.light,
        'calm-dark': primaryBg.calm.dark,
        'calm-dark-child': primaryBg.calm.dark,
        // A plain mode element takes the mode from itself and the palette
        // from its nearest host, not from the outer default host.
        'calm-light-section': primaryBg.calm.light,
        'default-inherits-light': primaryBg.default.light,
        'default-dark-section': primaryBg.default.dark,
        'mono-light': primaryBg.mono.light,
        'vibrant-light': primaryBg.vibrant.light,
        'calm-unset': primaryBg.calm.dark,
      })
    })
  }

  test('keep unset and root-pinned mode behavior', async ({ page }) => {
    const hosts = `
      <div id="default" data-ghost-theme="default"></div>
      <div id="calm" data-ghost-theme="calm"></div>
      <div id="mono" data-ghost-theme="mono"></div>
      <div id="vibrant" data-ghost-theme="vibrant"></div>`
    const ids = ['default', 'calm', 'mono', 'vibrant'] as const

    for (const mode of [null, 'light'] as const) {
      const modeAttribute = mode ? ` data-ghost-mode="${mode}"` : ''
      await loadThemeFixture(
        page,
        `<!doctype html><html data-ghost-theme="vibrant"${modeAttribute}><body>${hosts}</body></html>`,
        paletteSheets,
      )
      expect(
        await readTokens(page, [...ids], ['--ghost-action-primary-bg']),
      ).toEqual(
        Object.fromEntries(
          ids.map((id) => [id, primaryBg[id][mode ?? 'dark']]),
        ),
      )
    }
  })

  test('honor their own data-ghost-density under a forced ancestor mode', async ({
    page,
  }) => {
    await loadThemeFixture(
      page,
      `<!doctype html>
      <html data-ghost-theme="calm" data-ghost-mode="light">
        <body>
          <main id="calm-compact" data-ghost-theme="calm" data-ghost-density="compact">
            <span id="calm-compact-child"></span>
          </main>
          <main id="calm-spacious" data-ghost-theme="calm" data-ghost-density="spacious">
            <span id="calm-spacious-child"></span>
          </main>
          <main id="calm-unset" data-ghost-theme="calm"></main>
          <section data-ghost-mode="dark">
            <div id="default-spacious" class="ghost-theme" data-ghost-density="spacious"></div>
          </section>
        </body>
      </html>`,
      ['tokens.css', 'calm.css'],
    )

    expect(
      await readTokens(
        page,
        [
          'calm-compact',
          'calm-compact-child',
          'calm-spacious',
          'calm-spacious-child',
          'calm-unset',
          'default-spacious',
        ],
        [
          '--ghost-control-size-md-min',
          '--ghost-space-inset-md',
          '--ghost-radius-md',
        ],
      ),
    ).toEqual({
      // Radii resolve against each theme's --ghost-roundness (calm 0.5).
      'calm-compact': '2rem 0.75rem calc(0.25rem * 0.5)',
      'calm-compact-child': '2rem 0.75rem calc(0.25rem * 0.5)',
      'calm-spacious': '2.5rem 1.25rem calc(0.5rem * 0.5)',
      'calm-spacious-child': '2.5rem 1.25rem calc(0.5rem * 0.5)',
      // Calm's unset default is compact.
      'calm-unset': '2rem 0.75rem calc(0.25rem * 0.5)',
      'default-spacious': '2.5rem 1.25rem calc(0.5rem * 1)',
    })
  })

  test('keep the host density and app overrides below a nested data-ghost-mode', async ({
    page,
  }) => {
    await loadThemeFixture(
      page,
      `<!doctype html>
      <html>
        <body>
          <main id="calm" data-ghost-theme="calm">
            <section id="calm-dark" data-ghost-mode="dark">
              <span id="calm-dark-child"></span>
            </section>
            <div style="--ghost-space-gap-md: 3px">
              <section id="override-dark" data-ghost-mode="dark"></section>
            </div>
          </main>
          <main data-ghost-theme="default" data-ghost-density="spacious">
            <section id="spacious-light" data-ghost-mode="light"></section>
          </main>
        </body>
      </html>`,
      ['tokens.css', 'calm.css'],
    )

    expect(
      await readTokens(
        page,
        [
          'calm',
          'calm-dark',
          'calm-dark-child',
          'override-dark',
          'spacious-light',
        ],
        [
          '--ghost-action-primary-bg',
          '--ghost-control-size-md-min',
          '--ghost-space-gap-md',
          '--ghost-radius-md',
        ],
      ),
    ).toEqual({
      // Calm's unset default is compact; a dark island keeps it.
      calm: `${primaryBg.calm.dark} 2rem 0.5rem calc(0.25rem * 0.5)`,
      'calm-dark': `${primaryBg.calm.dark} 2rem 0.5rem calc(0.25rem * 0.5)`,
      'calm-dark-child': `${primaryBg.calm.dark} 2rem 0.5rem calc(0.25rem * 0.5)`,
      'override-dark': `${primaryBg.calm.dark} 2rem 3px calc(0.25rem * 0.5)`,
      'spacious-light': `${primaryBg.default.light} 2.5rem 1rem calc(0.5rem * 1)`,
    })
  })
})
