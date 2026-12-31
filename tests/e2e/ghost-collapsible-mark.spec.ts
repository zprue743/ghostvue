import type { Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support'

/*
 * The default disclosure mark and the shared edge of an open panel. See
 * "Default disclosure mark" in docs/components/collapsible-spec.md.
 */

async function open(page: Page, playgroundUrl: string) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${playgroundUrl}/collapsible-mark.html`)
  return (name: string) => {
    const trigger = page
      .getByRole('region', { name, exact: true })
      .locator('.ghost-collapsible-trigger')
    return {
      trigger,
      mark: () =>
        trigger.evaluate((element) => {
          const { backgroundColor, content, rotate } = getComputedStyle(
            element,
            '::after',
          )
          return { backgroundColor, drawn: content === '""', rotate }
        }),
      corners: () =>
        trigger.evaluate((element) => {
          const style = getComputedStyle(element)
          return {
            upper: Number.parseFloat(style.borderTopLeftRadius) > 0,
            lower: Number.parseFloat(style.borderBottomLeftRadius) > 0,
          }
        }),
    }
  }
}

test.describe('Collapsible mark @component:GhostCollapsible', () => {
  test('only a themed trigger of its own gets the mark, and one of them @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const part = await open(page, playgroundUrl)
    for (const name of ['Default', 'Plain', 'Apart', 'Disabled'])
      expect((await part(name).mark()).drawn, name).toBe(true)
    // The themed button draws its state layer there, which has no chevron.
    for (const name of ['Own mark', 'Headless'])
      expect((await part(name).mark()).drawn, name).toBe(false)
    for (const [name, clip] of [
      ['Default', true],
      ['Accordion', true],
      ['Reasoning', true],
      ['Tool call', true],
      ['Button', false],
      ['Link', false],
      ['No theme', false],
    ] as const) {
      const shapes = await part(name).trigger.evaluate((element) =>
        ['::before', '::after'].map((pseudo) =>
          getComputedStyle(element, pseudo).clipPath.startsWith('polygon'),
        ),
      )
      expect(shapes, name).toEqual([false, clip])
    }
    // It sits at the end edge, not beside the text.
    const { trigger } = part('Default')
    expect(
      await trigger.evaluate(
        (element) => getComputedStyle(element, '::after').marginInlineStart,
      ),
    ).not.toBe('0px')
  })

  test('the mark follows the state and stays out of the name', async ({
    page,
    playgroundUrl,
  }) => {
    const part = await open(page, playgroundUrl)
    const { trigger, mark } = part('Default')
    await expect(
      page
        .getByRole('region', { name: 'Default', exact: true })
        .getByRole('button', { name: 'Details', exact: true }),
    ).toHaveAttribute('aria-expanded', 'false')
    expect((await mark()).rotate).toBe('none')
    await trigger.click()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect((await mark()).rotate).toBe('180deg')
    const duration = () =>
      trigger.evaluate(
        (element) => getComputedStyle(element, '::after').transitionDuration,
      )
    expect(await duration()).toBe('0s')
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    expect(await duration()).not.toBe('0s')
  })

  test('an open framed panel shares one edge with its trigger @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const part = await open(page, playgroundUrl)
    for (const [name, joined] of [
      ['Default', true],
      ['Own mark', true],
      ['Plain', false],
      ['Apart', false],
    ] as const) {
      const { trigger, corners } = part(name)
      expect(await corners(), name).toEqual({ upper: true, lower: true })
      await trigger.click()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      expect(await corners(), name).toEqual({ upper: true, lower: !joined })
      await trigger.click()
      expect(await corners(), name).toEqual({ upper: true, lower: true })
    }
  })

  test('the mark shows in forced colors, and is gray while disabled', async ({
    page,
    playgroundUrl,
  }) => {
    const part = await open(page, playgroundUrl)
    await page.emulateMedia({ forcedColors: 'active' })
    const face = await part('Default').trigger.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    )
    const mark = await part('Default').mark()
    expect(mark.backgroundColor).not.toBe(face)
    expect((await part('Disabled').mark()).backgroundColor).not.toBe(
      mark.backgroundColor,
    )
    // Without a theme, a sign of the app's own is left alone.
    const plain = part('No theme')
    await plain.trigger.click()
    const own = await plain.mark()
    // Transparent: forced colors change only the channels before the alpha.
    expect(own.backgroundColor).toMatch(/, 0\)$/)
    expect(own.rotate).toBe('none')
  })

  test('a themed card that is a link does not underline its text', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await expect(page.getByRole('link', { name: /Q3 report/ })).toHaveCSS(
      'text-decoration-line',
      'none',
    )
  })
})
