/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  loadBehaviorSources,
  validateBehaviorRecords,
  type BehaviorSources,
} from '../../scripts/lib/component-manifest-behavior.js'

const sources: BehaviorSources = {
  codes: new Set(['GHOST001', 'GHOST002', 'GHOST003']),
  exported: new Set(['GhostPanel', 'GhostPlain', 'GhostPanelRoot']),
  modules: new Map([
    [
      'GhostPanel.vue',
      {
        codes: new Set(['GHOST002']),
        imports: ['panel-state.ts', 'GhostPortal.vue'],
      },
    ],
    ['panel-state.ts', { codes: new Set(['GHOST001']), imports: [] }],
    ['GhostPortal.vue', { codes: new Set(), imports: [] }],
    ['GhostPlain.vue', { codes: new Set(), imports: [] }],
  ]),
}

const panel = {
  name: 'GhostPanel',
  package: '@ghostvue/vue',
  host: { kind: 'native', element: 'div' },
  form: { control: 'none' },
  setup: {
    providers: [
      { names: ['GhostPanelRoot'], required: true, description: 'State.' },
    ],
    portal: 'default',
  },
  warnings: ['GHOST001', 'GHOST002'],
}

const wrapped = { name: 'GhostPanel', package: '@ghostvue/vue' }

const check = (manifest: Record<string, unknown>) =>
  validateBehaviorRecords([{ file: 'panel.json', manifest }], sources)

describe('behavior records', () => {
  it('accepts a complete record', () => {
    expect(check(panel)).toEqual([])
  })

  it.each(['host', 'form', 'setup', 'warnings'])(
    'requires %s on a headless component',
    (field) => {
      const { [field]: removed, ...rest } = panel as Record<string, unknown>
      expect(removed).toBeDefined()
      expect(check(rest)).toEqual([
        expect.stringContaining(`panel.json: GhostPanel records no "${field}"`),
      ])
    },
  )

  it('lets a themed wrapper inherit what it does not record', () => {
    expect(
      check({
        name: 'GhostPanel',
        package: '@ghostvue/themes',
        relations: { wraps: wrapped },
      }),
    ).toEqual([])
  })

  it('checks what a themed manifest records against the wrapped component', () => {
    const themed = {
      ...panel,
      package: '@ghostvue/themes',
      relations: { wraps: wrapped },
    }

    expect(check(themed)).toEqual([])
    expect(check({ ...themed, warnings: [] })).toEqual(
      check({ ...panel, warnings: [] }),
    )
  })

  it('rejects a code that is not in the public list', () => {
    expect(
      check({ ...panel, warnings: [...panel.warnings, 'GHOST999'] }),
    ).toEqual([expect.stringMatching(/GHOST999.*not an active code/)])
  })

  it('rejects a code that no imported module uses', () => {
    expect(
      check({ ...panel, warnings: [...panel.warnings, 'GHOST003'] }),
    ).toEqual([expect.stringMatching(/GHOST003.*no module it imports/)])
  })

  it('requires the codes the component file uses itself', () => {
    expect(check({ ...panel, warnings: ['GHOST001'] })).toEqual([
      expect.stringMatching(/GhostPanel\.vue uses GHOST002/),
    ])
  })

  it('rejects a provider that is not a public component', () => {
    expect(
      check({
        ...panel,
        setup: {
          ...panel.setup,
          providers: [
            { names: ['GhostGone'], required: true, description: 'State.' },
          ],
        },
      }),
    ).toEqual([expect.stringMatching(/provider GhostGone is not exported/)])
  })

  it('compares the portal record with the imports', () => {
    expect(
      check({ ...panel, setup: { ...panel.setup, portal: 'never' } }),
    ).toEqual([expect.stringMatching(/portal "never".*GhostPortal/)])
    expect(
      check({
        ...panel,
        name: 'GhostPlain',
        warnings: [],
      }),
    ).toEqual([expect.stringMatching(/portal "default".*GhostPortal/)])
  })
})

describe('behavior sources', () => {
  it('read codes and imports of the headless package', async () => {
    const { codes, modules } = await loadBehaviorSources(process.cwd())
    expect(codes).toContain('GHOST001')
    expect(codes).not.toContain('GHOST999')

    expect([...(modules.get('GhostTabs.vue')?.codes ?? [])]).toEqual([
      'GHOST122',
    ])
    expect(modules.get('GhostSelectContent.vue')?.imports).toContain(
      'GhostPortal.vue',
    )
    // A type import brings no code, and prose is not a use.
    expect(modules.get('GhostPopoverContent.vue')?.imports).not.toContain(
      'ghost-portal.ts',
    )
  })
})
