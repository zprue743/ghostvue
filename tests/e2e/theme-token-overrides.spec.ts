import { expect, test, type Page } from '@playwright/test'

import { builtInPaletteSheets } from '../../packages/themes/scripts/lib/define-theme.js'

/*
 * Radius and duration tokens are declared on every element so a nested knob
 * rescales them. These tests check that a value an app sets on a wrapper
 * still reaches the elements inside it, and where it stops
 * (renderInheritedOverrides in compile-tokens.js). The recipes are left out:
 * plain elements read the tokens the way a recipe does.
 */

const sheets = builtInPaletteSheets()
const split = [sheets.shared, ...Object.values(sheets.differences)]

/** The rules an app writes. Unlayered, like most app styles. */
const APP_CSS = `
  [data-probe] {
    border-radius: var(--ghost-radius-md);
    border-end-start-radius: var(--ghost-action-radius);
    transition: none var(--ghost-motion-enter-duration);
  }
  .panel {
    --ghost-radius-md: 12px;
    --ghost-motion-enter-duration: 900ms;
  }
  .inner { --ghost-radius-md: 3px; }
  .sharp { --ghost-roundness: 0; }
  .calm { --ghost-motion-intensity: 0.5; }
`

function fixture(mode: 'light' | 'dark') {
  return `<!doctype html><html><body>
    <div data-ghost-theme="default" data-ghost-mode="${mode}">
      <div data-probe="sibling"></div>
      <div class="panel" id="panel">
        <section><p><button data-probe="nested"></button></p></section>
        <section class="inner"><button data-probe="nearer"></button></section>
        <section class="sharp"><button data-probe="sharp"></button></section>
        <section class="calm"><button data-probe="calm"></button></section>
        <section data-ghost-mode="${mode === 'light' ? 'dark' : 'light'}">
          <button data-probe="other-mode"></button>
        </section>
        <section data-ghost-density="compact" data-probe="density">
          <button data-probe="in-density"></button>
        </section>
        <section data-ghost-theme="mono">
          <button data-probe="palette"></button>
        </section>
        <div id="local-portal"></div>
      </div>
      <div data-ghost-density="spacious">
        <div class="panel"><button data-probe="panel-in-density"></button></div>
      </div>
      <div id="outer-portal"></div>
    </div>
    <div data-ghost-theme="mono"><i data-probe="reference"></i></div>
  </body></html>`
}

async function open(page: Page, mode: 'light' | 'dark') {
  await page.setContent(fixture(mode))
  for (const content of [...split, APP_CSS]) {
    await page.addStyleTag({ content })
  }
}

/** `[radius.md, action.radius, motion.enter.duration]` per probe. */
function readProbes(page: Page) {
  return page.evaluate(() =>
    Object.fromEntries(
      [...document.querySelectorAll<HTMLElement>('[data-probe]')].map(
        (element) => {
          const style = getComputedStyle(element)
          return [
            element.dataset['probe'] ?? '',
            [
              style.borderStartStartRadius,
              style.borderEndStartRadius,
              style.transitionDuration,
            ],
          ]
        },
      ),
    ),
  )
}

test.describe('radius and duration overrides on a wrapper', () => {
  for (const mode of ['light', 'dark'] as const) {
    test(`reach nested elements until something nearer sets a value (${mode})`, async ({
      page,
    }) => {
      await open(page, mode)

      const { reference, ...probes } = await readProbes(page)
      expect(probes).toEqual({
        sibling: ['6px', '6px', '0.25s'],
        nested: ['12px', '6px', '0.9s'],
        nearer: ['3px', '6px', '0.9s'],
        // A nested knob rescales its own group from the theme's values again.
        sharp: ['0px', '0px', '0.9s'],
        calm: ['12px', '6px', '0.125s'],
        'other-mode': ['12px', '6px', '0.9s'],
        // Density sets radii, not durations.
        density: ['4px', '4px', '0.9s'],
        'in-density': ['4px', '4px', '0.9s'],
        // A nested theme host starts from its own palette.
        palette: reference,
        'panel-in-density': ['12px', '8px', '0.9s'],
      })
    })
  }

  test('follow a palette and density switch, and stay with a local portal', async ({
    page,
  }) => {
    await open(page, 'light')
    await page.evaluate(() => {
      for (const id of ['local', 'outer']) {
        const layer = document.createElement('div')
        layer.innerHTML = `<button data-probe="${id}"></button>`
        document.getElementById(`${id}-portal`)?.append(layer)
      }
    })
    const before = await readProbes(page)
    expect(before['local']).toEqual(['12px', '6px', '0.9s'])
    expect(before['outer']).toEqual(before['sibling'])

    await page.evaluate(() => {
      const host = document.querySelector<HTMLElement>(
        '[data-ghost-theme="default"]',
      )
      if (!host) throw new Error('missing theme host')
      host.dataset['ghostTheme'] = 'vibrant'
      host.dataset['ghostDensity'] = 'spacious'
    })
    const after = await readProbes(page)
    expect(after['outer']).toEqual(after['sibling'])
    expect(after['sibling']?.[0]).not.toBe(before['sibling']?.[0])
    for (const probe of ['nested', 'local']) {
      expect(after[probe]?.[0]).toBe('12px')
      expect(after[probe]?.[1]).toBe(after['sibling']?.[1])
      expect(after[probe]?.[2]).toBe('0.9s')
    }

    // Removing the override gives every element its theme value back.
    await page.evaluate(() =>
      document.getElementById('panel')?.classList.remove('panel'),
    )
    const restored = await readProbes(page)
    expect(restored['nested']).toEqual(restored['sibling'])
    expect(restored['local']).toEqual(restored['sibling'])
  })

  test('do not lengthen durations inside under reduced motion', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open(page, 'light')

    const probes = await readProbes(page)
    expect(probes['nested']).toEqual(['12px', '6px', '0.08s'])
    expect(probes['sibling']).toEqual(['6px', '6px', '0.08s'])
  })
})
