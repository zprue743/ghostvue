import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

import { expect, test, type Locator } from '@playwright/test'

import { playgroundTest, waitForExamplePreview } from '../support'

/*
 * While a themed button loads, only its loading mark may be visible. Text is
 * transparent; every element in the slot has to be hidden without changing the
 * size or the accessible name of the button.
 */
const themesSrc = resolve(process.cwd(), 'packages/themes/src')

/**
 * A source sheet with its relative imports inlined, as the package build does.
 * CI's browser jobs have no `packages/themes/dist`.
 */
async function themeFile(name: string): Promise<string> {
  const path = resolve(themesSrc, name)
  let css = await readFile(path, 'utf8')
  for (const [statement, file = ''] of css.matchAll(/@import '(\.[^']+)';/g)) {
    const imported = await themeFile(resolve(dirname(path), file))
    css = css.replace(statement, () => imported)
  }
  return css
}

const content = {
  icon: '<svg data-probe data-part="icon" aria-hidden="true" viewBox="0 0 16 16"><path data-probe d="M1 1h14v14H1z" fill="red" /></svg>',
  image: `<img data-probe alt="Acme" width="16" height="16" src="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" fill="red"/></svg>')}" />`,
  // The wrapper of a themed child has no box, so its own opacity does nothing.
  badge:
    '<span class="ghost-themed-scope"><span data-probe class="ghost-badge" data-tone="danger" data-variant="solid">Beta</span></span>',
  // A recipe with an opacity of its own.
  avatar:
    '<span class="ghost-themed-scope"><span data-probe class="ghost-avatar" data-state="loading">AB</span></span>',
}
const mark =
  '<span data-mark data-part="loading-indicator" aria-hidden="true"><i data-mark>…</i></span>'
const marks = {
  ring: '',
  direct: mark,
  nested: `<span class="row"><b data-probe>New</b>${mark}</span>`,
}

const button = (variant: string, root: string, inner: string) =>
  root === 'button'
    ? `<button class="ghost-button" data-variant="${variant}">${inner}</button>`
    : `<a href="#" class="ghost-link" data-appearance="button" data-variant="${variant}">${inner}</a>`

/** Whether each matching element paints, its ancestors' opacity included. */
const painted = (elements: Locator) =>
  elements.evaluateAll((nodes) =>
    nodes.map((node) => node.checkVisibility({ opacityProperty: true })),
  )

test('only the loading mark of a loading button is visible @cross-browser', async ({
  page,
}) => {
  const styles = {
    'default.css': [await themeFile('default.css')],
    'button recipe first': await Promise.all(
      [
        'generated/tokens.css',
        'base.css',
        'ghost-button.css',
        'ghost-link.css',
        'ghost-badge.css',
        'ghost-avatar.css',
      ].map(themeFile),
    ),
  }

  for (const [order, sheets] of Object.entries(styles)) {
    await page.setContent(
      `<!doctype html><html><head>${sheets
        .map((css) => `<style>${css}</style>`)
        .join(
          '',
        )}</head><body><div class="ghost-theme" data-ghost-theme="default"></div></body></html>`,
    )
    const host = page.locator('.ghost-theme')
    for (const root of ['button', 'link']) {
      for (const variant of ['solid', 'soft', 'outline', 'ghost']) {
        for (const [position, indicator] of Object.entries(marks)) {
          await test.step(`${order}, ${root}, ${variant}, ${position}`, async () => {
            await host.evaluate(
              (element, html) => {
                element.innerHTML = html
              },
              button(
                variant,
                root,
                `${Object.values(content).join('')}Sign in${indicator}`,
              ),
            )
            const action = host.locator('.ghost-button, .ghost-link')
            const probes = host.locator('[data-probe]')
            const name = `Acme Beta AB Sign in${position === 'nested' ? ' New' : ''}`
            const setState = (loading: boolean) =>
              action.evaluate((element, on) => {
                if (on) element.setAttribute('data-state', 'loading')
                else element.removeAttribute('data-state')
              }, loading)

            const idleBox = await action.boundingBox()
            expect(await painted(probes)).not.toContain(false)
            await expect(action).toHaveAccessibleName(name)

            await setState(true)
            expect(await painted(probes)).not.toContain(true)
            expect(await painted(host.locator('[data-mark]'))).not.toContain(
              false,
            )
            expect(await action.boundingBox()).toEqual(idleBox)
            await expect(action).toHaveAccessibleName(name)

            await setState(false)
            expect(await painted(probes)).not.toContain(false)
            expect(await action.boundingBox()).toEqual(idleBox)
          })
        }
      }
    }
  }
})

test('the spotlight layer of a loading button is not hidden', async ({
  page,
}) => {
  await page.setContent(
    `<!doctype html><html><head><style>${await themeFile('default.css')}</style></head>
    <body><div class="ghost-theme" data-ghost-theme="default">${button(
      'solid',
      'button',
      '<span data-part="glow" aria-hidden="true"></span>Save',
    )}</div></body></html>`,
  )
  const glow = page.locator('[data-part="glow"]')
  const opacity = () => glow.evaluate((node) => getComputedStyle(node).opacity)
  const idle = await opacity()
  await page
    .getByRole('button')
    .evaluate((element) => element.setAttribute('data-state', 'loading'))
  expect(await opacity()).toBe(idle)
})

playgroundTest(
  'the marked parts example swaps its icons for the custom mark',
  async ({ page, playgroundUrl }) => {
    await page.clock.install()
    await waitForExamplePreview(page, playgroundUrl, 'button/marked-parts')
    await page.clock.pauseAt(Date.now() + 60_000)
    const sync = page.getByRole('button', { name: 'Sync calendar' })
    const icons = sync.locator('[data-part="icon"]')
    const idleBox = await sync.boundingBox()
    expect(await painted(icons)).toEqual([true, true])

    await sync.focus()
    await page.keyboard.press('Enter')
    await expect(sync).toHaveAttribute('aria-busy', 'true')
    expect(await painted(icons)).toEqual([false, false])
    expect(
      await painted(sync.locator('[data-part="loading-indicator"]')),
    ).toEqual([true])
    expect(await sync.boundingBox()).toEqual(idleBox)
    await expect(sync).toBeFocused()

    await page.clock.runFor(2_000)
    await expect(sync).not.toHaveAttribute('aria-busy', 'true')
    expect(await painted(icons)).toEqual([true, true])
  },
)
