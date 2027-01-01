/** @vitest-environment node */

import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { loadavg } from 'node:os'
import { join } from 'node:path'
import { it } from 'vitest'

/* Temporary: prints the median of 50 on this machine. Not for merge. */
const SCRIPT = `import { CalendarDate, isWeekend } from '@internationalized/date'
import { cpus, loadavg } from 'node:os'
import { planGantt } from './gantt.js'

const TASKS = 2000
const LINKS = 3000
const TYPES = [
  'finish-to-start',
  'finish-to-start',
  'start-to-start',
  'finish-to-finish',
]
const FIRST = new CalendarDate(2027, 1, 4)

/** Groups of ten tasks under a parent. Links go to one of the next 30 tasks. */
function project() {
  const tasks = Array.from({ length: TASKS }, (_, index) => {
    const start = FIRST.add({ days: Math.floor(index / 4) })
    return {
      id: String(index),
      title: \`Task \${String(index)}\`,
      schedule: {
        kind: 'span',
        start,
        finish: start.add({ days: 1 + (index % 7) }),
      },
      ...(index % 10 !== 0 && { parentId: String(index - (index % 10)) }),
      ...(index % 50 === 3 && { deadline: start.add({ days: 30 }) }),
      ...(index % 40 === 7 && { constraints: { startNoEarlierThan: start } }),
    }
  })
  const isParent = (index) => index % 10 === 0
  const dependencies = Array.from(
    { length: LINKS },
    (_, index) => {
      const from = (index * 7) % (TASKS - 40)
      const predecessor = isParent(from) ? from + 1 : from
      const to = predecessor + 1 + ((index * 13) % 30)
      return {
        id: \`l\${String(index)}\`,
        type: TYPES[index % TYPES.length] ?? 'finish-to-start',
        predecessorId: String(predecessor),
        successorId: String(isParent(to) ? to + 1 : to),
      }
    },
  )
  return {
    tasks,
    dependencies,
    isNonWorkingDay: (date) => isWeekend(date, 'en-US'),
  }
}


const plan = project()
const median = (options) => {
  const times = Array.from({ length: 50 }, () => {
    const start = performance.now()
    planGantt(plan, options)
    return performance.now() - start
  }).sort((a, b) => a - b)
  return \`\${times[25].toFixed(1)} (slowest \${times[49].toFixed(1)})\`
}
console.log(cpus()[0].model, cpus().length, 'load', loadavg()[0].toFixed(1))
for (let round = 1; round <= 4; round += 1) {
  console.log(
    \`round \${round}: all \${median()}, one \${median({ changed: ['1'] })}, none \${median({ changed: [] })}\`,
  )
}
`

it('times planGantt without instrumentation', { timeout: 420_000 }, () => {
  const core = join(process.cwd(), 'packages/core')
  const out = mkdtempSync(join(core, 'timing-'))
  const { NODE_OPTIONS: _, NODE_V8_COVERAGE: __, ...env } = process.env
  execFileSync(
    'pnpm',
    ['exec', 'tsc', '-p', 'tsconfig.build.json', '--outDir', out],
    { cwd: core, env },
  )
  writeFileSync(join(out, 'time.mjs'), SCRIPT)
  // The other test workers keep the machine busy. Wait until they are done.
  const until = Date.now() + 330_000
  while ((loadavg()[0] ?? 0) > 1.2 && Date.now() < until) {
    execFileSync('sleep', ['5'])
  }
  const report = execFileSync('node', [join(out, 'time.mjs')], { env })
  // Output of a passing test is hidden, so the report is the failure.
  throw new Error(`PLAN TIMING\n${report.toString()}`)
})
