export interface ComponentIdentity {
  name: string
  suffix: string
  slug: string
}

export interface ScaffoldResult {
  name: string
  created: string[]
  updated: string[]
  /** Existing paths the scaffold deliberately left unchanged (the approved spec). */
  kept: string[]
  dryRun: boolean
}

export interface ScaffoldOptions {
  dryRun?: boolean
  /** Skip the themed wrapper, its recipe, manifest, test and budgets, and the public composable. */
  headlessOnly?: boolean
}

export function componentIdentity(input: string): ComponentIdentity
/** Draft specification the scaffold writes when none exists yet. */
export function draftSpecification(
  input: string,
  options?: { headlessOnly?: boolean },
): string
export function scaffoldComponent(
  repositoryRoot: string,
  input: string,
  options?: ScaffoldOptions,
): Promise<ScaffoldResult>
/** Follow-up guidance printed by `pnpm new:component`. */
export function scaffoldNextSteps(
  input: string,
  options?: { keptSpec?: boolean },
): string[]
