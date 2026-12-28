/**
 * `@ghostvue/core/scheduler`: the times, layout and overlap rules of
 * `GhostScheduler`, without Vue.
 *
 * Every export is public and follows semantic versioning.
 */

export {
  buildSchedulerRequest,
  classifyTypedTime,
  findScheduleOverlaps,
  layoutSchedule,
  localDateOccurs,
  startOfLocalDay,
} from './scheduler-model.js'
// The date values above, so a server needs no second copy of the library.
export {
  parseDate,
  parseTime,
  parseZonedDateTime,
  toZoned,
  type CalendarDate,
  type CalendarDateTime,
  type Time,
  type ZonedDateTime,
} from '@internationalized/date'
export type {
  SchedulerAgendaDay,
  SchedulerClockChange,
  SchedulerEntry,
  SchedulerEvent,
  SchedulerEventId,
  SchedulerInterval,
  SchedulerLayout,
  SchedulerLayoutProblems,
  SchedulerOutcome,
  SchedulerOverlapPredicate,
  SchedulerRequest,
  SchedulerResourceId,
  SchedulerSkippedTime,
  SchedulerTypedTime,
} from './scheduler-model.js'
