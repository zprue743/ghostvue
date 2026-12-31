import { expect, test, type Locator } from '@playwright/test'

import { startStaticServer } from './static-server'
import { AxeBuilder } from '../support'

const themes = ['default', 'calm', 'vibrant', 'mono'] as const
const appearances = ['light', 'dark'] as const
const variants = ['solid', 'soft', 'outline', 'ghost'] as const

/** Contrast of the alert text and of one action against the alert's fill. */
async function measureAlertContrast(alert: Locator, action: Locator) {
  return alert.evaluate(
    (root, button) => {
      const context = document.createElement('canvas').getContext('2d')
      if (!context) throw new Error('Canvas is required to resolve CSS colors')
      const color = (value: string) => {
        context.clearRect(0, 0, 1, 1)
        context.fillStyle = value
        context.fillRect(0, 0, 1, 1)
        return context.getImageData(0, 0, 1, 1).data
      }
      const luminance = (rgba: Uint8ClampedArray) => {
        const linear = (channel = 0) => {
          const value = channel / 255
          return value <= 0.04045
            ? value / 12.92
            : ((value + 0.055) / 1.055) ** 2.4
        }
        return (
          0.2126 * linear(rgba[0]) +
          0.7152 * linear(rgba[1]) +
          0.0722 * linear(rgba[2])
        )
      }
      let surface: Element | null = root
      while (
        surface &&
        color(getComputedStyle(surface).backgroundColor)[3] === 0
      ) {
        surface = surface.parentElement
      }
      if (!surface) throw new Error('Expected an opaque alert surface')
      const style = getComputedStyle(surface)
      // Shipped alert gradients use color functions for their stops.
      // Check every stop as well as the fallback fill.
      const backgrounds = [
        style.backgroundColor,
        ...(style.backgroundImage.match(
          /(?:rgba?|oklch|oklab|color)\([^()]+\)/g,
        ) ?? []),
      ].map((value) => luminance(color(value)))
      const ratio = (value: string) => {
        const foreground = luminance(color(value))
        return Math.min(
          ...backgrounds.map(
            (background) =>
              (Math.max(foreground, background) + 0.05) /
              (Math.min(foreground, background) + 0.05),
          ),
        )
      }
      const title = root.querySelector('[data-part="title"]')
      const message = root.querySelector('[data-part="message"]')
      if (!title || !message) {
        throw new Error('Expected a visible title and message')
      }
      const buttonStyle = getComputedStyle(button)
      return {
        title: ratio(getComputedStyle(title).color),
        message: ratio(getComputedStyle(message).color),
        action: ratio(buttonStyle.color),
        border: ratio(buttonStyle.borderTopColor),
        focus: ratio(buttonStyle.outlineColor),
        borderAlpha: color(buttonStyle.borderTopColor)[3],
      }
    },
    await action.elementHandle(),
  )
}

// Each case is a registered example alert with one outline or ghost action.
// `shown` is the tone the example ships; the other tones reuse its alert.
const actionCases = [
  {
    tone: 'neutral',
    shown: 'danger',
    exampleId: 'inline-alert/billing-notices',
    action: 'Retry charge',
  },
  {
    tone: 'accent',
    shown: 'danger',
    exampleId: 'inline-alert/billing-notices',
    action: 'Retry charge',
  },
  {
    tone: 'danger',
    shown: 'danger',
    exampleId: 'inline-alert/billing-notices',
    action: 'Retry charge',
  },
  {
    tone: 'success',
    shown: 'success',
    exampleId: 'inline-alert/status-tones',
    action: 'View uptime report',
  },
  {
    tone: 'warning',
    shown: 'warning',
    exampleId: 'inline-alert/status-tones',
    action: 'Review replicas',
  },
] as const

