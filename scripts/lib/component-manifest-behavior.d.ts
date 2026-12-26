import type { ManifestEntry } from './component-manifest-relations.js'

/** One module of the headless package. */
export interface BehaviorModule {
  /** Diagnostic codes the module uses, comments left out. */
  readonly codes: ReadonlySet<string>
  /** Modules of the same package it imports, type imports left out. */
  readonly imports: readonly string[]
}

export interface BehaviorSources {
  /** Active diagnostic codes. */
  readonly codes: ReadonlySet<string>
  /** Components `@ghostvue/vue` exports. */
  readonly exported: ReadonlySet<string>
  /** By file name in `packages/vue/src`. */
  readonly modules: ReadonlyMap<string, BehaviorModule>
}

export const BEHAVIOR_FIELDS: readonly ['host', 'form', 'setup', 'warnings']

export function loadBehaviorSources(
  repositoryRoot: string,
): Promise<BehaviorSources>

export function validateBehaviorRecords(
  entries: readonly ManifestEntry[],
  sources: BehaviorSources,
): string[]
