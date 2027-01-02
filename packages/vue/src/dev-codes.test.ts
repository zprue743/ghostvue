import { describe, expect, expectTypeOf, it, vi } from 'vitest'

import {
  formatGhostCodeMessage,
  logGhostCode,
  LAST_UNRESERVED_GHOST_CODE,
  reservedGhostCodeRanges,
  retiredGhostCodes,
  warnGhostDeprecation,
  GHOST_CODE_DOCS_URL,
  ghostCodes,
  type GhostCode,
} from './dev-codes'

const CODE_PATTERN = /^GHOST\d{3}$/

function codeNumber(code: string): number {
  return Number(code.slice('GHOST'.length))
}

describe('ghost diagnostic codes', () => {
  it('assigns unique GHOSTnnn keys that are never listed as retired', () => {
    const active = Object.keys(ghostCodes)
    const retired = Object.keys(retiredGhostCodes)
    const assigned = [...active, ...retired]

    expect(active.length).toBeGreaterThan(0)
    expect(new Set(assigned).size).toBe(assigned.length)
    for (const code of assigned) {
      expect(code).toMatch(CODE_PATTERN)
    }
  })

  describe('reserved code ranges', () => {
    const lastUnreserved = codeNumber(LAST_UNRESERVED_GHOST_CODE)

    it('declares well-formed ranges above the unreserved block', () => {
      expect(reservedGhostCodeRanges.length).toBeGreaterThan(0)
      for (const range of reservedGhostCodeRanges) {
        expect(range.component).not.toBe('')
        expect(range.first).toMatch(CODE_PATTERN)
        expect(range.last).toMatch(CODE_PATTERN)
        expect(codeNumber(range.first)).toBeGreaterThan(lastUnreserved)
        expect(codeNumber(range.last)).toBeGreaterThanOrEqual(
          codeNumber(range.first),
        )
      }
    })

    it('keeps ranges from overlapping', () => {
      const sorted = [...reservedGhostCodeRanges].sort(
        (a, b) => codeNumber(a.first) - codeNumber(b.first),
      )
      for (const [index, current] of sorted.entries()) {
        const previous = sorted[index - 1]
        if (!previous) continue
        expect(
          codeNumber(current.first),
          `${current.component} ${current.first}–${current.last} overlaps ${previous.component} ${previous.first}–${previous.last}`,
        ).toBeGreaterThan(codeNumber(previous.last))
      }
    })

    it('places every code above the unreserved block in exactly one range', () => {
      const assigned = [
        ...Object.keys(ghostCodes),
        ...Object.keys(retiredGhostCodes),
      ]
      for (const code of assigned) {
        const value = codeNumber(code)
        if (value <= lastUnreserved) continue
        const owners = reservedGhostCodeRanges.filter(
          (range) =>
            value >= codeNumber(range.first) && value <= codeNumber(range.last),
        )
        expect(
          owners.map((range) => range.component),
          `${code} must sit in one reserved range; reserve one on master first`,
        ).toHaveLength(1)
      }
    })

    it('accepts the codes assigned before ranges were reserved', () => {
      expect(LAST_UNRESERVED_GHOST_CODE).toMatch(CODE_PATTERN)
      expect(Object.keys(ghostCodes)).toContain(LAST_UNRESERVED_GHOST_CODE)
      for (let value = 1; value <= lastUnreserved; value += 1) {
        const code = `GHOST${String(value).padStart(3, '0')}`
        expect(code in ghostCodes || code in retiredGhostCodes, code).toBe(true)
      }
    })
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

  // One block per reserved range, opened by the same marker line as in
  // `ghostCodes`. Reserving a range adds its marker here; a branch then adds
  // its codes inside its own block.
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
      // Reserved range GHOST057–GHOST076: GhostDataTable
      | 'GHOST057'
      | 'GHOST058'
      | 'GHOST059'
      | 'GHOST060'
      | 'GHOST061'
      | 'GHOST062'
      | 'GHOST063'
      | 'GHOST064'
      | 'GHOST065'
      | 'GHOST066'
      | 'GHOST067'
      | 'GHOST068'
      | 'GHOST069'
      | 'GHOST070'
      | 'GHOST071'
      | 'GHOST072'
      | 'GHOST073'
      // Reserved range GHOST077–GHOST086: GhostGantt
      | 'GHOST077'
      | 'GHOST078'
      | 'GHOST079'
      | 'GHOST080'
      | 'GHOST081'
      | 'GHOST082'
      | 'GHOST083'
      | 'GHOST084'
      | 'GHOST085'
      | 'GHOST086'
      // Reserved range GHOST087–GHOST096: GhostBoard
      | 'GHOST087'
      | 'GHOST088'
      // Reserved range GHOST097–GHOST111: GhostScheduler
      | 'GHOST097'
      | 'GHOST098'
      | 'GHOST099'
      | 'GHOST100'
      | 'GHOST101'
      | 'GHOST102'
      | 'GHOST103'
      | 'GHOST104'
      | 'GHOST105'
      | 'GHOST106'
      | 'GHOST107'
      | 'GHOST108'
      | 'GHOST109'
      | 'GHOST110'
      | 'GHOST111'
      // Reserved range GHOST112–GHOST121: GhostLineChart
      | 'GHOST112'
      | 'GHOST113'
      | 'GHOST114'
      | 'GHOST115'
      | 'GHOST116'
      | 'GHOST117'
      | 'GHOST118'
      | 'GHOST119'
      | 'GHOST120'
      | 'GHOST121'
      // Reserved range GHOST122–GHOST122: GhostTabs
      | 'GHOST122'
      // Reserved range GHOST123–GHOST123: GhostPortal
      | 'GHOST123'
      // Reserved range GHOST124–GHOST124: Renderless compound roots
      | 'GHOST124'
      // Reserved range GHOST125–GHOST127: GhostField
      | 'GHOST126'
      | 'GHOST127'
      // Reserved range GHOST136–GHOST137: GhostDiff
      | 'GHOST136'
      | 'GHOST137'
      // Reserved range GHOST140–GHOST140: GhostNavigationShell
      | 'GHOST140'
      // Reserved range GHOST150–GHOST159: GhostBarChart
      | 'GHOST150'
      | 'GHOST151'
      | 'GHOST152'
      | 'GHOST153'
      | 'GHOST154'
      | 'GHOST155'
      | 'GHOST156'
      | 'GHOST157'
      | 'GHOST158'
      | 'GHOST159'
      // Reserved range GHOST160–GHOST160: Shared hover triggers
      | 'GHOST160'
      // Reserved range GHOST161–GHOST161: GhostButton
      | 'GHOST161'
      // Reserved range GHOST162–GHOST166: GhostDataGrid
      | 'GHOST162'
      | 'GHOST163'
      | 'GHOST164'
      | 'GHOST165'
      | 'GHOST166'
      // Reserved range GHOST170–GHOST179: Form and date components
      | 'GHOST170'
      | 'GHOST171'
      | 'GHOST172'
      | 'GHOST173'
      | 'GHOST174'
      | 'GHOST175'
      | 'GHOST176'
      | 'GHOST177'
      // Reserved range GHOST180–GHOST189: AI chat components
      | 'GHOST180'
      | 'GHOST181'
      | 'GHOST182'
      // Reserved range GHOST190–GHOST209: Choice and editing components
      | 'GHOST190'
      | 'GHOST191'
      | 'GHOST192'
      | 'GHOST193'
      | 'GHOST194'
      | 'GHOST195'
      | 'GHOST196'
      | 'GHOST197'
      | 'GHOST198'
      // Reserved range GHOST210–GHOST229: Layout and feedback components
      | 'GHOST210'
      | 'GHOST211'
      | 'GHOST212'
      | 'GHOST213'
      | 'GHOST214'
      | 'GHOST215'
      | 'GHOST216'
      | 'GHOST217'
      | 'GHOST218'
      | 'GHOST219'
      | 'GHOST220'
      | 'GHOST221'
      | 'GHOST222'
      | 'GHOST223'
      | 'GHOST224'
      | 'GHOST225'
      | 'GHOST226'
      | 'GHOST227'
      // Reserved range GHOST230–GHOST231: useGhostHotkeys
      | 'GHOST230'
      | 'GHOST231'
      // Reserved range GHOST232–GHOST259: Small and single-purpose charts
      | 'GHOST232'
      | 'GHOST233'
      | 'GHOST234'
      | 'GHOST235'
      | 'GHOST236'
      | 'GHOST237'
      | 'GHOST238'
      | 'GHOST239'
      | 'GHOST240'
      | 'GHOST241'
      | 'GHOST242'
      | 'GHOST243'
      | 'GHOST244'
      | 'GHOST245'
      | 'GHOST246'
      | 'GHOST247'
      | 'GHOST248'
      | 'GHOST249'
      | 'GHOST250'
      | 'GHOST251'
      | 'GHOST252'
      | 'GHOST253'
      | 'GHOST254'
      | 'GHOST255'
      | 'GHOST256'
      | 'GHOST257'
      | 'GHOST258'
      // Reserved range GHOST260–GHOST260: GhostTree
      | 'GHOST260'
      // Reserved range GHOST265–GHOST269: GhostCodeBlock parts and GhostDiff
      | 'GHOST265'
      | 'GHOST266'
      | 'GHOST267'
      | 'GHOST268'
      | 'GHOST269'
      // Reserved range GHOST270–GHOST270: GhostInteractiveSurface
      | 'GHOST270'
      // Reserved range GHOST275–GHOST279: GhostCombobox long lists
      | 'GHOST275'
      | 'GHOST276'
      // Reserved range GHOST280–GHOST284: GhostTree long lists
      | 'GHOST280'
      | 'GHOST281'
      | 'GHOST282'
      // Reserved range GHOST285–GHOST289: GhostScheduler additions
      | 'GHOST285'
      | 'GHOST286'
      | 'GHOST287'
      // Reserved range GHOST290–GHOST294: GhostInlineAlert
      | 'GHOST290'
      | 'GHOST291'
      // Reserved range GHOST295–GHOST299: GhostButton as a link
      | 'GHOST295'
      // Reserved range GHOST300–GHOST304: GhostSelect
      | 'GHOST300'
      // Reserved range GHOST305–GHOST309: Features of GhostGantt and GhostScheduler
      | 'GHOST305'
      | 'GHOST306'
      // Reserved range GHOST310–GHOST319: GhostGantt
      | 'GHOST310'
      | 'GHOST311'
      | 'GHOST312'
      | 'GHOST313'
      | 'GHOST314'
      | 'GHOST315'
      // Reserved range GHOST320–GHOST329: Parts of GhostScheduler
      | 'GHOST320'
      | 'GHOST321'
      | 'GHOST322'
      | 'GHOST323'
      | 'GHOST324'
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