for (const { tone, shown, exampleId, action: actionName } of actionCases) {
  for (const theme of themes) {
    for (const mode of appearances) {
      test(`${tone} alert actions meet contrast in ${theme} ${mode}`, async ({
        page,
      }) => {
        const playground = await startStaticServer('apps/playground/dist')
        try {
          await page.emulateMedia({ reducedMotion: 'reduce' })
          await page.goto(
            `${playground.url}/examples.html?id=${exampleId}&theme=${theme}&mode=${mode}`,
          )
          // Measure the settled variants, even when the token host still
          // animates a color change under prefers-reduced-motion.
          await page.addStyleTag({
            content:
              '.ghost-inline-alert, .ghost-inline-alert * { transition: none !important; animation: none !important; }',
          })
          const action = page.getByRole('button', { name: actionName })
          const alert = page
            .locator('.ghost-inline-alert')
            .filter({ has: action })
          await expect(action).toBeVisible()
          await expect(alert).toHaveAttribute('data-tone', shown)
          await alert.evaluate((root, value) => {
            if (value === 'neutral') root.removeAttribute('data-tone')
            else root.setAttribute('data-tone', value)
          }, tone)
          await page.keyboard.press('Tab')
          await action.focus()
          await expect(action).toBeFocused()
          await expect(action).toHaveCSS('outline-style', 'solid')

          for (const variant of variants) {
            // Exercise the recipe hooks emitted by the public variants while
            // keeping the published action and its surrounding surface intact.
            await alert.evaluate((root, treatment) => {
              if (treatment === 'soft') root.removeAttribute('data-variant')
              else root.setAttribute('data-variant', treatment)
            }, variant)

            for (const buttonVariant of ['outline', 'ghost'] as const) {
              await action.evaluate((button, treatment) => {
                button.setAttribute('data-variant', treatment)
              }, buttonVariant)
              const ratios = await measureAlertContrast(alert, action)
              const description = `${theme} ${mode} ${tone} ${variant} alert, ${buttonVariant} button`
              test.info().annotations.push({
                type: description,
                description: JSON.stringify(ratios),
              })
              expect
                .soft(ratios.title, `${description} title`)
                .toBeGreaterThanOrEqual(4.5)
              expect
                .soft(ratios.message, `${description} message`)
                .toBeGreaterThanOrEqual(4.5)
              expect
                .soft(ratios.action, `${description} label`)
                .toBeGreaterThanOrEqual(4.5)
              expect
                .soft(ratios.focus, `${description} focus ring`)
                .toBeGreaterThanOrEqual(3)
              if (buttonVariant === 'outline') {
                expect
                  .soft(ratios.borderAlpha, `${description} border opacity`)
                  .toBe(255)
                expect
                  .soft(ratios.border, `${description} border`)
                  .toBeGreaterThanOrEqual(3)
              } else {
                expect
                  .soft(ratios.borderAlpha, `${description} border opacity`)
                  .toBe(0)
              }
            }
          }
        } finally {
          await playground.close()
        }
      })
    }
  }
}

for (const theme of themes) {
  for (const mode of appearances) {
    test(`the close button is visible on every alert in ${theme} ${mode}`, async ({
      page,
    }) => {
      const playground = await startStaticServer('apps/playground/dist')
      try {
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.goto(
          `${playground.url}/examples.html?id=inline-alert/icon-and-close&theme=${theme}&mode=${mode}`,
        )
        await page.addStyleTag({
          content:
            '.ghost-inline-alert, .ghost-inline-alert * { transition: none !important; animation: none !important; }',
        })
        const alert = page.locator('.ghost-inline-alert').first()
        const close = alert.locator('[data-part="close"]')
        await page.keyboard.press('Tab')
        await close.focus()
        await expect(close).toHaveCSS('outline-style', 'solid')

        for (const tone of [
          'neutral',
          'accent',
          'danger',
          'success',
          'warning',
        ]) {
          for (const variant of variants) {
            await alert.evaluate(
              (root, [nextTone, nextVariant]) => {
                root.setAttribute('data-tone', nextTone)
                root.setAttribute('data-variant', nextVariant)
              },
              [tone, variant] as const,
            )
            const ratios = await measureAlertContrast(alert, close)
            const description = `${theme} ${mode} ${tone} ${variant} close button`
            expect
              .soft(ratios.action, `${description} mark`)
              .toBeGreaterThanOrEqual(3)
            expect
              .soft(ratios.focus, `${description} focus ring`)
              .toBeGreaterThanOrEqual(3)
          }
        }
      } finally {
        await playground.close()
      }
    })
  }
}

