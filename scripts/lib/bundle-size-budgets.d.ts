export interface BudgetFile {
  /** Gzip byte limit per fixture id. */
  limits: Record<string, number>
  /** Bytes this family adds to the limit of a shared total. */
  sharedGrowth: Record<string, number>
  /** Only in `shared.json`: size of each shared total when its limit was set. */
  sizes?: Record<string, number> | undefined
}

/** Budget files keyed by file name without the extension. */
export type BudgetFiles = Record<string, BudgetFile>

export const BUDGETS_DIRECTORY: string
export const SHARED_BUDGETS: string
export const SHARED_TOTALS: readonly string[]
export const SHARED_ROOM: number

export function sharedRoom(limit: number): number

export function readBudgetFiles(repositoryRoot: string): Promise<BudgetFiles>

export function combineBudgets(files: BudgetFiles): Record<string, number>

export function recordedSizes(files: BudgetFiles): Record<string, number>

export function readExportFamilies(
  repositoryRoot: string,
): Promise<Map<string, string>>

export function budgetFileFor(
  id: string,
  exportFamilies: ReadonlyMap<string, string>,
): string

export function updateBudgetFiles(options: {
  files: BudgetFiles
  results: readonly { id: string; gzipBytes: number }[]
  exportFamilies: ReadonlyMap<string, string>
  family?: string
  tighten?: boolean
}): BudgetFiles

export function serializeBudgetFile(file: BudgetFile): string

export function writeBudgetFiles(
  repositoryRoot: string,
  files: BudgetFiles,
): Promise<string[]>
