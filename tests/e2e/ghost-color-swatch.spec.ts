import type { GhostExampleId } from '../../examples/registry'
import { axeScan } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

const EXAMPLES = [
  'color-swatch/tokens',
  'color-swatch/standalone',
  'color-swatch/transparency',
  'color-swatch/headless',
] as const satisfies readonly GhostExampleId[]

const fillOf = (element: Element) =>
  getComputedStyle(element, '::before').backgroundColor

test.describe('GhostColorSwatch @component:GhostColorSwatch', () => {
  test('exposes a named swatch as an image and hides one beside its label', async ({
    page,
    playgroundUrl,
  }) => {
    const table = await waitForExamplePreview(
      page,
      playgroundUrl,
      'color-swatch/standalone',
    )
    await expect(table.getByRole('img')).toHaveCount(3)
    await expect(
      table.getByRole('img', { name: 'Blue, #1d4ed8', exact: true }),
    ).toBeVisible()

    const list = await waitForExamplePreview(
      page,
      playgroundUrl,
      'color-swatch/tokens',
    )
    await expect(list.locator('.ghost-color-swatch')).toHaveCount(5)
    await expect(list.getByRole('img')).toHaveCount(0)
    await expect(list.getByRole('listitem').first()).toMatchAriaSnapshot(`
      - listitem:
        - text: Primary action
        - code: "--ghost-action-primary-bg"
    `)
  })

  test('paints the authored color, and a token color follows the theme mode', async ({
    page,
    playgroundUrl,
  }) => {
    const table = await waitForExamplePreview(
      page,
      playgroundUrl,
      'color-swatch/standalone',
    )
    expect(await table.getByRole('img').first().evaluate(fillOf)).toBe(
      'rgb(29, 78, 216)',
    )

    const fills: string[] = []
    for (const mode of ['light', 'dark'] as const) {
      const list = await waitForExamplePreview(
        page,
        playgroundUrl,
        'color-swatch/tokens',
        mode,
      )
      const swatch = list.locator('.ghost-color-swatch').first()
      const [fill, token] = await swatch.evaluate((element) => {
        const probe = document.createElement('i')
        probe.style.color = 'var(--ghost-action-primary-bg)'
        element.append(probe)
        const color = getComputedStyle(probe).color
        probe.remove()
        return [getComputedStyle(element, '::before').backgroundColor, color]
      })
      expect(fill).toBe(token)
      fills.push(fill)
    }
    expect(fills[0]).not.toBe(fills[1])
  })

  test('forced colors keep the color and give the edge the system text color', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const table = await waitForExamplePreview(
      page,
      playgroundUrl,
      'color-swatch/standalone',
    )
    const swatch = table.getByRole('img').first()
    expect(await swatch.evaluate(fillOf)).toBe('rgb(29, 78, 216)')
    const [border, text] = await swatch.evaluate((element) => {
      const probe = document.createElement('i')
      probe.style.color = 'CanvasText'
      document.body.append(probe)
      const color = getComputedStyle(probe).color
      probe.remove()
      return [getComputedStyle(element).borderTopColor, color]
    })
    expect(border).toBe(text)
  })

  test('every example passes axe in light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const id of EXAMPLES)
      for (const mode of ['light', 'dark'] as const)
        await axeScan(page, playgroundUrl, id, { mode })
  })
})
