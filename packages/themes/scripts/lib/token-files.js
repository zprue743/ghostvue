/**
 * Node-only side of the token pipeline: reads the DTCG JSON in
 * packages/themes/tokens and writes the compiled CSS, TypeScript constants,
 * JSON catalog, ramps, and docs token page. Kept apart from compile-tokens.js
 * so the browser build of `defineTheme` carries neither the file access nor
 * the renderers it never calls.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import {
  compileTokenDocuments,
  isPlainObject,
  semanticTokens,
} from './compile-tokens.js'
import {
  generateRampDocument,
  RAMP_HUES,
  RAMP_STEPS,
  rampTokenName,
} from './generate-ramps.js'

export const TOKEN_SOURCES = [
  { file: 'primitives.json', tier: 'primitive' },
  { file: 'semantic.json', tier: 'semantic' },
  { file: 'semantic.dark.json', tier: 'semantic', overlayMode: 'dark' },
  {
    file: 'semantic.compact.json',
    tier: 'semantic',
    overlayDensity: 'compact',
  },
  {
    file: 'semantic.spacious.json',
    tier: 'semantic',
    overlayDensity: 'spacious',
  },
]

function renderTokenObject(token) {
  const lines = [
    `    name: ${JSON.stringify(token.name)},`,
    token.cssVar ? `    cssVar: ${JSON.stringify(token.cssVar)},` : null,
    token.cssDeclared === false ? '    cssDeclared: false,' : null,
    token.highDpr ? `    highDpr: ${JSON.stringify(token.highDpr)},` : null,
    token.reducedMotion
      ? `    reducedMotion: ${JSON.stringify(token.reducedMotion)},`
      : null,
    token.touchMin ? `    touchMin: ${JSON.stringify(token.touchMin)},` : null,
    token.density
      ? `    density: {\n${Object.entries(token.density)
          .map(([name, value]) => `      ${name}: ${JSON.stringify(value)},`)
          .join('\n')}\n    },`
      : null,
    `    type: ${JSON.stringify(token.type)},`,
    `    tier: ${JSON.stringify(token.tier)},`,
    `    description: ${JSON.stringify(token.description)},`,
    '    value: {',
    `      light: ${JSON.stringify(token.value.light)},`,
    `      dark: ${JSON.stringify(token.value.dark)},`,
    '    },',
  ].filter((line) => line !== null)
  return `  ${JSON.stringify(token.name)}: {\n${lines.join('\n')}\n  }`
}

export function renderTokenTypescript(tokens) {
  return `/**
 * Compiled design tokens from DTCG JSON. Do not edit.
 * Semantic entries include \`cssVar\`; primitives are catalog-only.
 */

export const tokenModes = ['light', 'dark'] as const

export type TokenMode = (typeof tokenModes)[number]

export const tokens = {
${tokens.map(renderTokenObject).join(',\n')},
} as const

export type TokenName = keyof typeof tokens

export type DesignToken = (typeof tokens)[TokenName]

/**
 * The semantic entries of \`tokens\`, keyed the same way and sharing the same
 * objects. Every entry has a \`cssVar\`, so
 * \`Object.values(semanticTokens).map((token) => token.cssVar)\` type-checks
 * without narrowing out primitives.
 */
export const semanticTokens = {
${tokens
  .filter((token) => token.tier === 'semantic')
  .map(
    (token) =>
      `  ${JSON.stringify(token.name)}: tokens[${JSON.stringify(token.name)}]`,
  )
  .join(',\n')},
} as const

export type SemanticTokenName = keyof typeof semanticTokens

