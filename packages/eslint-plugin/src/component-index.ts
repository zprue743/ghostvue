import { generatedComponentIndex } from './.registries/component-index.generated.js'

/** Package specifiers whose component exports the rules can resolve. */
export type GhostComponentPackage = '@ghostvue/vue' | '@ghostvue/themes'

/**
 * Statically checkable usage contract for one component export, derived from
 * its manifest. Names are the manifest's camelCase prop names, v-model prop
 * names, and slot names.
 */
export interface GhostComponentContract {
  readonly props: readonly string[]
  readonly models: readonly string[]
  /** Emitted events, with the `update:*` event of each model. */
  readonly events: readonly string[]
  /**
   * Accepted values by prop, as TypeScript writes them: `'sm'`, `2`,
   * `boolean`, `number`. A prop whose type holds anything else is left out.
   */
  readonly values: Readonly<Record<string, readonly string[]>>
  /** Deprecated API with the text that names its replacement. */
  readonly deprecated?: {
    readonly component: string | null
    readonly props: Readonly<Record<string, string>>
  }
  /**
   * `null` when slot names come from consumer data (for example one slot per
   * DataTable column id), so they cannot be checked statically.
   */
  readonly slots: readonly string[] | null
  /**
   * Element that gets the attributes the component does not declare. For a
   * `polymorphic` host it is the default, which the `as` prop replaces. `null`
   * when the manifest records none: the element depends on props, the
   * component renders no element, or an inner part gets the attributes.
   */
  readonly host: {
    readonly element: string
    readonly polymorphic: boolean
  } | null
  /** Page under `docs/components/` (without `.md`) that documents the component. */
  readonly docs: string
}

type ComponentIndex = Readonly<
  Record<
    GhostComponentPackage,
    Readonly<Record<string, GhostComponentContract>>
  >
>

// Assignment (not an assertion) makes the compiler check the generated literal
// against the contract shape, so a generator change cannot silently drift.
const componentIndex: ComponentIndex = generatedComponentIndex

const DOCS_BASE_URL =
  'https://github.com/zprue743/ghostvue/blob/master/docs/components/'

/**
 * Import specifiers that re-export a package's components unchanged.
 * `@ghostvue/themes/components` (the opt-in theme CSS entry) exports exactly
 * the `@ghostvue/themes` wrappers without loading `default.css`, so its tags
 * are checked against the themed contracts and reported as `@ghostvue/themes`.
 */
const componentPackageAliases: Readonly<Record<string, GhostComponentPackage>> =
  { '@ghostvue/themes/components': '@ghostvue/themes' }

function isIndexedPackage(source: string): source is GhostComponentPackage {
  return Object.hasOwn(componentIndex, source)
}

/**
 * Package whose component contracts apply to imports from `source`, or
 * `undefined` when the rules do not resolve components from it.
 */
export function resolveGhostComponentPackage(
  source: string,
): GhostComponentPackage | undefined {
  if (isIndexedPackage(source)) return source
  return Object.hasOwn(componentPackageAliases, source)
    ? componentPackageAliases[source]
    : undefined
}

/**
 * Contract for `exportName` from `packageName`, or `undefined` when that export
 * has no manifest (helpers, names the package does not export). A themed
 * compound part without a themed manifest carries the headless contract it
 * forwards to (see `buildEslintComponentIndex`). Callers must treat `undefined`
 * as "no evidence" and stay silent.
 */
export function lookupComponentContract(
  packageName: GhostComponentPackage,
  exportName: string,
): GhostComponentContract | undefined {
  const components = componentIndex[packageName]
  return Object.hasOwn(components, exportName)
    ? components[exportName]
    : undefined
}

/** Public docs URL for a contract, used in diagnostics. */
export function componentDocsUrl(contract: GhostComponentContract): string {
  return `${DOCS_BASE_URL}${contract.docs}.md`
}
