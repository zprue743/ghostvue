import type { PropValue } from './component-manifest-values.js'

export function propLiterals(prop: {
  type: string
  values?: readonly PropValue[]
}): string[] | null
