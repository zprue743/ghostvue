/**
 * Tiny CLI over defineTheme. Writes one CSS file; not a second compiler.
 *
 * Usage: node scripts/define-theme.mjs --name acme --primary '#0f766e' --out acme.css
 *   [--font-family '"Inter", system-ui, sans-serif']
 *   [--mono-family '"JetBrains Mono", ui-monospace, monospace']
 *   [--ink tinted]     text and focus colors follow --neutral-tint
 *   [--print light]    print the light palette whatever mode is set
 *   [--chart-scale-hue 75]
 *                      hue of the heatmap shades, as a number or a color
 *   [--overrides values.json]
 *                      exact values: { "surface.bg": { "light": …, "dark": … },
 *                      "type.size.md": "1rem" }
 *   [--palette-only]   write paletteCss (a difference sheet for
 *                      @ghostvue/themes/palettes/shared.css) instead of css
 *
 *        node scripts/define-theme.mjs --check acme.css [ocean.css ...]
 *   Runs checkPaletteSheet on each file and exits non-zero when any sheet is
 *   unstamped or stamped for another shared sheet.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { checkPaletteSheet, defineTheme } from './lib/define-theme.js'

const FLAGS = new Set([
  '--name',
  '--primary',
  '--out',
  '--roundness',
  '--density',
  '--motion-intensity',
  '--elevation',
  '--gradient',
  '--font-family',
  '--mono-family',
  '--neutral-tint',
  '--ink',
  '--print',
  '--chart-scale-hue',
  '--overrides',
  '--palette-only',
  '--check',
])

function readArg(args, flag) {
  const index = args.indexOf(flag)
  if (index === -1) return undefined
  const value = args[index + 1]
  // A missing value would otherwise swallow the next flag (for example
  // `--mono-family --out x.css` used "--out" as the font). Only this CLI's own
  // flag names count: other `--` values, such as a `--custom` font-family
  // identifier, are valid and left to defineTheme to validate.
  if (value === undefined || FLAGS.has(value)) {
    console.error(`Missing value for ${flag}`)
    process.exit(1)
  }
  return value
}

function maybeNumber(value) {
  if (value === undefined) return undefined
  const numeric = Number(value)
  return Number.isFinite(numeric) && value.trim() !== '' ? numeric : value
}

/** `--overrides <file>`: the `overrides` input as a JSON file. */
async function readOverrides(file) {
  if (file === undefined) return undefined
  try {
    return JSON.parse(await readFile(resolve(file), 'utf8'))
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error(`Cannot read --overrides ${file}: ${message}`)
    process.exit(1)
  }
}

/** `--check <file>...`: verify stamps of checked-in paletteCss sheets. */
async function checkSheets(files) {
  if (files.length === 0 || files.some((file) => file.startsWith('--'))) {
    console.error('Usage: node scripts/define-theme.mjs --check <file.css>...')
    return 1
  }
  let failed = 0
  for (const file of files) {
    try {
      checkPaletteSheet(await readFile(resolve(file), 'utf8'))
      console.log(`ok ${file}`)
    } catch (error) {
      failed += 1
      const message = error instanceof Error ? error.message : String(error)
      console.error(`mismatch ${file}: ${message}`)
    }
  }
  return failed > 0 ? 1 : 0
}

const args = process.argv.slice(2)
const checkIndex = args.indexOf('--check')
if (checkIndex !== -1) {
  // Check mode takes only file names, so a stray generator flag is an error
  // rather than silently ignored.
  if (checkIndex !== 0) {
    console.error('--check must come first and takes only file names')
    process.exit(1)
  }
  process.exit(await checkSheets(args.slice(1)))
}
const paletteOnly = args.includes('--palette-only')
const name = readArg(args, '--name')
const primary = maybeNumber(readArg(args, '--primary'))
const out = readArg(args, '--out')
const roundness = maybeNumber(readArg(args, '--roundness'))
const density = readArg(args, '--density')
const motionIntensity = maybeNumber(readArg(args, '--motion-intensity'))
const elevation = readArg(args, '--elevation')
const gradient = readArg(args, '--gradient')
const fontFamily = readArg(args, '--font-family')
const monoFamily = readArg(args, '--mono-family')
const ink = readArg(args, '--ink')
const print = readArg(args, '--print')
const chartScaleHue = maybeNumber(readArg(args, '--chart-scale-hue'))
const overrides = await readOverrides(readArg(args, '--overrides'))
const neutralRaw = readArg(args, '--neutral-tint')
const neutralTint =
  neutralRaw === undefined
    ? undefined
    : neutralRaw === 'none'
      ? 'none'
      : maybeNumber(neutralRaw)

if (!name || primary === undefined || !out) {
  console.error(
    'Usage: node scripts/define-theme.mjs --name <kebab> --primary <hue|color> --out <file.css> [--palette-only]\n       node scripts/define-theme.mjs --check <file.css>...',
  )
  process.exitCode = 1
} else {
  const theme = defineTheme({
    name,
    primary,
    ...(neutralTint !== undefined ? { neutralTint } : {}),
    ...(roundness !== undefined ? { roundness: Number(roundness) } : {}),
    ...(density ? { density } : {}),
    ...(motionIntensity !== undefined
      ? { motionIntensity: Number(motionIntensity) }
      : {}),
    ...(elevation ? { elevation } : {}),
    ...(gradient ? { gradient } : {}),
    ...(ink !== undefined ? { ink } : {}),
    ...(print !== undefined ? { print } : {}),
    ...(chartScaleHue !== undefined ? { chartScaleHue } : {}),
    ...(overrides !== undefined ? { overrides } : {}),
    ...(fontFamily !== undefined ? { fontFamily } : {}),
    ...(monoFamily !== undefined ? { monoFamily } : {}),
  })
  const outPath = resolve(out)
  await writeFile(outPath, paletteOnly ? theme.paletteCss : theme.css)
  console.log(`Wrote ${outPath}`)
}
