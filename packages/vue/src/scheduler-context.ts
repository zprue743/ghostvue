import type { SchedulerEvent } from '@ghostvue/core/scheduler'
import {
  inject,
  provide,
  toRaw,
  type Component,
  type ComputedRef,
  type InjectionKey,
} from 'vue'

import { defineChartFeatures } from './chart-features'
import type { SchedulerFeature } from './ghost-scheduler'
import type { SchedulerController } from './use-scheduler-controller'

/*
 * What GhostSchedulerRoot hands to its parts, to `useGhostScheduler` and to its
 * `features` (docs/components/scheduler-spec.md#scheduler-0-12-parts). Nothing
 * here is exported from the package entry.
 */

export type SchedulerContext<TEvent extends SchedulerEvent> =
  SchedulerController<TEvent> & {
    /** Starts the ID of every part, the same on the server and the client. */
    readonly baseId: ComputedRef<string>
    /** The ID of a part that the scheduler has once. */
    readonly idOf: (part: string) => string
    /** Attributes of the root that belong on the surface of the view. */
    readonly surfaceAttrs: ComputedRef<Readonly<Record<string, unknown>>>
    /** The visible zone label, which the editor repeats. */
    readonly zoneLabel: ComputedRef<string>
    /** Runs a development warning once for each key. */
    readonly warnOnce: (key: string, report: () => void) => void
    /** The application was given `editing`, so it can have its own editor. */
    readonly reads: { editing: boolean }
  }

const schedulerContextKey: InjectionKey<SchedulerContext<SchedulerEvent>> =
  Symbol('ghost-scheduler')

/** Gives the scheduler to its parts. Each takes the event type from its own root. */
export function provideSchedulerContext<TEvent extends SchedulerEvent>(
  context: SchedulerContext<TEvent>,
): SchedulerContext<SchedulerEvent> {
  const shared = context as unknown as SchedulerContext<SchedulerEvent>
  provide(schedulerContextKey, shared)
  return shared
}

/** The scheduler around a part. The root decides the event type of all of them. */
export function useSchedulerContext<TEvent extends SchedulerEvent>(
  part: string,
): SchedulerContext<TEvent> {
  const context = inject(schedulerContextKey, null)
  if (!context)
    throw new Error(`${part} must be used inside GhostSchedulerRoot`)
  return context as unknown as SchedulerContext<TEvent>
}

/** What a feature gives back to the root. Nothing yet: each feature adds its own. */
export type SchedulerFeatureHooks = Readonly<Record<string, never>>

export const schedulerFeatures = defineChartFeatures<
  'GhostScheduler',
  SchedulerContext<SchedulerEvent>,
  SchedulerFeatureHooks
>('GhostScheduler')

/**
 * Where `useGhostSchedulerRows` keeps its view for GhostScheduler, which then
 * contains nothing of it.
 */
export const rowsViewKey: unique symbol = Symbol('ghost-scheduler-rows-view')

export const findRowsView = (
  features: readonly SchedulerFeature[],
): Component | undefined =>
  features
    .map(
      (feature) =>
        (toRaw(feature) as { readonly [rowsViewKey]?: Component })[rowsViewKey],
    )
    .find(Boolean)