export type SemanticToken = (typeof semanticTokens)[SemanticTokenName]
`
}

function markdownTable(headers, rows) {
  const header = `| ${headers.join(' | ')} |`
  const divider = `| ${headers.map(() => '---').join(' | ')} |`
  const body = rows.map((row) => `| ${row.join(' | ')} |`)
  return [header, divider, ...body].join('\n')
}

/*
 * The catalog is one page so search and the outline cover every token, but
 * fully expanded tables made it tens of thousands of pixels tall. Each group
 * keeps its heading outside a collapsed VitePress `details` container, so the
 * outline still links to every group and the table opens in place.
 */
function collapsedSection(summary, body) {
  return [`::: details ${summary}`, '', body, '', ':::', '']
}

function tokenCountLabel(count, group) {
  return `Show ${count} ${group} ${count === 1 ? 'token' : 'tokens'}`
}

function escapeMarkdownCell(value) {
  return value.replaceAll('|', '\\|')
}

function groupByRole(tokens) {
  const groups = new Map()
  for (const token of tokens) {
    const role = token.name.split('.')[0]
    const list = groups.get(role) ?? []
    list.push(token)
    groups.set(role, list)
  }
  return [...groups.entries()].sort(([left], [right]) =>
    left.localeCompare(right),
  )
}

function rampSwatchRow(tokensByName, hue, mode) {
  const spans = []
  for (const step of RAMP_STEPS) {
    const token = tokensByName.get(rampTokenName(hue, mode, step))
    if (!token) continue
    const hex = token.value.light
    spans.push(
      `<span title="${token.name} ${hex}" style="flex:1;background:${hex};border-radius:0.2rem"></span>`,
    )
  }
  if (spans.length === 0) return []
  const label = `${hue} (${mode}-tuned)`
  return [
    `### ${label}`,
    '',
    `<div role="img" aria-label="${label} ramp" style="display:flex;height:2.25rem;gap:0.15rem;margin:0.35rem 0 0.85rem;">${spans.join('')}</div>`,
    '',
  ]
}

export function renderTokenDocs(tokens) {
  const tokensByName = new Map(tokens.map((token) => [token.name, token]))
  const lines = [
    // List each `###` token group in the page outline; the tables are
    // collapsed, so the outline is how readers jump to a group.
    '---',
    'outline: [2, 3]',
    '---',
    '',
    '<!-- Generated from packages/themes/tokens. Do not edit by hand. -->',
    '',
    '# Design token catalog',
    '',
    'Compiled from DTCG JSON in `@ghostvue/themes`. Semantic tokens are the',
    'public CSS custom properties (`--ghost-<role>-<part>-<state>`). Primitive',
    'tokens are aliases for those values and are not published as CSS.',
    'Override a semantic custom property on any subtree; `data-ghost-theme`,',
    '`data-ghost-mode`, and `data-ghost-density` nest. Unset `data-ghost-mode` follows',
    '`prefers-color-scheme` on screen and prints light. Unset `data-ghost-density`',
    'is `comfortable`.',
    '`--ghost-roundness` (0–1) scales every radius token from sharp to its',
    'designed value (pill for `radius.pill`).',
    '',
    'Default theme: `default`. Modes: `light`, `dark`. Densities: `compact`,',
    '`comfortable` (default), `spacious`.',
    '',
    'See [design tokens](../architecture/tokens.md) and',
    '[ADR 0007](../adr/0007-token-pipeline.md).',
    '',
    '## Color ramps',
    '',
    'Twelve-step OKLCH palettes generated from brand seeds. Light-tuned and',
    'dark-tuned ramps are independent; dark is not an inversion of light.',
    'These primitives are not CSS variables — components consume semantic',
    'tokens that alias them.',
    '',
  ]

  for (const hue of RAMP_HUES) {
    lines.push(...rampSwatchRow(tokensByName, hue, 'light'))
    lines.push(...rampSwatchRow(tokensByName, hue, 'dark'))
  }

  lines.push('## Semantic tokens', '')

  for (const [role, roleTokens] of groupByRole(semanticTokens(tokens))) {
    lines.push(`### ${role}`, '')
    lines.push(
      ...collapsedSection(
        tokenCountLabel(roleTokens.length, role),
        markdownTable(
          ['Token', 'CSS', 'Type', 'Light', 'Dark', 'Description'],
          roleTokens.map((token) => [
            `\`${token.name}\``,
            `\`${token.cssVar}\``,
            token.type,
            `\`${token.value.light}\``,
            `\`${token.value.dark}\``,
            escapeMarkdownCell(
              token.cssDeclared === false
                ? `${token.description} Not declared by the stylesheets.`
                : token.description,
            ),
          ]),
        ),
      ),
    )
  }

  lines.push(
    '## Primitive tokens',
    '',
    'Primitives are not CSS variables. Color ramps live here so semantic',
    'tokens can alias a stable OKLCH scale.',
    '',
  )

  const primitives = tokens.filter((token) => token.tier === 'primitive')
  lines.push(
    ...collapsedSection(
      tokenCountLabel(primitives.length, 'primitive'),
      markdownTable(
        ['Token', 'Type', 'Value', 'Description'],
        primitives.map((token) => [
          `\`${token.name}\``,
          token.type,
          `\`${token.value.light}\``,
          escapeMarkdownCell(token.description),
        ]),
      ),
    ),
  )

  return `${lines.join('\n')}\n`
}

