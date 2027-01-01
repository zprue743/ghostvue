import { onScopeDispose, toRaw } from 'vue'

import { logGhostCode } from './dev-codes'

/*
 * The `features` prop of GhostGantt and GhostScheduler
 * (docs/components/gantt-spec.md#gantt-0-12-features). A feature is the return
 * value of a composable that the application calls. It brings its code along, so a
 * chart contains nothing of a feature that it does not get.
 */

/** The public name of a component that has features. */
type Chart = 'GhostGantt' | 'GhostScheduler'

/** Holds what the chart needs. Internal, so only our composables make a feature. */
const featureKey: unique symbol = Symbol('ghost-chart-feature')

/** `Name` keeps a feature of one chart out of the other. */
export interface ChartFeature<Name extends Chart> {
  readonly [featureKey]: { readonly chart: Name }
}

interface FeatureRecord<Name extends Chart, Context, Hooks> {
  readonly chart: Name
  readonly name: string
  readonly setup: (context: Context) => Hooks
  inUse: boolean
}

export interface ChartFeatures<Name extends Chart, Context, Hooks> {
  /**
   * Makes `api` a feature, for a composable to return.
   *
   * @param name - The composable. A chart uses one feature of each name.
   * @param setup - Runs in the `setup` of the chart, so watchers, `provide` and
   *   lifecycle hooks belong to the chart. Returns what the chart asks the feature.
   */
  create: <Api extends object>(
    name: string,
    api: Api,
    setup: (context: Context) => Hooks,
  ) => Api & ChartFeature<Name>
  /**
   * Starts the features of a chart, and returns the hooks of each. Call it once, in
   * `setup`: features that come later are not read.
   */
  use: (
    features: readonly ChartFeature<Name>[],
    context: Context,
  ) => readonly Hooks[]
}

/**
 * Both ends of the `features` prop of one component. `Context` is what it hands to
 * its features, and `Hooks` is what they return.
 */
export function defineChartFeatures<Name extends Chart, Context, Hooks>(
  chart: Name,
): ChartFeatures<Name, Context, Hooks> {
  type Feature = FeatureRecord<Name, Context, Hooks>

  return {
    create: (name, api, setup) => {
      const record: Feature = { chart, name, setup, inUse: false }
      return Object.assign(api, { [featureKey]: record })
    },

    use(features, context) {
      const hooks = new Map<string, Hooks>()
      for (const feature of features) {
        // An application may keep its features in a reactive array.
        const record = toRaw(feature)[featureKey] as Feature
        const { name } = record
        const isSecond = hooks.has(name)
        if (isSecond || record.inUse) {
          if (process.env.NODE_ENV !== 'production') {
            logGhostCode(isSecond ? 'GHOST305' : 'GHOST306', {
              component: chart,
              feature: name,
            })
          }
          continue
        }
        // Nothing unmounts on a server, so a feature would stay in use there.
        if (typeof window !== 'undefined') {
          record.inUse = true
          // Runs before a chart with another `key` is set up.
          onScopeDispose(() => {
            record.inUse = false
          })
        }
        hooks.set(name, record.setup(context))
      }
      return [...hooks.values()]
    },
  }
}
