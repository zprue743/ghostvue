export const DOCS_BUILD_HEAP_MB: number

export function docsBuildNodeOptions(
  nodeOptions: string | undefined,
  defaultHeapMb: number,
): string

export function isHeapAbort(exit: {
  status?: number | null
  signal?: NodeJS.Signals | string | null
}): boolean
