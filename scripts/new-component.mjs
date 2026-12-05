import { fileURLToPath } from 'node:url'

import { scaffoldComponent, scaffoldNextSteps } from './lib/new-component.js'

const FLAGS = new Set(['--dry-run', '--headless-only'])
const USAGE = 'Usage: pnpm new:component <Name> [--dry-run] [--headless-only]'

const args = process.argv.slice(2)
const names = args.filter((arg) => !arg.startsWith('--'))
try {
  // Reject unknown flags so a typo never silently runs the default scaffold.
  const unknown = args.filter((arg) => arg.startsWith('--') && !FLAGS.has(arg))
  if (unknown.length > 0)
    throw new Error(`Unknown option ${unknown.join(', ')}\n${USAGE}`)
  if (names.length !== 1) throw new Error(USAGE)
  const result = await scaffoldComponent(
    fileURLToPath(new URL('..', import.meta.url)),
    names[0],
    {
      dryRun: args.includes('--dry-run'),
      headlessOnly: args.includes('--headless-only'),
    },
  )
  console.log(`${result.dryRun ? 'Would create' : 'Created'} ${result.name}:`)
  for (const path of result.created) console.log(`  + ${path}`)
  for (const path of result.updated) console.log(`  update ${path}`)
  for (const path of result.kept)
    console.log(`  keep ${path} (existing specification left unchanged)`)
  for (const line of scaffoldNextSteps(result.name, {
    keptSpec: result.kept.length > 0,
  }))
    console.log(line)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
