import {
  computeLineDiff,
  toLineDiffRows,
  type GhostLineDiffRow,
} from '@ghostvue/core/diff'
import {
  defineQueryFields,
  matchQueryExpression,
  validateQueryExpression,
  type GhostQueryIssue,
} from '@ghostvue/core/query'

interface Issue {
  title: string
  estimate: number | null
}

const fields = defineQueryFields([
  { id: 'title', label: 'Title', type: 'text' },
  { id: 'estimate', label: 'Estimate', type: 'number' },
] as const)

/** What an API route does with a filter it receives. */
export function search(
  issues: readonly Issue[],
  body: unknown,
): readonly Issue[] | readonly GhostQueryIssue[] {
  const result = validateQueryExpression(body, fields)
  if (result.status === 'malformed') return []
  if (result.status === 'needs-repair') return result.issues
  return issues.filter((issue) =>
    matchQueryExpression(result.expression, issue),
  )
}

// @ts-expect-error `status` is not a field of this schema.
export const unknownField: (typeof fields)[number]['id'] = 'status'

/** What a review tool does with two versions of a file. */
export function changedRows(before: string, after: string): GhostLineDiffRow[] {
  return toLineDiffRows(computeLineDiff(before, after).lines)
}
