import { describe, expect, expectTypeOf, it, vi } from 'vitest'

import {
  formatGhostCodeMessage,
  logGhostCode,
  retiredGhostCodes,
  warnGhostDeprecation,
  GHOST_CODE_DOCS_URL,
  ghostCodes,
  type GhostCode,
} from './dev-codes'

const CODE_PATTERN = /^GHOST\d{3}$/

describe('ghost diagnostic codes', () => {
  it('assigns unique GHOST0xx keys that are never listed as retired', () => {
    const active = Object.keys(ghostCodes)
    const retired = Object.keys(retiredGhostCodes)
    const assigned = [...active, ...retired]

    expect(active.length).toBeGreaterThan(0)
    expect(new Set(assigned).size).toBe(assigned.length)
    for (const code of assigned) {
      expect(code).toMatch(CODE_PATTERN)
    }
  })

  it('formats the catalog message with a code prefix and docs URL', () => {
    expect(
      formatGhostCodeMessage('GHOST001', {
        from: 'controlled',
        to: 'uncontrolled',
      }),
    ).toBe(
      `[ghostvue GHOST001] A component switched from controlled to uncontrolled. Pass the value prop for the lifetime of the instance, or omit it and use default*. See ${GHOST_CODE_DOCS_URL}#ghost001`,
    )
  })

  it('leaves unknown placeholders in the message', () => {
    expect(formatGhostCodeMessage('GHOST001')).toContain('from {from} to {to}')
  })

  it('logs warnings through console.warn', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    logGhostCode('GHOST001', { from: 'uncontrolled', to: 'controlled' })

    expect(warn).toHaveBeenCalledTimes(1)
    expect(warn).toHaveBeenCalledWith(
      formatGhostCodeMessage('GHOST001', {
        from: 'uncontrolled',
        to: 'controlled',
      }),
    )
    warn.mockRestore()
  })

  it('narrows GhostCode to assigned catalog keys', () => {
    expectTypeOf<GhostCode>().toEqualTypeOf<
      | 'GHOST001'
      | 'GHOST002'
      | 'GHOST003'
      | 'GHOST004'
      | 'GHOST005'
      | 'GHOST006'
      | 'GHOST007'
      | 'GHOST008'
      | 'GHOST009'
      | 'GHOST010'
      | 'GHOST011'
      | 'GHOST012'
      | 'GHOST013'
      | 'GHOST014'
      | 'GHOST015'
      | 'GHOST016'
      | 'GHOST017'
      | 'GHOST018'
      | 'GHOST019'
      | 'GHOST020'
      | 'GHOST021'
      | 'GHOST022'
      | 'GHOST023'
      | 'GHOST024'
      | 'GHOST025'
      | 'GHOST026'
      | 'GHOST027'
      | 'GHOST028'
      | 'GHOST029'
      | 'GHOST030'
      | 'GHOST031'
      | 'GHOST032'
      | 'GHOST033'
      | 'GHOST034'
      | 'GHOST035'
      | 'GHOST036'
      | 'GHOST037'
      | 'GHOST038'
      | 'GHOST039'
      | 'GHOST040'
      | 'GHOST041'
      | 'GHOST042'
      | 'GHOST043'
      | 'GHOST044'
      | 'GHOST045'
      | 'GHOST046'
      | 'GHOST047'
      | 'GHOST048'
      | 'GHOST049'
      | 'GHOST050'
      | 'GHOST051'
      | 'GHOST052'
      | 'GHOST053'
      | 'GHOST054'
      | 'GHOST055'
      | 'GHOST056'
    >()
  })

  it('reports deprecations with GHOST005 once per deprecated API', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const deprecation = {
      api: 'GhostFixture prop "size"',
      since: '0.4.0',
      removal: '0.5.0',
      migration: 'Use the themed wrapper size prop instead.',
    }

    warnGhostDeprecation(deprecation)
    warnGhostDeprecation(deprecation)
    warnGhostDeprecation({ ...deprecation, api: 'GhostFixture' })

    expect(warn).toHaveBeenCalledTimes(2)
    expect(warn).toHaveBeenNthCalledWith(
      1,
      `[ghostvue GHOST005] GhostFixture prop "size" is deprecated since 0.4.0 and will be removed in 0.5.0. Use the themed wrapper size prop instead. See ${GHOST_CODE_DOCS_URL}#ghost005`,
    )
    expect(warn.mock.calls[1]?.[0]).toContain(
      '[ghostvue GHOST005] GhostFixture is deprecated',
    )
    warn.mockRestore()
  })
})