test('the alert icon is hidden from assistive technology in every announce mode', async ({
  page,
}) => {
  const playground = await startStaticServer('apps/playground/dist')
  try {
    await page.goto(
      `${playground.url}/examples.html?id=inline-alert/icon-and-close`,
    )
    const alert = page.locator('.ghost-inline-alert').first()
    // An app may pass an icon that has its own name.
    await alert.locator('[data-part="icon"] svg').evaluate((icon) => {
      icon.removeAttribute('aria-hidden')
      icon.setAttribute('role', 'img')
      icon.setAttribute('aria-label', 'Warning triangle')
    })
    for (const role of [null, 'status', 'alert']) {
      await alert.evaluate((root, value) => {
        if (value) root.setAttribute('role', value)
        else root.removeAttribute('role')
      }, role)
      const tree = await alert.ariaSnapshot()
      expect(tree).toContain('You have used 90% of your storage')
      expect(tree).not.toContain('Warning triangle')
      expect(tree).not.toContain('img')
      if (role) expect(tree).toContain(`- ${role}:`)
    }
  } finally {
    await playground.close()
  }
})

for (const { name, dir, width, rootFontSize } of [
  { name: 'at desktop width', dir: 'ltr', width: 900, rootFontSize: '' },
  { name: 'at 320px', dir: 'ltr', width: 320, rootFontSize: '' },
  { name: 'at 200% text size', dir: 'ltr', width: 640, rootFontSize: '200%' },
  { name: 'in rtl at 320px', dir: 'rtl', width: 320, rootFontSize: '' },
]) {
  test(`the alert icon and close button keep their own space ${name}`, async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(
        `${playground.url}/examples.html?id=inline-alert/icon-and-close`,
      )
      const alerts = page.locator('.ghost-inline-alert')
      await expect(alerts).toHaveCount(2)
      await page.evaluate(
        ([direction, fontSize]) => {
          document.documentElement.dir = direction
          document.documentElement.style.fontSize = fontSize
        },
        [dir, rootFontSize] as const,
      )
      const layouts = await alerts.evaluateAll((roots) =>
        roots.map((root) => {
          const box = (element: Element | Range | null) => {
            if (!element) throw new Error('Expected an alert part')
            const { left, right, top, bottom } = element.getBoundingClientRect()
            return { left, right, top, bottom }
          }
          const part = (name: string) =>
            root.querySelector(`[data-part="${name}"]`)
          // A range measures the words, not the box that holds them.
          const text = document.createRange()
          const title = part('title')
          if (!title) throw new Error('Expected an alert title')
          text.selectNodeContents(title)
          const firstLine = text.getClientRects()[0]
          if (!firstLine) throw new Error('Expected a line of text')
          const message = part('message')
          return {
            root: box(root),
            icon: box(root.querySelector('[data-part="icon"] svg')),
            close: box(part('close')),
            texts: [title, ...(message ? [message] : [])].map(box),
            firstLineCenter: (firstLine.top + firstLine.bottom) / 2,
          }
        }),
      )
      for (const { root, icon, close, texts, firstLineCenter } of layouts) {
        for (const text of texts) {
          if (dir === 'rtl') {
            expect(text.left).toBeGreaterThanOrEqual(close.right)
            expect(text.right).toBeLessThanOrEqual(icon.left)
          } else {
            expect(text.right).toBeLessThanOrEqual(close.left)
            expect(text.left).toBeGreaterThanOrEqual(icon.right)
          }
        }
        for (const mark of [icon, close]) {
          expect(
            Math.abs((mark.top + mark.bottom) / 2 - firstLineCenter),
          ).toBeLessThanOrEqual(1.5)
        }
        expect(close.top).toBeGreaterThanOrEqual(root.top)
        expect(close.bottom).toBeLessThanOrEqual(root.bottom)
        expect(close.left).toBeGreaterThanOrEqual(root.left)
        expect(close.right).toBeLessThanOrEqual(root.right)
      }

      // The second alert has only a close button, so nothing follows its title.
      const [, closeOnly] = layouts
      const title = closeOnly?.texts[0]
      if (!closeOnly || !title) throw new Error('Expected two alerts')
      expect(
        Math.abs(
          title.top -
            closeOnly.root.top -
            (closeOnly.root.bottom - title.bottom),
        ),
      ).toBeLessThanOrEqual(1)
    } finally {
      await playground.close()
    }
  })
}

