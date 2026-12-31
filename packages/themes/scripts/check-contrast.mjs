import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { compileThemeTokens } from './lib/token-files.js'
import {
  chartScaleOrderFailures,
  evaluateButtonTextContrast,
  evaluateContrast,
  evaluateMenuDangerContrast,
  evaluatePlainContrast,
  evaluateRaisedPlainContrast,
  evaluateSoftContrast,
  evaluateSolidContrast,
  formatContrastReport,
  WCAG_AA_GRAPHICS,
  uploadTonePairs,
} from './lib/contrast.js'
import { defineTheme, FLAGSHIP_THEME_INPUTS } from './lib/define-theme.js'

const tokensDir = resolve(dirname(fileURLToPath(import.meta.url)), '../tokens')
// Brand colors at the light end of what passes the token pairs. Soft, outline
// and ghost text has the least room there, because state layers tint its fill.
const brandSeeds = ['#0f766e', '#767676', '#e11d48']
const catalogs = [
  { name: 'default', tokens: (await compileThemeTokens(tokensDir)).tokens },
  ...FLAGSHIP_THEME_INPUTS.map((input) => ({
    name: input.name,
    tokens: defineTheme(input).tokens,
  })),
  ...brandSeeds.map((primary) => ({
    name: `brand ${primary}`,
    tokens: defineTheme({ name: 'brand', primary }).tokens,
    // A solid button in these colors can fall below 4.5:1 on press. That is the
    // choice of the brand, and Theme Studio reports it.
    solid: false,
  })),
]

/**
 * The fill of the current page in a pagination. The other pages have no fill, so
 * its neighbor is the surface that the pagination is on.
 */
function evaluateCurrentPage(tokens) {
  return evaluateButtonTextContrast(tokens)
    .filter(({ fg }) => fg === 'action.primary.bg')
    .map((row) => ({
      ...row,
      reason: 'current page of a pagination',
      minimum: WCAG_AA_GRAPHICS,
      passesWcagAa: row.wcag >= WCAG_AA_GRAPHICS,
    }))
}

/*
 * The filled circle of a finished GhostStepper step, on the page and in cards.
 * Its check is `status.success.bg` on `status.success.fg`, a text pair already.
 */
const finishedStepPairs = [
  'surface.bg',
  'surface.muted.bg',
  'elevation.1.bg',
  'elevation.2.bg',
  'elevation.3.bg',
].map((bg) => ({
  fg: 'status.success.fg',
  bg,
  reason: 'finished step',
  minimum: WCAG_AA_GRAPHICS,
}))

let failed = false
for (const catalog of catalogs) {
  const results = [
    ...evaluateContrast(catalog.tokens),
    ...evaluateContrast(catalog.tokens, finishedStepPairs),
    ...evaluateContrast(catalog.tokens, uploadTonePairs()),
    ...evaluateSoftContrast(catalog.tokens),
    ...evaluatePlainContrast(catalog.tokens),
    ...evaluateRaisedPlainContrast(catalog.tokens),
    ...evaluateMenuDangerContrast(catalog.tokens),
    ...evaluateCurrentPage(catalog.tokens),
    ...(catalog.solid === false ? [] : evaluateSolidContrast(catalog.tokens)),
  ]
  const failures = results.filter((result) => !result.passesWcagAa)
  console.log(`\n# ${catalog.name}`)
  console.log(formatContrastReport(results))
  if (failures.length > 0) {
    failed = true
    console.error(
      `\n${catalog.name}: ${String(failures.length)} pair(s) below their minimum.`,
    )
  }
  for (const failure of chartScaleOrderFailures(catalog.tokens)) {
    failed = true
    console.error(`\n${catalog.name}: ${failure}.`)
  }
}

if (failed) {
  console.error(
    '\nWCAG 2 AA failed. APCA Lc is advisory and does not fail the build.',
  )
  process.exitCode = 1
} else {
  console.log(
    `\nAll required pairs on ${catalogs.map(({ name }) => name).join(', ')} meet WCAG 2 AA. APCA Lc is advisory and does not fail the build.`,
  )
}
