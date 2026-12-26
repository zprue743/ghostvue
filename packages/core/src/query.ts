/**
 * `@ghostvue/core/query`: the query builder's rules without Vue.
 *
 * Every export is public and follows semantic versioning.
 */

// Match records against an applied expression, and check a saved or received
// expression before using it.
export { matchQueryExpression } from './query-builder-match.js'
export {
  defineQueryFields,
  validateQueryExpression,
} from './query-builder-model.js'
export { resolveQueryPeriod } from './query-builder-period.js'

// Draft editing: what `useGhostQueryBuilder` in `@ghostvue/vue` is built on.
// A script can use them to change a stored filter.
export {
  analyzeQueryFields,
  appendQueryChild,
  asValidatedQueryExpression,
  collectQueryDraftIssues,
  collectQueryNodeIds,
  createEmptyQueryDraft,
  createQueryGroup,
  createQueryRule,
  describeQueryValue,
  findQueryNode,
  freezeQueryDraftValue,
  isOfferedQueryField,
  isQueryListOperator,
  isValuelessQueryOperator,
  queryDataEqual,
  queryDraftToExpression,
  queryExpressionToDraft,
  queryOperatorText,
  queryValueFitsField,
  updateQueryNode,
  validateQueryInput,
  withQueryGroupFlags,
  withQueryRule,
  type QueryExpressionSnapshot,
  type QueryFieldInfo,
  type QueryFieldStatus,
  type QueryFieldWarning,
  type QueryNodeLocation,
  type QuerySchema,
} from './query-builder-model.js'

export { isQueryPeriod, QUERY_PERIODS } from './query-builder-period.js'

export type {
  GhostQueryBooleanOperator,
  GhostQueryChoiceOperator,
  GhostQueryChoiceOption,
  GhostQueryDateOperator,
  GhostQueryDeepReadonly,
  GhostQueryDraft,
  GhostQueryDraftGroup,
  GhostQueryDraftNode,
  GhostQueryDraftRule,
  GhostQueryDraftValue,
  GhostQueryDraftValueFor,
  GhostQueryDraftValueForField,
  GhostQueryDraftValueReadFor,
  GhostQueryExpression,
  GhostQueryField,
  GhostQueryFieldBase,
  GhostQueryFieldById,
  GhostQueryFieldType,
  GhostQueryFields,
  GhostQueryGroup,
  GhostQueryIssue,
  GhostQueryIssueCode,
  GhostQueryMalformedReason,
  GhostQueryMatchOptions,
  GhostQueryNumberOperator,
  GhostQueryOperatorList,
  GhostQueryOperatorOf,
  GhostQueryOperatorsByType,
  GhostQueryOptionValueOf,
  GhostQueryPartialDateRange,
  GhostQueryPartialNumberRange,
  GhostQueryPeriod,
  GhostQueryPeriodOperator,
  GhostQueryPositiveTextOperator,
  GhostQueryPresenceOperator,
  GhostQueryRule,
  GhostQueryRuleForField,
  GhostQueryRuleForOperator,
  GhostQueryStoredValue,
  GhostQueryTagOperator,
  GhostQueryTextOperator,
  GhostQueryValidationResult,
  GhostQueryValue,
  GhostQueryValueOf,
  GhostQueryValuelessOperator,
} from './query-builder.js'
