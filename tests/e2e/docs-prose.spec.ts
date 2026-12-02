import type { Locator, Page } from '@playwright/test'

import { AxeBuilder } from '../support'
import { docsTest as test, expect } from '../support/docs'

/*
 * The prose example in the docs host (docs/themes/prose.md). The preview sits
 * inside VitePress `.vp-doc`, whose markdown styles and the demo canvas reset
 * rank below `ghostvue-theme`, so prose must still paint every covered element
 * from tokens in both color modes and at every density on `<html>`.
 */

const id = 'prose/release-notes'
const modes = ['light', 'dark'] as const
const densities = ['compact', 'comfortable', 'spacious'] as const

async function openProsePage(
  page: Page,
  docsUrl: string,
  mode: (typeof modes)[number],
): Promise<Locator> {
  await page.addInitScript((appearance) => {
    localStorage.setItem('vitepress-theme-appearance', appearance)
  }, mode)
  await page.goto(`${docsUrl}/themes/prose.html`)
  await expect(page.locator('html')).toHaveAttribute('data-ghost-mode', mode)
  const frame = page.locator(`[data-example-id="${id}"]`)
  await frame.scrollIntoViewIfNeeded()
  const article = frame.locator('article.ghost-prose')
  await expect(article).toBeVisible()
  return article
}

/** Computed value of `var(name)` read through `property` inside `scope`. */
async function token(
  scope: Locator,
  name: string,
  property: 'width' | 'color' | 'fontFamily' | 'fontSize' = 'width',
): Promise<string> {
  return scope.evaluate(
    (element, [tokenName, prop]) => {
      const probe = document.createElement('span')
      probe.style.position = 'absolute'
      probe.style.display = 'block'
      const cssName =
        prop === 'fontFamily'
          ? 'font-family'
          : prop === 'fontSize'
            ? 'font-size'
            : prop
      probe.style.setProperty(cssName, `var(${tokenName})`)
      element.append(probe)
      const value = getComputedStyle(probe)[prop]
      probe.remove()
      return value
    },
    [name, property] as const,
  )
}

test.describe('docs prose page', () => {
  for (const mode of modes) {
    test(`renders the sample article with prose styles (${mode}, every density)`, async ({
      page,
      docsUrl,
    }) => {
      const article = await openProsePage(page, docsUrl, mode)

      for (const density of densities) {
        await page.evaluate((value) => {
          document.documentElement.setAttribute('data-ghost-density', value)
        }, density)
        const stackSm = await token(article, '--ghost-space-stack-sm')
        const stackMd = await token(article, '--ghost-space-stack-md')
        expect(stackMd).toBe(
          { compact: '12px', comfortable: '16px', spacious: '20px' }[density],
        )

        await expect(article).toHaveCSS(
          'font-size',
          await token(article, '--ghost-type-size-lg', 'fontSize'),
        )
        await expect(article).toHaveCSS(
          'color',
          await token(article, '--ghost-text-default', 'color'),
        )

        const heading = article.locator('h3').first()
        await expect(heading).toHaveCSS(
          'font-size',
          await token(article, '--ghost-type-size-xl', 'fontSize'),
        )
        await expect(heading).toHaveCSS('font-weight', '600')
        await expect(heading).toHaveCSS('margin-bottom', stackSm)

        const list = article.locator('ul').first()
        await expect(list).toHaveCSS(
          'padding-left',
          await token(article, '--ghost-space-inset-lg'),
        )
        await expect(list.locator('> li').first()).toHaveCSS(
          'margin-top',
          stackSm,
        )

        const code = article.locator('p code, li code').first()
        await expect(code).toHaveCSS(
          'font-family',
          await token(article, '--ghost-type-family-mono', 'fontFamily'),
        )
        await expect(code).toHaveCSS(
          'background-color',
          await token(article, '--ghost-surface-muted-bg', 'color'),
        )

        const table = article.locator('table')
        await expect(table).toHaveCSS('display', 'table')
        await expect(table).toHaveCSS('margin-top', stackMd)
        const cell = table.locator('td').first()
        await expect(cell).toHaveCSS(
          'padding-top',
          await token(article, '--ghost-space-inset-sm'),
        )
        // Row hairlines only: the host's plain-table grid does not leak in.
        await expect(cell).toHaveCSS('border-left-width', '0px')
        await expect(table.locator('tbody tr').first()).toHaveCSS(
          'border-bottom-color',
          await token(article, '--ghost-border-default', 'color'),
        )
        expect((await table.boundingBox())?.width).toBeCloseTo(
          (await article.boundingBox())?.width ?? 0,
          0,
        )

        await expect(article.locator('pre')).toHaveCSS(
          'background-color',
          await token(article, '--ghost-surface-subtle-bg', 'color'),
        )
        await expect(article.locator('a').first()).toHaveCSS(
          'color',
          await token(article, '--ghost-text-primary', 'color'),
        )
      }

      const axe = await new AxeBuilder({ page })
        .include(`[data-example-id="${id}"]`)
        .analyze()
      expect(axe.violations).toEqual([])
    })
  }
})
