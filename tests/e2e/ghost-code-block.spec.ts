import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { expectNoAxeViolations } from '../support/axe'
import { exampleUrl, waitForExamplePreview } from '../support/examples'
import {
  expect,
  gotoPlaygroundSection,
  playgroundTest as test,
} from '../support/playground'

import { startStaticServer } from './static-server'

/*
 * GhostCodeBlock and clipboard browser evidence
 * (docs/components/code-block-spec.md, "Test plan"). Copy, scroll and fold
 * run on the registered examples; a link on a clipped line, a tall sample
 * and RTL run on the playground CodeBlockReference fixture. Tests that
 * replace the Clipboard API with a script are tagged @cross-browser, so
 * Firefox and WebKit check the same contract; real clipboard read-back is
 * Chromium-only.
 */

const HIGHLIGHTED = 'code-block/highlighted' satisfies GhostExampleId
const SHELL = 'code-block/shell' satisfies GhostExampleId
const LINE_NUMBERS = 'code-block/line-numbers' satisfies GhostExampleId
const FILES = 'code-block/files' satisfies GhostExampleId
const BUILD_LOG = 'code-block/build-log' satisfies GhostExampleId

const FAILED_TEXT =
  "Copy failed. The code is now selected; copy it with Ctrl+C, ⌘C, or your device's Copy menu."

interface ClipboardCall {
  text: string
  /** `window.event` at call time: `click` when called inside the handler. */
  event: string | null
}

interface ClipboardHooks {
  __clipboardCalls: ClipboardCall[]
  __realClipboard?: Clipboard
}

/**
 * Replaces `navigator.clipboard` with a recorder whose writes settle as
 * scripted, in call order; calls beyond the script succeed at once.
 */
async function scriptClipboard(
  page: Page,
  outcomes: readonly { delay: number; ok: boolean }[],
): Promise<void> {
  await page.addInitScript((script) => {
    const pending = [...script]
    const calls: { text: string; event: string | null }[] = []
    const hooks = window as unknown as { __clipboardCalls: typeof calls }
    hooks.__clipboardCalls = calls
    const clipboard = {
      writeText: (text: string) => {
        // eslint-disable-next-line @typescript-eslint/no-deprecated -- window.event is the portable way to see the handler the call runs in.
        const current = window.event
        calls.push({ text, event: current ? current.type : null })
        const next = pending.shift() ?? { delay: 0, ok: true }
        return new Promise<void>((resolve, reject) => {
          setTimeout(() => {
            if (next.ok) resolve()
            else reject(new DOMException('Denied', 'NotAllowedError'))
          }, next.delay)
        })
      },
    }
    Object.defineProperty(Navigator.prototype, 'clipboard', {
      configurable: true,
      get: () => clipboard,
    })
  }, outcomes)
}

/** Hides the Clipboard API, as on an insecure origin, keeping a handle for read-back. */
async function removeClipboard(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const hooks = window as unknown as { __realClipboard?: Clipboard }
    hooks.__realClipboard = navigator.clipboard
    Object.defineProperty(Navigator.prototype, 'clipboard', {
      configurable: true,
      get: () => undefined,
    })
  })
}

function parts(block: Locator) {
  return {
    copy: block.locator(':scope > [data-part="header"] > [data-part="copy"]'),
    status: block.locator(
      ':scope > [data-part="header"] > [data-part="status"]',
    ),
    viewport: block.locator(':scope > [data-part="viewport"]'),
    code: block.locator(':scope > [data-part="viewport"] > [data-part="code"]'),
    toggle: block.locator(':scope > [data-part="fold-toggle"]'),
  }
}

async function openExample(
  page: Page,
  playgroundUrl: string,
  id: GhostExampleId,
  mode?: 'light' | 'dark',
): Promise<Locator> {
  const preview = await waitForExamplePreview(page, playgroundUrl, id, mode)
  const block = preview.locator('.ghost-code-block').first()
  await expect(block).toBeVisible()
  return block
}

async function sourceOf(block: Locator): Promise<string> {
  return parts(block).code.evaluate((code) => code.textContent)
}

