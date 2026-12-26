import {
  LAST_UNRESERVED_GHOST_CODE,
  reservedGhostCodeRanges,
  retiredGhostCodes,
  ghostCodes,
  type GhostCode,
  type GhostCodeEntry,
  type ReservedGhostCodeRange,
} from './dev-codes'

export function renderGhostCodeDocs(): string {
  const lines = [
    '<!-- Generated from packages/vue/src/dev-codes.ts. Do not edit by hand. -->',
    '',
    '# Development diagnostic codes',
    '',
    'GhostVue reports API misuse in development with stable `GHOSTnnn` codes.',
    'Each code is assigned once and is never reused, including after a warning',
    'is removed. Production builds should not contain these strings: the library',
    "ships `process.env.NODE_ENV !== 'production'` so the consumer bundler can",
    'dead-code-eliminate the diagnostic.',
    '',
    'Console format:',
    '',
    '```text',
    '[ghostvue GHOST001] <message> See <docs url>',
    '```',
    '',
    'To fail a test on a warning, or to show warnings in a tool of your own, see',
    '[Act on development warnings](./tooling/diagnostics.md).',
    '',
    'This page is generated from `packages/vue/src/dev-codes.ts`.',
    'Update the catalog, then rewrite this file from `renderGhostCodeDocs()`.',
    '',
  ]

  const entries = catalogEntries()
  const pushEntry = ([code, entry]: readonly [GhostCode, GhostCodeEntry]) => {
    const levelLabel = entry.level === 'error' ? 'Error' : 'Warning'
    lines.push(`## ${code}`, '')
    lines.push(`**${levelLabel}:** ${entry.title}`, '')
    lines.push(entry.message, '')
    lines.push(`Related: [${entry.relatedDocs}](${entry.relatedDocs})`, '')
  }

  const lastUnreserved = codeNumber(LAST_UNRESERVED_GHOST_CODE)
  entries
    .filter(([code]) => codeNumber(code) <= lastUnreserved)
    .forEach(pushEntry)
  // One block per reserved range, opened by a marker that renders as nothing.
  // The marker exists from the moment the range is reserved, so a branch that
  // adds a code regenerates this file with lines inside its own block only, and
  // two branches with different ranges merge without touching the same lines.
  const ranges = [...reservedGhostCodeRanges].sort(
    (a, b) => codeNumber(a.first) - codeNumber(b.first),
  )
  for (const range of ranges) {
    lines.push(
      `<!-- Reserved range ${range.first}–${range.last}: ${range.component} -->`,
      '',
    )
    entries.filter(([code]) => inRange(code, range)).forEach(pushEntry)
  }
  // dev-codes.test.ts rejects codes outside every range; render them anyway so
  // a failing catalog never silently drops a code from the page.
  entries
    .filter(
      ([code]) =>
        codeNumber(code) > lastUnreserved &&
        !ranges.some((range) => inRange(code, range)),
    )
    .forEach(pushEntry)

  const retired = Object.entries(retiredGhostCodes)
  if (retired.length > 0) {
    lines.push('## Retired codes', '')
    lines.push('These numbers remain reserved and must not be reassigned.', '')
    for (const [code, entry] of retired) {
      // A heading, because older versions still link to it from the console.
      lines.push(`### ${code}`, '', entry.reason, '')
    }
  }

  return `${lines.join('\n')}\n`
}

function catalogEntries(): readonly (readonly [GhostCode, GhostCodeEntry])[] {
  return Object.entries(ghostCodes) as readonly (readonly [
    GhostCode,
    GhostCodeEntry,
  ])[]
}

function codeNumber(code: string): number {
  return Number(code.slice('GHOST'.length))
}

function inRange(code: string, range: ReservedGhostCodeRange): boolean {
  const value = codeNumber(code)
  return value >= codeNumber(range.first) && value <= codeNumber(range.last)
}
