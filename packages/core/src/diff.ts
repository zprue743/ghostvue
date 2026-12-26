/**
 * `@ghostvue/core/diff`: the line comparison behind `GhostDiff`, without Vue.
 *
 * Every export is public and follows semantic versioning.
 */

export { computeLineDiff, toLineDiffRows } from './line-diff.js'
export type {
  GhostDiffLine,
  GhostLineDiff,
  GhostLineDiffRow,
} from './line-diff.js'
