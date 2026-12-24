export const TOKEN_SCHEMA_VERSION: string
export const TOKEN_PACKAGE_NAME: string
export const DEFAULT_THEME_NAME: string
export const TOKEN_MODES: readonly ['light', 'dark']
export const TOKEN_DENSITIES: readonly ['compact', 'comfortable', 'spacious']
export const DEFAULT_DENSITY: 'comfortable'
export const CSS_PREFIX: string
export const THEME_ATTRIBUTE: string
export const MODE_ATTRIBUTE: string
export const DENSITY_ATTRIBUTE: string
export const ROUNDNESS_TOKEN_NAME: string
export const ROUNDNESS_VAR: string

export interface TokenSource {
  file: string
  tier: 'primitive' | 'semantic'
  overlayMode?: 'light' | 'dark'
  overlayDensity?: 'compact' | 'spacious'
}

export const TOKEN_SOURCES: readonly TokenSource[]

export interface CompiledToken {
  name: string
  type: string
  tier: 'primitive' | 'semantic'
  description: string
  value: { light: string; dark: string }
  cssVar?: string
  highDpr?: string
  reducedMotion?: string
  touchMin?: string
  density?: { compact?: string; spacious?: string }
  aliases?: { light: string | null; dark: string | null }
}

export interface TokenDocument {
  file: string
  tier: 'primitive' | 'semantic'
  overlayMode?: 'light' | 'dark'
  overlayDensity?: 'compact' | 'spacious'
  tree: Record<string, unknown>
}

export interface TokenManifest {
  schemaVersion: string
  source: 'generated'
  package: string
  theme: string
  modes: string[]
  densities: string[]
  defaultDensity: string
  attributes: { theme: string; mode: string; density: string }
  cssPrefix: string
  tokens: CompiledToken[]
}

export interface CompiledTokens {
  tokens: CompiledToken[]
  css: string
  typescript: string
  manifest: TokenManifest
  docsMarkdown: string
}

export function cssVariableName(tokenName: string): string
export function usesRoundness(token: CompiledToken): boolean
export function densityCssValue(
  token: CompiledToken,
  density: 'compact' | 'comfortable' | 'spacious',
): string
export function dimensionToPx(value: string): number | null
export function maxCssDimension(value: string, floor: string): string
export interface CompileTokenOptions {
  themeName?: string
  progressIntensityBaseline?: number
  defaultDensity?: 'compact' | 'comfortable' | 'spacious'
  /** Tokens kept in the mode rules even when both modes share one value. */
  perModeTokens?: ReadonlySet<string>
}

export function compileTokenDocuments(
  documents: TokenDocument[],
  options?: CompileTokenOptions,
): CompiledTokens
export function forcedColorForToken(token: CompiledToken): string | null
export function themeHostSelector(themeName?: string): string
export function renderTokenCss(
  tokens: CompiledToken[],
  options?: CompileTokenOptions,
): string
export function renderTokenTypescript(tokens: CompiledToken[]): string
export function renderTokenManifest(
  tokens: CompiledToken[],
  options?: CompileTokenOptions,
): TokenManifest
export function renderTokenDocs(tokens: CompiledToken[]): string
export function serializeJson(value: unknown): string
export function loadTokenDocuments(
  tokensDir: string,
  sources?: readonly TokenSource[],
): Promise<TokenDocument[]>
export function compileThemeTokens(tokensDir: string): Promise<
  CompiledTokens & {
    manifestJson: string
    rampsJson: string | null
  }
>
export function themeTokenOutputPaths(
  packageRoot: string,
  docsPath: string,
): {
  ramps: string
  css: string
  typescript: string
  manifest: string
  docs: string
}
export function writeThemeTokenOutputs(options: {
  packageRoot: string
  docsPath: string
}): Promise<{
  compiled: CompiledTokens & { manifestJson: string; rampsJson: string | null }
  paths: ReturnType<typeof themeTokenOutputPaths>
}>

export const THEME_LAYER: string
export const SHARED_PALETTE_LAYER: string
export const PALETTE_LAYER: string
export const PALETTE_LAYER_ORDER: string
export const SHARED_PALETTE_HOST: string

export interface PaletteSheetInput {
  name: string
  /** A full sheet from renderTokenCss. */
  css: string
}

export interface SharedPaletteSheet {
  css: string
  /** Shared properties, each with its declarations keyed by rule and occurrence. */
  shared: Map<string, Map<string, string>>
}

export function computeSharedPaletteSheet(
  palettes: readonly PaletteSheetInput[],
): SharedPaletteSheet

export function renderPaletteDifferenceSheet(
  model: Pick<SharedPaletteSheet, 'shared'>,
  palette: PaletteSheetInput,
): string

export function sharedPaletteSheetHash(css: string): string

export function stampPaletteSheet(
  css: string,
  hash: string,
  version: string,
): string

export function readPaletteSheetStamp(css: string): string | null
