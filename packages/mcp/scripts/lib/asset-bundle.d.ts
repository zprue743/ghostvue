import type {
  DocsCorpusPage,
  ExampleCatalogEntry,
} from '../../../../scripts/lib/mcp-asset-sources.js'
import type { ThemeStylesheets } from '../../../../scripts/lib/theme-stylesheets.js'

export const ASSET_BUNDLE_ALGORITHM: 'sha256'
export const ASSET_BUNDLE_FORMAT: string
export const ASSET_BUNDLE_METADATA_FILE: 'bundle.json'

/** Public value export names per component package. */
export interface ComponentExportNames {
  '@ghostvue/vue': Iterable<string>
  '@ghostvue/themes': Iterable<string>
}

export const COMPONENT_EXPORTS_FILE: 'component-exports.json'
export const THEME_STYLESHEETS_FILE: 'theme-stylesheets.json'
export const COMPONENT_IMPORT_PATHS: {
  '@ghostvue/vue': string[]
  '@ghostvue/themes': string[]
}

export interface CollectAssetBundleOptions {
  /** Workspace root that holds `packages/`, `schemas/`, and `examples/`. */
  repositoryRoot: string
  /** Docs corpus pages from the shared `generateLlmsDocuments`. */
  loadDocsPages: () => Promise<readonly DocsCorpusPage[]>
  /** Example metadata from `examples/registry.ts`, in registry order. */
  loadExampleCatalog: () => Promise<readonly ExampleCatalogEntry[]>
  /** Public export names from the registry barrels (`readPublicValueExportNames`). */
  loadComponentExports: () => Promise<ComponentExportNames>
  /** Palettes and component stylesheets (`readThemeStylesheets`). */
  loadThemeStylesheets: () => Promise<ThemeStylesheets>
}

/** Contents of `dist/assets/bundle.json`. */
export interface AssetBundleMetadata {
  format: string
  algorithm: 'sha256'
  assetBundleId: string
  fileCount: number
}

export interface AssetBundleCheck {
  /** True when `dist/assets` matches what the current sources produce. */
  fresh: boolean
  expectedId: string
  actualId?: string
  recordedId?: string
  problems: string[]
}

/** One inline markdown link or image, as {@link mapDocsLinks} visits it. */
export interface DocsLink {
  text: string
  /** Link target as written, without surrounding `<>`. */
  target: string
  image: boolean
  /** The whole link markup, to return unchanged. */
  source: string
}

/** Where an in-site page link points. */
export interface ResolvedDocsLink {
  /** Site path without a trailing slash (except `/`), e.g. `/specs/button`. */
  sitePath: string
  /** `?query` and `#fragment` as written, or `''`. */
  fragment: string
  /** True when the target is one of the resolver's pages. */
  inBundle: boolean
}

export function mapDocsLinks(
  markdown: string,
  visit: (link: DocsLink) => string,
): string

export function createDocsLinkResolver(
  pages: readonly { link: string; sourcePath: string }[],
): (
  page: { sourcePath: string },
  target: string,
) => ResolvedDocsLink | undefined

export function findUnbundledDocsLinks(
  pages: readonly { link: string; sourcePath: string; body: string }[],
): string[]

export function collectAssetBundle(
  options: CollectAssetBundleOptions,
): Promise<Map<string, Buffer>>

export function computeAssetBundleId(
  files: ReadonlyMap<string, Uint8Array>,
): string

export function writeAssetBundle(
  assetsDir: string,
  files: ReadonlyMap<string, Uint8Array>,
): Promise<AssetBundleMetadata>

export function readAssetBundle(assetsDir: string): Promise<
  | {
      files: Map<string, Buffer>
      metadata: Partial<AssetBundleMetadata> | undefined
    }
  | undefined
>

export function checkAssetBundle(
  expected: ReadonlyMap<string, Uint8Array>,
  assetsDir: string,
): Promise<AssetBundleCheck>
