import { expect, test, type Locator, type Page } from '@playwright/test'

import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

let playground: Awaited<ReturnType<typeof startStaticServer>>

test.beforeAll(async () => {
  playground = await startStaticServer('apps/playground/dist')
})

test.afterAll(async () => {
  await playground.close()
})

async function openExample(page: Page, id: string): Promise<Locator> {
  await page.goto(`${playground.url}/examples.html?id=${id}`)
  const preview = page.getByTestId('ghost-example-preview')
  await expect(preview).toBeVisible()
  return preview
}

/** Icon size and paint next to the font size and color of what holds it. */
function measure(icon: Locator) {
  return icon.evaluate((element) => {
    const holder = element.closest('.ghost-themed-scope')?.parentElement
    if (!holder) throw new Error('The icon is not themed')
    const box = element.getBoundingClientRect()
    const holderStyle = getComputedStyle(holder)
    return {
      width: box.width,
      height: box.height,
      stroke: getComputedStyle(element).stroke,
      fontSize: Number.parseFloat(holderStyle.fontSize),
      color: holderStyle.color,
    }
  })
}

test.describe('GhostIcon', () => {
  test('follows the size and color of the control around it', async ({
    page,
  }) => {
    const preview = await openExample(page, 'icon/in-controls')
    const icons = preview.locator('.ghost-icon')
    await expect(icons).toHaveCount(6)

    const widths: number[] = []
    for (const icon of await icons.all()) {
      const { width, height, stroke, fontSize, color } = await measure(icon)
      expect(width).toBeCloseTo(fontSize * 1.1, 0)
      expect(height).toBeCloseTo(width, 1)
      expect(stroke).toBe(color)
      widths.push(width)
    }

    const [small, medium, large] = widths
    expect(small).toBeLessThan(medium ?? 0)
    expect(medium).toBeLessThan(large ?? 0)
  })

  test('leaves the name of an icon-only button to the button', async ({
    page,
  }) => {
    const preview = await openExample(page, 'icon/in-controls')

    await expect(
      preview.getByRole('button', { name: 'Roll back', exact: true }),
    ).toHaveCount(4)
    await expect(preview.getByRole('img')).toHaveCount(0)
  })

  test('hides icons that sit beside a label', async ({ page }) => {
    const preview = await openExample(page, 'icon/navigation')

    await expect(preview.locator('.ghost-icon')).toHaveCount(4)
    await expect(preview.getByRole('img')).toHaveCount(0)
    await expect(
      preview.getByRole('link', { name: 'Billing', exact: true }),
    ).toBeVisible()
  })

  test('exposes a named icon as an image', async ({ page }) => {
    const preview = await openExample(page, 'icon/named')

    await expect(preview.getByRole('img', { name: 'Passed' })).toHaveCount(3)
    await expect(preview.getByRole('img', { name: 'Failed' })).toHaveCount(1)
    await expect(
      preview.getByRole('cell', { name: 'Failed', exact: true }),
    ).toBeVisible()
  })

  test("sizes and names an icon library's component", async ({ page }) => {
    await page.goto(playground.url)

    const icon = page.getByTestId('icon-library')
    const { width, fontSize } = await measure(icon)
    expect(width).toBeCloseTo(fontSize * 1.1, 0)
    // The library asks for 48px. The icon's own box wins.
    const artwork = await icon.locator('svg').boundingBox()
    expect(artwork?.width).toBeCloseTo(width, 1)
    expect(artwork?.height).toBeCloseTo(width, 1)

    await expect(page.getByRole('img', { name: 'Stopped' })).toBeVisible()
  })

  test('keeps its color in forced colors', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const preview = await openExample(page, 'icon/in-controls')

    const { stroke, color } = await measure(
      preview.locator('.ghost-icon').first(),
    )
    expect(stroke).toBe(color)
  })

  for (const id of ['navigation', 'in-controls', 'named', 'headless']) {
    test(`${id} example has no accessibility violations`, async ({ page }) => {
      await openExample(page, `icon/${id}`)
      const results = await new AxeBuilder({ page }).analyze()
      expect(results.violations).toEqual([])
    })
  }
})
