export function passingVitestFiles(report: unknown, root: string): Set<string>

export function missingVitestFiles(params: {
  expected: readonly string[]
  report: unknown
  root: string
}): string[]

export function missingPlaywrightSpecs(params: {
  specs: readonly { file: string; source: string }[]
  report: unknown
  docsScope: boolean
  crossBrowser: boolean
}): string[]
