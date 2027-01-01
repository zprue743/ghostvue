/**
 * `@ghostvue/core/gantt`: the date, hierarchy and dependency rules of
 * `GhostGantt`, without Vue.
 *
 * Every export is public and follows semantic versioning.
 */

export {
  applyGanttChanges,
  invertGanttChanges,
  setGanttTask,
} from './gantt-changes.js'
export {
  buildGanttHierarchy,
  checkGanttDependencies,
  deriveGanttEditIntent,
  effectiveGanttSchedule,
  GANTT_DEPENDENCY_EDGES,
  isSameGanttSchedule,
  isValidGanttRange,
  numberGanttTasks,
} from './gantt-model.js'
export {
  createGanttWorkWeek,
  findGanttSlack,
  pushGanttSuccessors,
  rollUpGanttParents,
} from './gantt-plan.js'
export { planGantt } from './gantt-planning.js'
// The date value above, so a server needs no second copy of the library.
export { parseDate, type CalendarDate } from '@internationalized/date'
export type {
  GanttChange,
  GanttChangeAction,
  GanttChangeRequest,
  GanttOutcome,
  GanttPosition,
  GanttTaskValues,
} from './gantt-changes.js'
export type {
  GanttAssignment,
  GanttCalendar,
  GanttConstraints,
  GanttDependency,
  GanttDependencyData,
  GanttDependencyEdge,
  GanttDependencyType,
  GanttEditIntent,
  GanttEditRequest,
  GanttHierarchy,
  GanttHierarchyProblems,
  GanttMilestone,
  GanttProject,
  GanttRange,
  GanttResource,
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
  GanttPlan,
  GanttPlanConflict,
  GanttPlannedMove,
  GanttPlannedTask,
  GanttPlanOptions,
  GanttPlanProblem,
  GanttScheduleChange,
} from './gantt-plan.js'
