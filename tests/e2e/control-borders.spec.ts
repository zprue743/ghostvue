import { expect, playgroundTest as test } from '../support/playground'

/*
 * `control.border` is the resting border of every themed text field and select
 * trigger, at least 3:1 on the page in each shipped palette and mode
 * (WCAG 2 1.4.11). The fixture shows one form per palette and mode.
 */
const palettes = ['default', 'calm', 'vibrant', 'mono'] as const
const modes = ['light', 'dark'] as const

/** Selector of the element that paints the border, per control. */
const controls = {
  input: '[data-control="input"]',
  textarea: '[data-control="textarea"]',
  select: '[data-control="select"]',
  combobox: '[data-control="combobox"]',
  'combobox trigger': '[data-control="combobox-trigger"]',
  'number input': '.ghost-number-input__input',
  'number input button': '.ghost-number-input__button',
  'date picker': '[data-control="date-picker"]',
  'date picker button': '[data-control="date-picker-trigger"]',
  'time picker': '[data-control="time-picker"]',
  'time picker button': '[data-control="time-picker-trigger"]',
  'input group': '[data-control="input-group"]',
  'password input': '.ghost-password-input',
  'PIN input': '.pin-input [data-part="cell"]',
  'tags input': '.tags-input',
  'prompt composer': '[data-control="composer"]',
} as const

test.beforeEach(async ({ page, playgroundUrl }) => {
  await page.goto(new URL('/control-borders.html', playgroundUrl).href)
  await expect(page.getByTestId('mono-dark')).toBeVisible()
})

for (const palette of palettes) {
  for (const mode of modes) {
    test(`form controls have a 3:1 border in ${palette} ${mode}`, async ({
      page,
    }) => {
      const measured = await page
        .getByTestId(`${palette}-${mode}`)
        .evaluate((form, selectors) => {
          const luminance = (color: string) => {
            const channels = (color.match(/\d+/g) ?? []).slice(0, 3)
            const [r = 0, g = 0, b = 0] = channels.map((channel) => {
              const value = Number(channel) / 255
              return value <= 0.04045
                ? value / 12.92
                : ((value + 0.055) / 1.055) ** 2.4
            })
            return 0.2126 * r + 0.7152 * g + 0.0722 * b
          }
          const probe = document.createElement('i')
          probe.style.color = 'var(--ghost-control-border)'
          form.append(probe)
          const token = getComputedStyle(probe).color
          probe.remove()
          const [darker = 0, lighter = 0] = [
            luminance(token),
            luminance(getComputedStyle(form).backgroundColor),
          ].sort((left, right) => left - right)
          return {
            token,
            contrast: (lighter + 0.05) / (darker + 0.05),
            borders: Object.entries(selectors).map(([name, selector]) => {
              const element = form.querySelector(selector)
              return [
                name,
                element && getComputedStyle(element).borderTopColor,
              ] as const
            }),
          }
        }, controls)

      expect(measured.token).toMatch(/^rgb\(/)
      expect(measured.contrast).toBeGreaterThanOrEqual(3)
      expect(Object.fromEntries(measured.borders)).toEqual(
        Object.fromEntries(
          Object.keys(controls).map((name) => [name, measured.token]),
        ),
      )
    })
  }
}

test('hover still changes the border in light mode', async ({ page }) => {
  const input = page
    .getByTestId('default-light')
    .getByRole('textbox', { name: 'Name' })
  const border = () =>
    input.evaluate((element) => getComputedStyle(element).borderTopColor)
  const resting = await border()
  await input.hover()
  await expect.poll(border).not.toBe(resting)
})
