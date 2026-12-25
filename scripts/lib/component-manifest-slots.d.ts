import type { ts } from 'vue-component-meta'

import type { ManifestEntry } from './component-manifest-relations.js'

export interface SlotBinding {
  name: string
  type: string
  required: boolean
  description: string
}

export interface SlotContract {
  name: string
  description: string
  receivesBindings: boolean
  bindingType?: string
  enabledBy?: string
  props: SlotBinding[]
}

export interface DynamicSlotContract {
  pattern: string
  source: string
  inheritedFrom?: string
  bindingType: string
  props: SlotBinding[]
  description: string
}

export interface TypeParameterContract {
  name: string
  constraint?: string
  description: string
}

/** One slot a template fills, with the names it destructures. */
export interface SlotUsage {
  component: string
  package: string
  slot: string
  bindings: string[]
}

export interface ExampleSource {
  file: string
  source: string
}

export function readSlotContract(
  program: ts.Program,
  filePath: string,
): {
  slots: SlotContract[]
  dynamicSlots: DynamicSlotContract[]
  typeParameters: TypeParameterContract[]
}

export function validateSlotBindings(
  entries: readonly ManifestEntry[],
): string[]
export function readSlotUsages(source: string): SlotUsage[]
export function validateSlotUsages(
  entries: readonly ManifestEntry[],
  examples: readonly ExampleSource[],
): string[]
export function readExampleSources(
  repositoryRoot: string,
): Promise<ExampleSource[]>
