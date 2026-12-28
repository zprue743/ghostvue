/**
 * `@ghostvue/core/gantt`: the date, hierarchy and dependency rules of
 * `GhostGantt`, without Vue.
 *
 * Every export is public and follows semantic versioning.
 */

export {
  buildGanttHierarchy,
  checkGanttDependencies,
  deriveGanttEditIntent,
  effectiveGanttSchedule,
  GANTT_DEPENDENCY_EDGES,
  isSameGanttSchedule,
  isValidGanttRange,
} from './gantt-model.js'
export {
  findGanttSlack,
  pushGanttSuccessors,
  rollUpGanttParents,
} from './gantt-plan.js'
// The date value above, so a server needs no second copy of the library.
export { parseDate, type CalendarDate } from '@internationalized/date'
export type {
  GanttDependency,
  GanttDependencyData,
  GanttDependencyEdge,
  GanttDependencyType,
  GanttEditIntent,
  GanttEditRequest,
  GanttHierarchy,
  GanttHierarchyProblems,
  GanttMilestone,
  GanttRange,
  GanttRowEntry,
  GanttSchedule,
  GanttScheduledDates,
  GanttSpan,
  GanttTask,
  GanttTaskError,
  GanttTaskId,
  GanttUnscheduled,
} from './gantt-model.js'
export type {
  GanttPlanOptions,
  GanttPlanProblem,
  GanttScheduleChange,
} from './gantt-plan.js'
