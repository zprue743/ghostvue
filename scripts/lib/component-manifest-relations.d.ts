export const RELATIONS_SCHEMA_VERSION: string

export interface ManifestEntry {
  file: string
  manifest: Record<string, unknown>
}

/** One component specification and the components it lists. */
export interface SpecFamily {
  family: string
  path: string
  root: string
  components: readonly string[]
  approved: boolean
}

export interface ManifestRelations {
  family: string
  root: string
  members?: string[]
  wraps?: { name: string; package: string }
}

/** Exported component names by package name. */
export type ExportedComponents = Readonly<Record<string, ReadonlySet<string>>>

export function loadSpecFamilies(repositoryRoot: string): Promise<SpecFamily[]>

export function deriveRelations(
  manifest: { name: string; package: string },
  families: readonly SpecFamily[],
  exported: ExportedComponents,
): ManifestRelations | undefined

export function validateManifestRelations(
  entries: readonly ManifestEntry[],
  context: {
    families: readonly SpecFamily[]
    exported: ExportedComponents
  },
): string[]

export function validateAdditiveFields(
  entries: readonly ManifestEntry[],
): string[]