test.describe('GhostCodeBlock @component:GhostCodeBlock', () => {
  test('Chromium: Copy writes the code, announces, keeps its text and returns to idle', async ({
    page,
    context,
    playgroundUrl,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    const block = await openExample(page, playgroundUrl, HIGHLIGHTED)
    const { copy, status } = parts(block)

    await expect(copy).toHaveAccessibleName('Copy useCart.ts')
    await copy.click()
    await expect(status).toHaveText('Copied')
    await expect(copy).toHaveAttribute('data-state', 'copied')
    await expect(copy).toHaveText('Copy')
    await expect(copy).toHaveAccessibleName('Copy useCart.ts')

    const written = await page.evaluate(() => navigator.clipboard.readText())
    const expected = `${await sourceOf(block)}\n`
    expect(written).toBe(expected)

    await expect(copy).toHaveAttribute('data-state', 'idle', { timeout: 4000 })
    await expect(status).toHaveText('')
  })

  test('keyboard: Enter and Space on Copy write inside the key handler @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await scriptClipboard(page, [])
    const block = await openExample(page, playgroundUrl, SHELL)
    const { copy, status } = parts(block)

    await copy.focus()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Copied')
    await page.keyboard.press('Space')
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as ClipboardHooks).__clipboardCalls.length,
        ),
      )
      .toBe(2)
    await expect(copy).toBeFocused()

    const calls = await page.evaluate(
      () => (window as unknown as ClipboardHooks).__clipboardCalls,
    )
    // copyText leaves the $ prompts out.
    for (const call of calls) {
      expect(call.text).toBe(
        'pnpm add @ghostvue/vue @ghostvue/themes\npnpm dev',
      )
      // Keyboard activation of a native button fires click.
      expect(call.event).toBe('click')
    }
    await expect(copy).toHaveAttribute('data-state', 'copied')
  })

  test('a denied write announces and shows the failure and selects the code @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await scriptClipboard(page, [{ delay: 0, ok: false }])
    const block = await openExample(page, playgroundUrl, HIGHLIGHTED)
    const { copy, status } = parts(block)

    await copy.click()
    await expect(status).toHaveText(FAILED_TEXT)
    await expect(status).toBeVisible()
    await expect(status).toHaveAttribute('data-state', 'failed')
    await expect(copy).toHaveAttribute('data-state', 'failed')
    const calls = await page.evaluate(
      () => (window as unknown as ClipboardHooks).__clipboardCalls,
    )
    expect(calls.map((call) => call.event)).toEqual(['click'])
    const selected = await page.evaluate(() =>
      window.getSelection()?.toString(),
    )
    expect(selected).toBe(await sourceOf(block))
  })

  test('without the Clipboard API: failure, selection, focus stays, and Ctrl+C copies copyText', async ({
    page,
    context,
    playgroundUrl,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await removeClipboard(page)
    const block = await openExample(page, playgroundUrl, SHELL)
    const { copy, status } = parts(block)

    await copy.focus()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText(FAILED_TEXT)
    await expect(copy).toBeFocused()
    expect(
      await page.evaluate(() => window.getSelection()?.toString()),
    ).toContain('pnpm dev')

    await page.keyboard.press('ControlOrMeta+C')
    await expect
      .poll(() =>
        page.evaluate(() => {
          const hooks = window as unknown as ClipboardHooks
          return hooks.__realClipboard?.readText()
        }),
      )
      .toBe('pnpm add @ghostvue/vue @ghostvue/themes\npnpm dev')
  })

  test('a cross-origin frame without clipboard-write reaches the failure path', async ({
    page,
    playgroundUrl,
  }) => {
    // The host is a second static server on another port: a different
    // origin that, like the playground, is on the local network, so
    // Chromium's private network checks do not block the frame.
    const hostRoot = await mkdtemp(join(tmpdir(), 'ghost-code-block-frame-'))
    const frameUrl = exampleUrl(playgroundUrl, HIGHLIGHTED)
    await writeFile(
      join(hostRoot, 'index.html'),
      `<!doctype html><title>Host</title><iframe title="Sample" src="${frameUrl}" style="inline-size: 900px; block-size: 700px"></iframe>`,
    )
    const host = await startStaticServer(hostRoot)
    try {
      await page.goto(host.url)
      const frame = page.frameLocator('iframe')
      const block = frame.locator('.ghost-code-block').first()
      await expect(block).toBeVisible()
      const { copy, status } = parts(block)
      await copy.click()
      await expect(status).toHaveText(FAILED_TEXT)
    } finally {
      await host.close()
      await rm(hostRoot, { recursive: true, force: true })
    }
  })

  test('two rapid copies with a delayed first write end in the second result @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await scriptClipboard(page, [
      { delay: 400, ok: false },
      { delay: 0, ok: true },
    ])
    const block = await openExample(page, playgroundUrl, HIGHLIGHTED)
    const { copy, status } = parts(block)

    await copy.click()
    await copy.click()
    await expect(status).toHaveText('Copied')
    // Let the first, denied write settle late.
    await page.waitForTimeout(600)
    await expect(copy).toHaveAttribute('data-state', 'copied')
    await expect(status).toHaveText('Copied')
    expect(
      await page.evaluate(() => window.getSelection()?.toString() ?? ''),
    ).toBe('')
  })

  test('long line: the viewport is a named tab stop, arrows scroll it, and the page never scrolls sideways at 320px', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 })
    const block = await openExample(page, playgroundUrl, HIGHLIGHTED)
    const { copy, viewport, toggle } = parts(block)

    await expect(viewport).toHaveAttribute('data-overflow', 'horizontal')
    const region = block.getByRole('region', { name: 'useCart.ts' })
    await expect(region).toHaveAttribute('tabindex', '0')
    await expect(region).toHaveAttribute('dir', 'ltr')

    await copy.focus()
    await page.keyboard.press('Tab')
    await expect(region).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect
      .poll(() => viewport.evaluate((el) => el.scrollLeft))
      .toBeGreaterThan(0)
    await page.keyboard.press('End')
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('Home')
    await page.keyboard.press('Tab')
    await expect(toggle).toBeFocused()

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })

  /**
   * Sets the block's inline size so its widest line fits with `slack` px to
   * spare at the current density and font (negative overflows). The root's
   * own style is outside the viewport subtree the MutationObserver watches.
   */
  async function sizeBlockAroundCode(
    block: Locator,
    slack: number,
  ): Promise<void> {
    await block.evaluate((root, extra) => {
      const viewport = root.querySelector<HTMLElement>(
        ':scope > [data-part="viewport"]',
      )
      const code = viewport?.querySelector<HTMLElement>('[data-part="code"]')
      if (!viewport || !code) throw new Error('code block parts missing')
      const viewportStyle = getComputedStyle(viewport)
      const rootStyle = getComputedStyle(root)
      const chrome =
        Number.parseFloat(viewportStyle.paddingInlineStart) +
        Number.parseFloat(viewportStyle.paddingInlineEnd) +
        Number.parseFloat(rootStyle.borderInlineStartWidth) +
        Number.parseFloat(rootStyle.borderInlineEndWidth)
      root.style.inlineSize = `${String(
        code.getBoundingClientRect().width + chrome + extra,
      )}px`
    }, slack)
  }

  test('an ancestor density change that only narrows the padding box remeasures overflow', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, SHELL, {
      density: 'compact',
    })
    const block = preview.locator('.ghost-code-block').first()
    const { viewport } = parts(block)
    await sizeBlockAroundCode(block, 8)
    await expect(viewport).toHaveAttribute('data-overflow', 'none')
    await expect(viewport).not.toHaveAttribute('tabindex', /.*/)

    // Spacious insets are wider; the block keeps its size, so the viewport's
    // content box shrinks and the ResizeObserver sees it.
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-ghost-density', 'spacious')
    })
    await expect(viewport).toHaveAttribute('data-overflow', 'horizontal')
    await expect(
      block.getByRole('region', { name: 'Terminal' }),
    ).toHaveAttribute('tabindex', '0')
  })

  test('a web font that loads after mount remeasures overflow', async ({
    page,
    playgroundUrl,
  }) => {
    // Inter is narrower than the monospace fallback for the same text.
    const require = createRequire(import.meta.url)
    const font = await readFile(
      join(
        dirname(require.resolve('vitepress/package.json')),
        'dist/client/theme-default/fonts/inter-roman-latin.woff2',
      ),
    )
    const block = await openExample(page, playgroundUrl, SHELL)
    const { viewport } = parts(block)
    await sizeBlockAroundCode(block, -4)
    await expect(viewport).toHaveAttribute('data-overflow', 'horizontal')
    await expect(
      block.getByRole('region', { name: 'Terminal' }),
    ).toHaveAttribute('tabindex', '0')

    // The face is registered but not loaded, so the fallback renders until
    // the browser fetches it; nothing in the viewport subtree changes and
    // its box keeps its size when the font swaps in.
    await block.evaluate((root, base64) => {
      const face = new FontFace(
        'GhostE2EWebFont',
        `url(data:font/woff2;base64,${base64})`,
      )
      document.fonts.add(face)
      root.style.setProperty(
        '--ghost-type-family-mono',
        '"GhostE2EWebFont", ui-monospace, monospace',
      )
    }, font.toString('base64'))
    await expect
      .poll(() =>
        page.evaluate(() => document.fonts.check('16px "GhostE2EWebFont"')),
      )
      .toBe(true)
    await expect(viewport).toHaveAttribute('data-overflow', 'none')
    await expect(viewport).not.toHaveAttribute('tabindex', /.*/)
    await expect(viewport).not.toHaveAttribute('role', /.*/)
  })

  test('keyboard: Tab and Shift+Tab visit actions, Copy, the viewport and the fold toggle in order', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 640, height: 900 })
    const block = await openExample(page, playgroundUrl, HIGHLIGHTED)
    const { copy, viewport, toggle } = parts(block)
    await expect(viewport).toHaveAttribute('tabindex', '0')

    await copy.focus()
    await page.keyboard.press('Tab')
    await expect(viewport).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(toggle).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(viewport).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(copy).toBeFocused()

    const actions = await openExample(page, playgroundUrl, 'code-block/actions')
    const link = actions.getByRole('link', { name: /Open in playground/ })
    const customCopy = actions.getByRole('button', {
      name: 'Copy useCounter.ts',
    })
    await link.focus()
    await page.keyboard.press('Tab')
    await expect(customCopy).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(link).toBeFocused()
  })

  test('fold: collapsed height is foldLines lines; Enter and Space toggle; lines stay in the DOM', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 640, height: 900 })
    const block = await openExample(page, playgroundUrl, HIGHLIGHTED)
    const { code, toggle, viewport } = parts(block)

    await expect(block).toHaveAttribute('data-fold', 'collapsed')
    await expect(toggle).toHaveText('Show all 13 lines')
    await expect(toggle).not.toHaveAttribute('aria-expanded')
    const metrics = await code.evaluate((el) => ({
      height: el.getBoundingClientRect().height,
      lineHeight: Number.parseFloat(getComputedStyle(el).lineHeight),
    }))
    expect(metrics.height).toBeCloseTo(metrics.lineHeight * 8, 0)
    await expect(code).toContainText('return { items, subtotal, total }')

    // The fade is pinned while the code scrolls sideways.
    const fade = await viewport.evaluate((el) => {
      const style = getComputedStyle(el, '::after')
      return { content: style.content, position: style.position }
    })
    expect(fade).toEqual({ content: '""', position: 'sticky' })
    await viewport.evaluate((el) => {
      el.scrollLeft = 120
    })
    expect(await viewport.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)

    await toggle.focus()
    await page.keyboard.press('Enter')
    await expect(block).toHaveAttribute('data-fold', 'expanded')
    await expect(toggle).toHaveText('Show fewer lines')
    await expect(toggle).toBeFocused()
    const expanded = await code.evaluate(
      (el) => el.getBoundingClientRect().height,
    )
    expect(expanded).toBeGreaterThan(metrics.height)

    await page.keyboard.press('Space')
    await expect(block).toHaveAttribute('data-fold', 'collapsed')
    await expect(toggle).toBeFocused()
  })

  test('fold: after collapsing a tall sample the toggle is back in view', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 900, height: 600 })
    await gotoPlaygroundSection(page, playgroundUrl, 'CodeBlock')
    const block = page.getByTestId('code-block-tall')
    const { toggle } = parts(block)
    await toggle.scrollIntoViewIfNeeded()
    await toggle.click()
    await expect(block).toHaveAttribute('data-fold', 'expanded')
    await toggle.scrollIntoViewIfNeeded()
    await toggle.click()
    await expect(block).toHaveAttribute('data-fold', 'collapsed')
    await expect(toggle).toBeInViewport()
    await expect(toggle).toBeFocused()
  })

  test('a link on a clipped line: no viewport tab stop, and tabbing to it expands the fold', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPlaygroundSection(page, playgroundUrl, 'CodeBlock')
    const block = page.getByTestId('code-block-link')
    const { copy, viewport } = parts(block)
    await expect(block).toHaveAttribute('data-fold', 'collapsed')
    await expect(viewport).not.toHaveAttribute('tabindex')
    await expect(viewport).not.toHaveAttribute('role')

    const link = block.getByRole('link', { name: 'docs/releasing.md' })
    await copy.focus()
    await page.keyboard.press('Tab')
    await expect(link).toBeFocused()
    await expect(block).toHaveAttribute('data-fold', 'expanded')
    await expect(link).toBeInViewport()
  })

  test('RTL: the code reads left to right and the header follows the page', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPlaygroundSection(page, playgroundUrl, 'CodeBlock')
    const block = page.getByTestId('code-block-rtl')
    const { viewport, copy } = parts(block)
    const header = block.locator(':scope > [data-part="header"]')
    expect(
      await viewport.evaluate((el) => getComputedStyle(el).direction),
    ).toBe('ltr')
    expect(await header.evaluate((el) => getComputedStyle(el).direction)).toBe(
      'rtl',
    )
    // Copy sits at the inline end, which is the left on an RTL page.
    const headerBox = await header.boundingBox()
    const copyBox = await copy.boundingBox()
    expect(copyBox && headerBox && copyBox.x - headerBox.x).toBeLessThan(40)
  })

  test('forced colors: buttons keep a visible boundary and the fade is removed', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const block = await openExample(page, playgroundUrl, HIGHLIGHTED)
    const { copy, toggle, viewport } = parts(block)
    for (const button of [copy, toggle]) {
      const border = await button.evaluate((el) => {
        const style = getComputedStyle(el)
        return { width: style.borderTopWidth, style: style.borderTopStyle }
      })
      expect(border.style).toBe('solid')
      expect(Number.parseFloat(border.width)).toBeGreaterThan(0)
    }
    const fade = await viewport.evaluate(
      (el) => getComputedStyle(el, '::after').content,
    )
    expect(['none', 'normal']).toContain(fade)
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`line numbers: start line, highlighted lines, fold and sideways scroll at 390px in ${mode} mode`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await scriptClipboard(page, [])
      const block = await openExample(page, playgroundUrl, LINE_NUMBERS, mode)
      const { code, copy, status, toggle, viewport } = parts(block)
      const lines = code.locator('[data-part="line"]')
      const highlighted = code.locator('[data-highlighted]')

      await expect(viewport).toHaveAttribute('data-overflow', 'horizontal')
      await expect(block).toHaveAttribute('data-fold', 'collapsed')
      await expect(toggle).toHaveText('Show all 14 lines')
      await expect(lines).toHaveCount(14)
      await expect(highlighted).toHaveCount(3)

      // Numbering starts at the quoted file's line, not at 1.
      const numbers = await code
        .locator('[data-part="line-number"]')
        .evaluateAll((elements) => elements.map((el) => el.textContent.trim()))
      expect(numbers[0]).toBe('40')
      expect(numbers.at(-1)).toBe('53')

      // Collapsed, the block shows exactly eleven whole lines, and all three
      // highlighted lines sit inside the clip.
      const clip = await code.evaluate((el) => {
        const box = el.getBoundingClientRect()
        return {
          top: box.top,
          bottom: box.bottom,
          height: box.height,
          lineHeight: Number.parseFloat(getComputedStyle(el).lineHeight),
        }
      })
      expect(clip.height).toBeCloseTo(clip.lineHeight * 11, 0)
      for (const line of await highlighted.all()) {
        const box = await line.boundingBox()
        expect(box).not.toBeNull()
        if (!box) continue
        expect(box.height).toBeCloseTo(clip.lineHeight, 0)
        expect(box.y).toBeGreaterThanOrEqual(clip.top - 0.5)
        expect(box.y + box.height).toBeLessThanOrEqual(clip.bottom + 0.5)
      }

      // Not color alone: a bar at the line start and a bold number, and the
      // highlight runs the full scroll width, past the long comment line.
      const styles = await highlighted.first().evaluate((el) => {
        const style = getComputedStyle(el)
        const pre = el.closest('pre')
        const number = el.querySelector('[data-part="line-number"]')
        return {
          barWidth: Number.parseFloat(style.borderInlineStartWidth),
          barStyle: style.borderInlineStartStyle,
          background: style.backgroundColor,
          numberWeight: Number(
            number ? getComputedStyle(number).fontWeight : 0,
          ),
          width: el.getBoundingClientRect().width,
          scrollWidth: pre ? pre.scrollWidth : 0,
          clientWidth: pre ? pre.clientWidth : 0,
          paddingInline: pre
            ? Number.parseFloat(getComputedStyle(pre).paddingInlineStart) +
              Number.parseFloat(getComputedStyle(pre).paddingInlineEnd)
            : 0,
        }
      })
      expect(styles.barWidth).toBeGreaterThan(0)
      expect(styles.barStyle).toBe('solid')
      expect(styles.background).not.toBe('rgba(0, 0, 0, 0)')
      expect(styles.numberWeight).toBeGreaterThanOrEqual(700)
      expect(styles.scrollWidth).toBeGreaterThan(styles.clientWidth)
      expect(styles.width).toBeGreaterThanOrEqual(
        styles.scrollWidth - styles.paddingInline - 1,
      )

      await expect(highlighted.first()).toContainText('Highlighted 47')
      await expect(block.getByRole('region')).toHaveAccessibleName(
        'retry.ts, lines 40 to 53',
      )

      const pageOverflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      )
      expect(pageOverflow).toBeLessThanOrEqual(0)

      await expectNoAxeViolations(page, { exampleId: LINE_NUMBERS, mode })

      // Copy writes the source alone: no numbers, no screen reader marker.
      await copy.click()
      await expect(status).toHaveText('Copied')
      const calls = await page.evaluate(
        () =>
          (window as unknown as { __clipboardCalls: ClipboardCall[] })
            .__clipboardCalls,
      )
      expect(calls).toHaveLength(1)
      const written = calls[0]?.text ?? ''
      expect(written.split('\n')[0]).toBe(
        'export async function fetchWithRetry(',
      )
      expect(written).not.toContain('Highlighted')
      expect(written).not.toMatch(/^\s*\d/m)

      await toggle.click()
      await expect(block).toHaveAttribute('data-fold', 'expanded')
      await expect(lines.last()).toBeVisible()
      await expectNoAxeViolations(page, { exampleId: LINE_NUMBERS, mode })
    })
  }

  test('line numbers: highlighted lines keep their bar in forced colors', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const block = await openExample(page, playgroundUrl, LINE_NUMBERS)
    const highlighted = parts(block).code.locator('[data-highlighted]')
    await expect(highlighted).toHaveCount(3)
    for (const line of await highlighted.all()) {
      const bar = await line.evaluate((el) => {
        const style = getComputedStyle(el)
        return {
          width: Number.parseFloat(style.borderInlineStartWidth),
          style: style.borderInlineStartStyle,
          color: style.borderInlineStartColor,
        }
      })
      expect(bar.style).toBe('solid')
      expect(bar.width).toBeGreaterThan(0)
      expect(bar.color).not.toBe('rgba(0, 0, 0, 0)')
    }
  })

  test('line numbers: a selection and the failure fallback give the source alone @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await scriptClipboard(page, [
      { delay: 0, ok: true },
      { delay: 0, ok: false },
    ])
    const block = await openExample(page, playgroundUrl, LINE_NUMBERS)
    const { code, copy, status, toggle } = parts(block)
    await toggle.click()
    await copy.click()
    await expect(status).toHaveText('Copied')
    const source = await page.evaluate(
      () =>
        (window as unknown as ClipboardHooks).__clipboardCalls[0]?.text ?? '',
    )
    const sourceLines = source.trimEnd().split('\n')
    expect(sourceLines).toHaveLength(14)

    // From the middle of highlighted line 47 to the last line, past blank 52.
    const selected = await code.evaluate((el) => {
      const lines = [...el.querySelectorAll('[data-part="line"]')]
      const range = document.createRange()
      const first = document.createTreeWalker(
        lines[7]?.querySelector('[class*="comment"]') ?? el,
        NodeFilter.SHOW_TEXT,
      )
      const start = first.nextNode()
      const end = lines.at(-1)
      if (!start || !end) throw new Error('lines missing')
      range.setStart(start, 3)
      range.setEnd(end, end.childNodes.length)
      const selection = getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
      return selection?.toString()
    })
    expect(selected).toBe(
      [sourceLines[7]?.trimStart().slice(3), ...sourceLines.slice(8)].join(
        '\n',
      ),
    )

    await copy.click()
    await expect(status).toHaveText(FAILED_TEXT)
    // WebKit ends the selection of the last line with its line break.
    expect(
      await page.evaluate(() => getSelection()?.toString().trimEnd()),
    ).toBe(source.trimEnd())
  })

  test('line numbers: a screen reader gets the number and the word Highlighted', async ({
    page,
    playgroundUrl,
  }) => {
    const block = await openExample(page, playgroundUrl, LINE_NUMBERS)
    const tree = await parts(block).code.ariaSnapshot()
    expect(tree.match(/Highlighted/g)).toHaveLength(3)
    expect(tree).toMatch(/Highlighted 47 +\/\/ Double the wait/)
    expect(tree).toMatch(/53 export const DEFAULT_ENDPOINT/)
  })

  /** Two frames: the observers have run and Vue has rendered the result. */
  const settled = (page: Page) =>
    page.evaluate(
      () =>
        new Promise((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(resolve))
        }),
    )

  test('limited height: each direction of overflow makes a named tab stop, and End shows the last line @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 900, height: 800 })
    const block = await openExample(page, playgroundUrl, BUILD_LOG)
    const { viewport } = parts(block)
    const wrap = block.getByRole('button', { name: 'Wrap lines' })
    const region = block.getByRole('region', { name: 'Build log' })

    await expect(viewport).toHaveAttribute('data-overflow', 'both')
    await expect(region).toHaveAttribute('tabindex', '0')

    // Wrapped, the log only scrolls down.
    await wrap.focus()
    await page.keyboard.press('Space')
    await expect(viewport).toHaveAttribute('data-overflow', 'vertical')
    await expect(wrap).toBeFocused()
    await region.focus()
    await page.keyboard.press('End')
    await expect
      .poll(() =>
        viewport.evaluate((el) =>
          Math.round(el.scrollHeight - el.clientHeight - el.scrollTop),
        ),
      )
      .toBeLessThanOrEqual(1)

    // Without the limit nothing scrolls, so nothing is a tab stop.
    await viewport.evaluate((el) => {
      el.style.maxBlockSize = 'none'
    })
    await expect(viewport).toHaveAttribute('data-overflow', 'none')
    await expect(viewport).not.toHaveAttribute('tabindex')
    await expect(viewport).not.toHaveAttribute('role')

    await wrap.focus()
    await page.keyboard.press('Space')
    await expect(viewport).toHaveAttribute('data-overflow', 'horizontal')
    await expect(region).toHaveAttribute('tabindex', '0')
  })

  test('without a height limit, tight lines, tall glyphs and zoom add no tab stop @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 1200, height: 900 })
    const block = await openExample(page, playgroundUrl, SHELL)
    const { code, viewport } = parts(block)
    await expect(viewport).toHaveAttribute('data-overflow', 'none')
    for (const text of ['pnpm dev', '🚀 🧪 👩‍💻', 'مرحبا بالعالم']) {
      for (const lineHeight of ['1', '1.2', '']) {
        for (const zoom of ['0.9', '1', '1.1']) {
          await code.evaluate(
            (el, sample) => {
              const lines = document.createElement('span')
              lines.textContent = `${sample.text}\n${sample.text}`
              el.replaceChildren(lines)
              el.style.lineHeight = sample.lineHeight
              document.documentElement.style.zoom = sample.zoom
            },
            { text, lineHeight, zoom },
          )
          await settled(page)
          expect(
            await viewport.getAttribute('data-overflow'),
            `${text}, line height ${lineHeight || 'of the recipe'}, zoom ${zoom}`,
          ).toBe('none')
        }
      }
    }
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`wrap: a long line stays inside the block at 390px in ${mode} mode, and its button keeps focus`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      const block = await openExample(page, playgroundUrl, BUILD_LOG, mode)
      const { viewport } = parts(block)
      const wrap = block.getByRole('button', { name: 'Wrap lines' })
      const sideways = () =>
        viewport.evaluate((el) => el.scrollWidth - el.clientWidth)
      expect(await sideways()).toBeGreaterThan(0)
      await expect(viewport).toHaveAttribute('data-overflow', 'both')
      await expectNoAxeViolations(page, { exampleId: BUILD_LOG, mode })

      await wrap.focus()
      await page.keyboard.press('Enter')
      await expect(block).toHaveAttribute('data-wrap', '')
      await expect(wrap).toHaveAttribute('aria-pressed', 'true')
      await expect(wrap).toBeFocused()
      expect(await sideways()).toBeLessThanOrEqual(0)
      await expect(viewport).toHaveAttribute('data-overflow', 'vertical')
      await expectNoAxeViolations(page, { exampleId: BUILD_LOG, mode })

      await page.keyboard.press('Enter')
      await expect(block).not.toHaveAttribute('data-wrap')
      await expect(viewport).toHaveAttribute('data-overflow', 'both')
      await expect(wrap).toBeFocused()
    })
  }

  test('wrap: a wrapped line continues beside its number @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const block = await openExample(page, playgroundUrl, LINE_NUMBERS)
    const { viewport } = parts(block)
    // The declarations `wrap` puts on the viewport.
    await viewport.evaluate((el) => {
      el.style.whiteSpace = 'pre-wrap'
      el.style.overflowWrap = 'anywhere'
    })
    await expect(viewport).toHaveAttribute('data-overflow', 'none')
    const rows = await block
      .locator('[data-highlighted]')
      .first()
      .evaluate((line) => {
        const number = line.querySelector('[data-part="line-number"]')
        const text = line.querySelector('[class*="comment"]')
        if (!number || !text) throw new Error('line parts missing')
        return {
          numberEnd: number.getBoundingClientRect().right,
          starts: [...text.getClientRects()].map((rect) => rect.left),
        }
      })
    expect(rows.starts.length).toBeGreaterThan(1)
    for (const start of rows.starts) {
      expect(start).toBeGreaterThanOrEqual(rows.numberEnd - 0.5)
    }
  })

  test('file tabs: the tab keys switch the file, and Copy writes the open one @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await scriptClipboard(page, [])
    const preview = await waitForExamplePreview(page, playgroundUrl, FILES)
    const tab = (name: string) => preview.getByRole('tab', { name })
    const panel = preview.getByRole('tabpanel')

    await tab('menu.ts').focus()
    for (const [key, name] of [
      ['ArrowRight', 'format-price.ts'],
      ['End', 'menu.css'],
      ['ArrowRight', 'menu.ts'],
      ['ArrowLeft', 'menu.css'],
      ['Home', 'menu.ts'],
      ['ArrowRight', 'format-price.ts'],
    ] as const) {
      await page.keyboard.press(key)
      await expect(tab(name)).toBeFocused()
      await expect(preview.getByRole('tab', { selected: true })).toHaveText(
        name,
      )
      // Hidden panels are out of the tree, so one panel is the open file.
      await expect(panel).toHaveCount(1)
      await expect(panel).toHaveAccessibleName(name)
      await expect(panel.locator('[data-part="title"]')).toContainText(name)
    }

    await panel.getByRole('button', { name: /^Copy/ }).focus()
    await page.keyboard.press('Enter')
    await expect(panel.locator('[data-part="status"]')).toHaveText('Copied')
    const calls = await page.evaluate(
      () => (window as unknown as ClipboardHooks).__clipboardCalls,
    )
    expect(calls.map((call) => call.text)).toEqual([
      [
        '// 420 → €4.20',
        "const euros = new Intl.NumberFormat('en-IE', {",
        "  style: 'currency',",
        "  currency: 'EUR',",
        '})',
        '',
        'export function formatPrice(cents: number) {',
        '  return euros.format(cents / 100)',
        '}',
        '',
      ].join('\n'),
    ])
  })

  test('file tabs: sorting and closing by keyboard keep a file open and focus on its tab @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, FILES)
    const tab = (name: string) => preview.getByRole('tab', { name })
    const button = (name: string) => preview.getByRole('button', { name })
    const selected = preview.getByRole('tab', { selected: true })

    // The fold stays with its file.
    await button('Show all 14 lines').click()

    const sort = button('Sort by name')
    await sort.focus()
    await page.keyboard.press('Space')
    await expect(sort).toHaveAttribute('aria-pressed', 'true')
    await expect(sort).toBeFocused()
    await expect(preview.getByRole('tab')).toHaveText([
      'format-price.ts',
      'menu.css',
      'menu.ts',
    ])
    await expect(selected).toHaveText('menu.ts')
    await expect(
      preview.getByRole('tabpanel').locator('.ghost-code-block'),
    ).toHaveAttribute('data-fold', 'expanded')

    // The keys follow the new order.
    await tab('menu.ts').focus()
    await page.keyboard.press('ArrowRight')
    await expect(tab('format-price.ts')).toBeFocused()

    await button('Close file').focus()
    await page.keyboard.press('Enter')
    await expect(tab('menu.css')).toBeFocused()
    await expect(selected).toHaveText('menu.css')
    await expect(preview.getByRole('tabpanel')).toHaveAccessibleName('menu.css')

    await button('Close file').focus()
    await page.keyboard.press('Enter')
    await expect(tab('menu.ts')).toBeFocused()
    await expect(selected).toHaveText('menu.ts')
    await expect(button('Close file')).toBeDisabled()

    await button('Reopen files').focus()
    await page.keyboard.press('Enter')
    await expect(preview.getByRole('tab')).toHaveCount(3)
    await expect(tab('menu.ts')).toBeFocused()
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`file tabs: axe and no sideways page scroll at 320px in ${mode} mode`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 320, height: 800 })
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        FILES,
        mode,
      )
      await expectNoAxeViolations(page, { exampleId: FILES, mode })
      const pageOverflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      )
      expect(pageOverflow).toBeLessThanOrEqual(0)

      // A panel measured while hidden still finds its long line when it opens.
      await preview.getByRole('tab', { name: 'format-price.ts' }).click()
      await expect(
        preview.getByRole('tabpanel').locator('[data-part="viewport"]'),
      ).toHaveAttribute('data-overflow', 'horizontal')
      await expectNoAxeViolations(page, { exampleId: FILES, mode })

      await preview.getByRole('button', { name: 'Close file' }).click()
      await expect(preview.getByRole('tab', { selected: true })).toHaveText(
        'menu.css',
      )
      await expectNoAxeViolations(page, { exampleId: FILES, mode })
    })
  }

  for (const mode of ['light', 'dark'] as const) {
    test(`axe: collapsed, expanded, overflowing, copied and failed states in ${mode} mode`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.setViewportSize({ width: 640, height: 900 })
      await scriptClipboard(page, [
        { delay: 0, ok: true },
        { delay: 0, ok: false },
      ])
      const block = await openExample(page, playgroundUrl, HIGHLIGHTED, mode)
      const { copy, status, toggle, viewport } = parts(block)
      await expect(viewport).toHaveAttribute('data-overflow', 'horizontal')
      await expectNoAxeViolations(page, { exampleId: HIGHLIGHTED, mode })

      await copy.click()
      await expect(status).toHaveText('Copied')
      await expectNoAxeViolations(page, { exampleId: HIGHLIGHTED, mode })

      await copy.click()
      await expect(status).toHaveText(FAILED_TEXT)
      await expectNoAxeViolations(page, { exampleId: HIGHLIGHTED, mode })

      await toggle.click()
      await expect(block).toHaveAttribute('data-fold', 'expanded')
      await expectNoAxeViolations(page, { exampleId: HIGHLIGHTED, mode })
    })
  }

  test('density and color mode: the recipe follows the host tokens', async ({
    page,
    playgroundUrl,
  }) => {
    const paddings: number[] = []
    for (const density of ['compact', 'comfortable', 'spacious'] as const) {
      for (const mode of ['light', 'dark'] as const) {
        const preview = await waitForExamplePreview(
          page,
          playgroundUrl,
          HIGHLIGHTED,
          { density, mode },
        )
        const block = preview.locator('.ghost-code-block').first()
        const { viewport } = parts(block)
        const metrics = await viewport.evaluate((el) => {
          const style = getComputedStyle(el)
          const root = el.parentElement
          return {
            padding: Number.parseFloat(style.paddingInlineStart),
            background: root ? getComputedStyle(root).backgroundColor : '',
            color: style.color,
          }
        })
        expect(metrics.background).not.toBe('rgba(0, 0, 0, 0)')
        expect(metrics.color).not.toBe(metrics.background)
        if (mode === 'light') paddings.push(metrics.padding)
        await expectNoAxeViolations(page, { exampleId: HIGHLIGHTED, mode })
      }
    }
    // Inset tokens grow from compact to spacious.
    expect(paddings[0]).toBeLessThan(paddings[1] ?? 0)
    expect(paddings[1]).toBeLessThan(paddings[2] ?? 0)
  })
})