test.describe('closing an alert inside a form', () => {
  test.use({ hasTouch: true })

  for (const [name, press] of [
    ['Enter', (close: Locator) => close.press('Enter')],
    ['Space', (close: Locator) => close.press('Space')],
    ['a click', (close: Locator) => close.click()],
    ['a tap', (close: Locator) => close.tap()],
  ] as const) {
    test(`runs once with ${name} and does not submit`, async ({ page }) => {
      const playground = await startStaticServer('apps/playground/dist')
      try {
        await page.goto(
          `${playground.url}/examples.html?id=inline-alert/icon-and-close`,
        )
        const close = page.getByRole('button', {
          name: 'Dismiss storage notice',
        })
        await close.evaluate((button) => {
          const form = document.createElement('form')
          const alert = button.closest('.ghost-inline-alert')
          alert?.before(form)
          if (alert) form.append(alert)
          document.body.dataset['clicks'] = '0'
          document.body.dataset['submits'] = '0'
          button.addEventListener('click', () => {
            document.body.dataset['clicks'] = String(
              Number(document.body.dataset['clicks']) + 1,
            )
          })
          form.addEventListener('submit', (event) => {
            event.preventDefault()
            document.body.dataset['submits'] = '1'
          })
        })
        await press(close)
        await expect(close).toHaveCount(0)
        await expect(
          page.getByRole('button', { name: 'Show all notices' }),
        ).toBeFocused()
        await expect(page.locator('body')).toHaveAttribute('data-clicks', '1')
        await expect(page.locator('body')).toHaveAttribute('data-submits', '0')
      } finally {
        await playground.close()
      }
    })
  }
})

for (const mode of appearances) {
  test(`status tones stay distinct from neutral and danger in mono ${mode}`, async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(
        `${playground.url}/examples.html?id=inline-alert/status-tones&theme=mono&mode=${mode}`,
      )
      const alerts = page.locator('.ghost-inline-alert')
      await expect(alerts).toHaveCount(4)
      await page.addStyleTag({
        content:
          '.ghost-inline-alert, .ghost-inline-alert * { transition: none !important; animation: none !important; }',
      })

      // Mono has a grey accent, so only the status tokens can tell these apart.
      const resolved = await alerts.evaluateAll((roots) =>
        roots.map((root) => {
          const title = root.querySelector('[data-part="title"]')
          if (!title) throw new Error('Expected an alert title')
          return {
            tone: root.getAttribute('data-tone') ?? 'neutral',
            text: getComputedStyle(title).color,
            fill: getComputedStyle(root).backgroundColor,
          }
        }),
      )
      expect(resolved.map(({ tone }) => tone)).toEqual([
        'neutral',
        'success',
        'warning',
        'danger',
      ])
      for (let index = 1; index < resolved.length; index += 1) {
        const previous = resolved[index - 1]
        const current = resolved[index]
        if (!previous || !current) continue
        const pair = `${previous.tone} and ${current.tone}`
        expect.soft(current.text, `${pair} text`).not.toBe(previous.text)
        expect.soft(current.fill, `${pair} fill`).not.toBe(previous.fill)
      }
    } finally {
      await playground.close()
    }
  })
}

