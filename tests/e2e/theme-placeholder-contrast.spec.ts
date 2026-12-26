import { paintedColor } from '../support/painted-color'
import { expect, playgroundTest as test } from '../support/playground'
import { wcagContrastRatio } from '../support/wcag-contrast'

/*
 * Placeholder text in the themed text controls. A `::placeholder` inside
 * `:where()` never matches, which leaves the browser's own gray on the text,
 * so these read the color the browser really uses.
 */
const controls = ['Name', 'Notes', 'Tags'] as const

test.describe('Themed placeholder color', () => {
  for (const mode of ['light', 'dark'] as const) {
    for (const scope of ['page', 'nested'] as const) {
      test(`uses the muted text token at 4.5:1 in ${mode} mode, ${scope} host`, async ({
        page,
        playgroundUrl,
      }) => {
        await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' })
        await page.goto(`${playgroundUrl}/theme-states.html`)
        const host = page.getByTestId(`${scope}-lists`)

        for (const name of controls) {
          const control = host.getByRole('textbox', {
            name: `${name} in the ${scope} scope`,
          })
          await expect(control).toHaveAttribute('placeholder', /\S/)
          const style = await control.evaluate((element) => {
            const placeholder = getComputedStyle(element, '::placeholder')
            // Every fill from the host inwards; the tags entry has none.
            const fills: string[] = []
            for (
              let part: Element | null = element;
              part;
              part = part.parentElement
            ) {
              fills.unshift(getComputedStyle(part).backgroundColor)
            }
            return {
              color: placeholder.color,
              opacity: Number(placeholder.opacity),
              token:
                getComputedStyle(element).getPropertyValue(
                  '--ghost-text-muted',
                ),
              fills: fills.map((color) => ({ color })),
            }
          })
          const background = await paintedColor(control, style.fills)
          const text = await paintedColor(control, [
            ...style.fills,
            { color: style.color, opacity: style.opacity },
          ])
          expect(text, name).toBe(
            await paintedColor(control, [{ color: style.token }]),
          )
          expect(
            wcagContrastRatio(text, background),
            name,
          ).toBeGreaterThanOrEqual(4.5)
        }
      })
    }
  }
})
