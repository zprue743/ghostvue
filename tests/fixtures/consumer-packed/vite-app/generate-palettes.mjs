// Writes four defineTheme palettes with the packed `@ghostvue/themes/define`,
// as an app would at build time: each as a full sheet (`<name>.css`) and as a
// difference sheet for the shared palette sheet (`<name>.palette.css`). Then
// runs checkPaletteSheet on every difference sheet, and on a copy stamped for
// another shared sheet, which must throw. Also runs every input through the
// packed `@ghostvue/themes/define/browser`, which must return the same theme.
// Prints what it observed as JSON.
import { mkdir, writeFile } from 'node:fs/promises'

import {
  checkPaletteSheet,
  defineTheme,
  sharedSheetHash,
} from '@ghostvue/themes/define'
import { defineTheme as defineThemeInBrowser } from '@ghostvue/themes/define/browser'

// The inputs ADR 0008 measured the shared palette sheet with.
const inputs = [
  { name: 'acme', primary: '#0f766e', roundness: 0.5 },
  { name: 'ocean', primary: '#1d4ed8' },
  {
    name: 'ember',
    primary: 25,
    density: 'compact',
    roundness: 0.25,
    motionIntensity: 0.5,
    elevation: 'dramatic',
    gradient: 'none',
  },
  {
    name: 'orchid',
    primary: 'oklch(0.55 0.2 320)',
    neutralTint: 'none',
    density: 'spacious',
    gradient: 'aurora',
    interactivity: 'expressive',
    fontFamily: '"Inter", system-ui, sans-serif',
  },
]

const outDir = new URL('./src/palettes/generated/', import.meta.url)
await mkdir(outDir, { recursive: true })
const observation = { sharedSheetHash, palettes: [], staleRejected: false }
for (const input of inputs) {
  const theme = defineTheme(input)
  await writeFile(new URL(`${theme.name}.css`, outDir), theme.css)
  await writeFile(
    new URL(`${theme.name}.palette.css`, outDir),
    theme.paletteCss,
  )
  let checked = true
  try {
    checkPaletteSheet(theme.paletteCss)
  } catch {
    checked = false
  }
  const browserMatches =
    JSON.stringify(defineThemeInBrowser(input)) === JSON.stringify(theme)
  observation.palettes.push({ name: theme.name, checked, browserMatches })
}
try {
  checkPaletteSheet(
    defineTheme(inputs[0]).paletteCss.replace(sharedSheetHash, '0'.repeat(16)),
  )
} catch (error) {
  observation.staleRejected =
    error instanceof Error && error.name === 'DefineThemeError'
}
console.log(JSON.stringify(observation))