test('GhostInlineAlert status-tones example passes axe', async ({ page }) => {
  const playground = await startStaticServer('apps/playground/dist')
  try {
    await page.goto(
      `${playground.url}/examples.html?id=inline-alert/status-tones`,
    )
    await expect(page.locator('.ghost-inline-alert')).toHaveCount(4)
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  } finally {
    await playground.close()
  }
})

test('GhostInlineAlert table-error example passes axe', async ({ page }) => {
  const playground = await startStaticServer('apps/playground/dist')
  try {
    await page.goto(
      `${playground.url}/examples.html?id=inline-alert/table-error`,
    )
    await expect(page.getByTestId('table-load-error')).toBeVisible()
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  } finally {
    await playground.close()
  }
})

test('GhostInlineAlert live example mounts alert and keeps retry focusable', async ({
  page,
}) => {
  const playground = await startStaticServer('apps/playground/dist')
  try {
    await page.goto(`${playground.url}/examples.html?id=inline-alert/live`)
    await page.getByRole('button', { name: 'Simulate save failure' }).click()
    await expect(page.getByRole('alert')).toBeVisible()
    await page.getByRole('button', { name: 'Retry save' }).focus()
    await expect(page.getByRole('button', { name: 'Retry save' })).toBeFocused()
    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  } finally {
    await playground.close()
  }
})

for (const dir of ['ltr', 'rtl'] as const) {
  test(`a ghost action lines up with the text above it in ${dir}`, async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(
        `${playground.url}/examples.html?id=inline-alert/status-tones`,
      )
      const action = page.getByRole('button', { name: 'View uptime report' })
      await expect(action).toBeVisible()
      await page.evaluate((value) => {
        document.documentElement.dir = value
      }, dir)
      const starts = await action.evaluate((button, rtl) => {
        const alert = button.closest('.ghost-inline-alert')
        const message = alert?.querySelector('[data-part="message"]')
        if (!alert || !message) throw new Error('Expected an alert message')
        const textStart = (element: Element) => {
          const range = document.createRange()
          range.selectNodeContents(element)
          const lines = [...range.getClientRects()].filter((r) => r.width > 0)
          return rtl
            ? -Math.max(...lines.map((line) => line.right))
            : Math.min(...lines.map((line) => line.left))
        }
        const edge = (element: Element) => {
          const box = element.getBoundingClientRect()
          return rtl ? -box.right : box.left
        }
        return {
          label: textStart(button),
          message: textStart(message),
          button: edge(button),
          alert: edge(alert),
        }
      }, dir === 'rtl')
      expect(Math.abs(starts.label - starts.message)).toBeLessThan(1)
      // The hover fill does not reach over the edge of the alert.
      expect(starts.button).toBeGreaterThanOrEqual(starts.alert)
    } finally {
      await playground.close()
    }
  })
}

for (const variant of ['soft', 'outline', 'ghost'] as const) {
  test(`--ghost-inline-alert-foreground colors the text of a danger ${variant} alert`, async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(`${playground.url}/examples.html?id=inline-alert/themed`)
      const alert = page.locator('.ghost-inline-alert[data-tone="danger"]')
      await expect(alert).toBeVisible()
      const colors = await alert.evaluate((element, value) => {
        element.setAttribute('data-variant', value)
        const read = () =>
          ['title', 'message'].map((part) => {
            const text = element.querySelector(`[data-part="${part}"]`)
            if (!text) throw new Error(`Expected a ${part}`)
            return getComputedStyle(text).color
          })
        const own = read()
        ;(element as HTMLElement).style.setProperty(
          '--ghost-inline-alert-foreground',
          'rgb(1, 2, 3)',
        )
        return { own, set: read() }
      }, variant)
      expect(colors.set).toEqual(['rgb(1, 2, 3)', 'rgb(1, 2, 3)'])
      expect(colors.own).not.toContain('rgb(1, 2, 3)')
    } finally {
      await playground.close()
    }
  })
}
