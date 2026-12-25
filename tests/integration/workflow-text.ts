/**
 * Reads GitHub Actions workflows as text, so workflow tests need no YAML
 * dependency. Relies on this repository's Prettier-formatted layout.
 */

/** Returns the lines of one top-level job (`  <id>:`) under `jobs:`. */
export function jobBlock(workflow: string, jobId: string): string {
  const lines = workflow.split('\n')
  const start = lines.indexOf(`  ${jobId}:`)
  if (start === -1) throw new Error(`Job ${jobId} not found`)
  const rest = lines.slice(start + 1)
  const end = rest.findIndex((line) => /^ {2}\S/.test(line) || /^\S/.test(line))
  return rest.slice(0, end === -1 ? undefined : end).join('\n')
}

/** Splits a job block into its steps (each starting at `      - `). */
export function jobSteps(block: string): string[] {
  const lines = block.split('\n')
  const start = lines.indexOf('    steps:')
  if (start === -1) throw new Error('steps block not found')
  const steps: string[][] = []
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('      - ')) steps.push([line])
    else steps.at(-1)?.push(line)
  }
  return steps.map((step) => step.join('\n'))
}