export function serializeJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`
}

export async function loadTokenDocuments(tokensDir, sources = TOKEN_SOURCES) {
  const documents = []
  for (const source of sources) {
    const filePath = join(tokensDir, source.file)
    const tree = JSON.parse(await readFile(filePath, 'utf8'))
    if (!isPlainObject(tree)) {
      throw new Error(`${source.file} must contain a JSON object`)
    }
    documents.push({
      file: source.file,
      tier: source.tier,
      overlayMode: source.overlayMode,
      overlayDensity: source.overlayDensity,
      tree,
    })
  }
  return documents
}

async function loadRampDocument(tokensDir) {
  const seedsPath = join(tokensDir, 'seeds.json')
  try {
    const seeds = JSON.parse(await readFile(seedsPath, 'utf8'))
    return {
      file: 'generated/ramps.json',
      tier: 'primitive',
      tree: generateRampDocument(seeds),
    }
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'ENOENT'
    ) {
      return null
    }
    throw error
  }
}

export async function compileThemeTokens(tokensDir) {
  const rampDocument = await loadRampDocument(tokensDir)
  const documents = [
    ...(rampDocument ? [rampDocument] : []),
    ...(await loadTokenDocuments(tokensDir)),
  ]
  const compiled = compileTokenDocuments(documents)
  return {
    ...compiled,
    typescript: renderTokenTypescript(compiled.tokens),
    docsMarkdown: renderTokenDocs(compiled.tokens),
    rampsJson: rampDocument ? serializeJson(rampDocument.tree) : null,
    manifestJson: serializeJson(compiled.manifest),
  }
}

export function themeTokenOutputPaths(packageRoot, docsPath) {
  return {
    ramps: join(packageRoot, 'tokens/generated/ramps.json'),
    css: join(packageRoot, 'src/generated/tokens.css'),
    typescript: join(packageRoot, 'src/generated/tokens.ts'),
    manifest: join(packageRoot, 'src/generated/tokens.json'),
    docs: docsPath,
  }
}

export async function writeThemeTokenOutputs({ packageRoot, docsPath }) {
  const tokensDir = join(packageRoot, 'tokens')
  const compiled = await compileThemeTokens(tokensDir)
  const paths = themeTokenOutputPaths(packageRoot, docsPath)
  await mkdir(dirname(paths.css), { recursive: true })
  await mkdir(dirname(paths.ramps), { recursive: true })
  await mkdir(dirname(paths.docs), { recursive: true })
  if (compiled.rampsJson) {
    await writeFile(paths.ramps, compiled.rampsJson)
  }
  await writeFile(paths.css, compiled.css)
  await writeFile(paths.typescript, compiled.typescript)
  await writeFile(paths.manifest, compiled.manifestJson)
  await writeFile(paths.docs, compiled.docsMarkdown)
  return { compiled, paths }
}
