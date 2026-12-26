import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { expect, test, type Page } from '@playwright/test'

/*
 * The `data-elevation` and `data-material` utilities on a themed GhostCard
 * (card spec, "Fix: elevation and material"). Every recipe has zero
 * specificity in one layer, so each check runs with the card recipe after the
 * shared recipes, as in default.css, and before them, as an app that imports
 * single files may have it.
 */
const themesSrc = resolve(process.cwd(), 'packages/themes/src')
const orders = {
  'card recipe last': ['recipes.css', 'ghost-card.css'],
  'card recipe first': ['ghost-card.css', 'recipes.css'],
} as const
const elevations = ['0', '1', '2', '3', '4', '5'] as const
const materials = ['solid', 'glass', 'grain'] as const

const surfaces = [
  '',
  ...elevations.map((level) => `data-elevation="${level}"`),
  ...materials.map((material) => `data-material="${material}"`),
  ...materials.map(
    (material) => `data-elevation="4" data-material="${material}"`,
  ),
]

const fixture = `<!doctype html>
<html class="ghost-theme" data-ghost-theme="default">
  <body>
    ${surfaces
      .map(
        (attributes) => `
          <section>
            <div class="plain" ${attributes}>Plain</div>
            <article class="ghost-card" data-themed ${attributes}>
              Card <article class="ghost-card nested" data-themed>Nested</article>
            </article>
          </section>`,
      )
      .join('')}
  </body>
</html>`

async function loadFixture(page: Page, order: readonly string[]) {
  await page.setContent(fixture)
  for (const sheet of ['generated/tokens.css', ...order]) {
    await page.addStyleTag({
      content: await readFile(resolve(themesSrc, sheet), 'utf8'),
    })
  }
}

/** Computed surface of the plain element, the card and the card inside it. */
async function readSurfaces(page: Page) {
  return page.locator('section').evaluateAll((sections) =>
    sections.map((section) => {
      const read = (selector: string) => {
        const element = section.querySelector(selector)
        if (!element) throw new Error(`No ${selector}`)
        const style = getComputedStyle(element)
        return {
          background: style.backgroundColor,
          border: `${style.borderTopWidth} ${style.borderTopStyle} ${style.borderTopColor}`,
          shadow: style.boxShadow,
          filter: style.backdropFilter,
          radius: style.borderTopLeftRadius,
          padding: style.paddingTop,
        }
      }
      return {
        plain: read('.plain'),
        card: read('section > .ghost-card'),
        nested: read('.nested'),
      }
    }),
  )
}

for (const [name, order] of Object.entries(orders)) {
  test.describe(name, () => {
    for (const mode of ['light', 'dark'] as const) {
      test(`a card takes elevation and material like a plain element, ${mode}`, async ({
        page,
      }) => {
        await loadFixture(page, order)
        await page.locator('html').evaluate((html, mode) => {
          html.dataset['ghostMode'] = mode
        }, mode)
        const [unset, ...rest] = await readSurfaces(page)
        if (!unset) throw new Error('No cards')
        const own = unset.card
        expect(own.shadow).not.toBe('none')

        for (const [index, { plain, card, nested }] of rest.entries()) {
          const label = surfaces[index + 1] ?? ''
          const elevated = label.includes('data-elevation')
          const glass = label.includes('glass')
          expect(card.background, label).toBe(plain.background)
          expect(card.filter, label).toBe(plain.filter)
          expect(card.border, label).toBe(
            elevated || glass ? plain.border : own.border,
          )
          expect(card.shadow, label).toBe(elevated ? plain.shadow : own.shadow)
          // Layout stays the card's, and a card inside keeps its own surface.
          expect(card.radius, label).toBe(own.radius)
          expect(card.padding, label).toBe(own.padding)
          expect(nested, label).toEqual(own)
        }
      })
    }

    test('noise stays inside the rounded corners', async ({ page }) => {
      await loadFixture(page, order)
      // Solid black noise at full strength on a white page.
      await page.addStyleTag({
        content: `html { background: #fff; }
          section { padding: 20px; }
          section > .ghost-card { --ghost-radius-md: 24px; box-shadow: none; }
          [data-material] {
            --ghost-material-glass-noise: linear-gradient(#000, #000);
            --ghost-material-glass-noise-opacity: 1;
            --ghost-material-grain-noise: linear-gradient(#000, #000);
            --ghost-material-grain-noise-opacity: 1;
          }`,
      })
      for (const material of ['glass', 'grain']) {
        const card = page.locator(
          `section > .ghost-card[data-material="${material}"]:not([data-elevation])`,
        )
        await card.scrollIntoViewIfNeeded()
        const box = await card.boundingBox()
        if (!box) throw new Error('No card')
        const pixel = async (x: number, y: number) => {
          const shot = await page.screenshot({
            clip: { x: Math.floor(x), y: Math.floor(y), width: 1, height: 1 },
          })
          return page.evaluate(async (data) => {
            const image = new Image()
            image.src = `data:image/png;base64,${data}`
            await image.decode()
            const canvas = document.createElement('canvas')
            const context = canvas.getContext('2d')
            context?.drawImage(image, 0, 0)
            return context?.getImageData(0, 0, 1, 1).data[0]
          }, shot.toString('base64'))
        }
        const corner = await pixel(box.x + 3, box.y + 3)
        const edge = await pixel(box.x + box.width / 2, box.y + 5)
        expect(corner, `${material} corner`).toBeGreaterThan(240)
        expect(edge, `${material} edge`).toBeLessThan(20)
      }
    })

    test('a card keeps a visible edge in forced colors', async ({ page }) => {
      await page.emulateMedia({ forcedColors: 'active' })
      await loadFixture(page, order)
      for (const [index, { card }] of (await readSurfaces(page)).entries()) {
        const label = surfaces[index]
        const [width = '', style, ...color] = card.border.split(' ')
        expect(parseFloat(width), label).toBeGreaterThan(0)
        expect(style, label).toBe('solid')
        expect(color.join(' '), label).not.toBe(card.background)
        expect(color.join(' '), label).not.toBe('rgba(0, 0, 0, 0)')
      }
    })
  })
}
