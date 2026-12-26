import type {
  CompiledToken,
  CompiledTokens,
  TokenDocument,
} from './compile-tokens.js'

export interface TokenSource {
  file: string
  tier: 'primitive' | 'semantic'
  overlayMode?: 'light' | 'dark'
  overlayDensity?: 'compact' | 'spacious'
}

export const TOKEN_SOURCES: readonly TokenSource[]

export function renderTokenTypescript(tokens: CompiledToken[]): string
export function renderTokenDocs(tokens: CompiledToken[]): string
export function serializeJson(value: unknown): string
export function loadTokenDocuments(
  tokensDir: string,
  sources?: readonly TokenSource[],
): Promise<TokenDocument[]>
/** Everything the package build writes to disk. */
export interface CompiledThemeTokens extends CompiledTokens {
  typescript: string
  docsMarkdown: string
  manifestJson: string
  rampsJson: string | null
}

export function compileThemeTokens(
  tokensDir: string,
): Promise<CompiledThemeTokens>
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
  compiled: CompiledThemeTokens
  paths: ReturnType<typeof themeTokenOutputPaths>
}>
