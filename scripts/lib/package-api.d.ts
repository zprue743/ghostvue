export interface ComposableMember {
  name: string
  type: string
  required: boolean
  description: string
}

/** A `composables` entry of a manifest collection. */
export interface ComposableRecord {
  name: string
  package: string
  signature: string
  description: string
  options?: ComposableMember[]
  returns?: ComposableMember[]
}

export interface ReadPackageApiInput {
  /** Package entry: a source module or its built declarations. */
  entry: string
  packageName: string
  /** Component manifests, whose prop texts describe options of the same name. */
  manifests?: readonly Record<string, unknown>[]
}

export function readPackageApi(input: ReadPackageApiInput): {
  /** Component names, including those shared from another package. */
  exports: string[]
  /** Composables the package declares itself. */
  composables: ComposableRecord[]
  violations: string[]
}
