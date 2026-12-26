/**
 * Offline asset bundle for `@ghostvue/mcp` (GHO-17 plan §4, decision M1).
 *
 * The bundle is a flat map of POSIX paths (relative to `dist/assets/`) to
 * bytes. It is regenerated from monorepo sources on every package build, so
 * there is no committed lock hash for docs-only changes to bump. Freshness is
 * instead proven by recomputing the bundle from sources and comparing its
 * `assetBundleId` with what `dist/assets/` holds (`--check`).
 *
 * Sources that only exist as TypeScript modules (docs corpus, example
 * catalog) are injected by the caller, which keeps this module free of Vite
 * and lets tests run it against small fixture workspaces.
 */
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, posix, relative } from 'node:path'

/** Hash function behind `assetBundleId`; documented in the package README. */
export const ASSET_BUNDLE_ALGORITHM = 'sha256'

/**
 * Domain tag hashed before any file, so a future change to the framing below
 * can never collide with an id produced by this version.
 */
export const ASSET_BUNDLE_FORMAT = 'ghostvue-mcp-assets/v1'

/**
 * Bundle metadata file written next to the assets. It records the id and is
 * therefore excluded from the hashed file set.
 */
export const ASSET_BUNDLE_METADATA_FILE = 'bundle.json'

/** Per-package manifest directories, in bundle order (plan §4). */
const MANIFEST_SOURCES = [
  { directory: 'vue', bundleDirectory: 'manifests/vue' },
  { directory: 'themes', bundleDirectory: 'manifests/themes' },
]

const MANIFEST_SUFFIX = '.manifest.json'

/**
 * Bundle path of the public component export list `get_component` reads. Must
 * match `componentExportsFile` in `src/component-catalog.ts`.
 */
export const COMPONENT_EXPORTS_FILE = 'component-exports.json'

/**
 * Bundle path of the stylesheet load order `get_component` reads. Must match
 * `themeStylesheetsFile` in `src/component-catalog.ts`.
 */
export const THEME_STYLESHEETS_FILE = 'theme-stylesheets.json'

/**
 * Import specifiers that expose each package's components. The
 * `@ghostvue/themes/components` entry (opt-in theme CSS) re-exports exactly the
 * `@ghostvue/themes` wrappers without loading `default.css`.
 */
export const COMPONENT_IMPORT_PATHS = {
  '@ghostvue/vue': ['@ghostvue/vue'],
  '@ghostvue/themes': ['@ghostvue/themes', '@ghostvue/themes/components'],
}

/**
 * @param {string} path
 */
function toPosix(path) {
  return path.replaceAll('\\', '/')
}

/**
 * JSON assets are compact: they are machine-read by the server, and the
 * trailing newline keeps byte output stable across editors and tools.
 *
 * @param {unknown} value
 */
function jsonBytes(value) {
  return Buffer.from(`${JSON.stringify(value)}\n`, 'utf8')
}

/**
 * @param {string} path
 * @returns {Promise<Buffer | undefined>}
 */
async function readOptional(path) {
  try {
    return await readFile(path)
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return undefined
    }
    throw error
  }
}

/**
 * Lists files below `root` (recursively), as sorted POSIX paths relative to it.
 *
 * @param {string} root
 * @returns {Promise<string[]>}
 */
async function listFiles(root) {
  /** @type {string[]} */
  const files = []
  /**
   * @param {string} directory
   */
  async function walk(directory) {
    const entries = await readdir(directory, { withFileTypes: true })
    for (const entry of entries) {
      const path = join(directory, entry.name)
      if (entry.isDirectory()) {
        await walk(path)
      } else if (entry.isFile()) {
        files.push(toPosix(relative(root, path)))
      }
    }
  }
  await walk(root)
  return files.sort(comparePaths)
}

/**
 * Code-unit order, independent of locale, so every machine hashes files in
 * the same sequence.
 *
 * @param {string} left
 * @param {string} right
 */
function comparePaths(left, right) {
  if (left < right) return -1
  if (left > right) return 1
  return 0
}

/**
 * An inline markdown link or image: `[text](target "title")`, where the
 * title may also be single-quoted or in parentheses. Link text may
 * hold one level of nested brackets. A bare target may hold backslash escapes
 * and one level of balanced parentheses, as CommonMark allows, so
 * `./foo_(draft).md` is one target rather than `./foo_(draft`.
 * Reference-style links are not used in the docs, so they are not recognized.
 */
const INLINE_LINK =
  /(!?)\[((?:[^[\]]|\[[^\]]*\])*)\]\(\s*(<[^>]*>|(?:\\.|[^\s()\\]|\((?:\\.|[^\s()\\])*\))+)(?:\s+(?:"[^"]*"|'[^']*'|\([^()]*\)))?\s*\)/gu

/** Inline code spans, matched first so links quoted in code are skipped. */
const INLINE_CODE_OR_LINK = new RegExp(
  `(\`+)[\\s\\S]*?\\1|${INLINE_LINK.source}`,
  'gu',
)

/** A fence opener or closer: up to three spaces, then 3+ backticks or tildes. */
const FENCE_LINE = /^ {0,3}(`{3,}|~{3,})(.*)$/u

/**
 * A bullet or ordered list item marker, followed by the whitespace before the
 * item's content or by the end of the line when the item opens empty.
 * CommonMark caps ordered numbers at nine digits.
 */
const LIST_MARKER = /^([-+*]|\d{1,9}[.)])([ \t]+|$)/u

/** URL schemes and protocol-relative links point outside the docs. */
const EXTERNAL_TARGET = /^(?:[a-z][a-z\d+.-]*:|\/\/)/iu

/**
 * The column reached after the leading whitespace of `text`, starting from
 * column `start`. Tabs advance to the next multiple of four, as CommonMark
 * specifies, so a tab's width depends on where it starts.
 *
 * @param {string} text
 * @param {number} [start]
 */
function indentWidth(text, start = 0) {
  let width = start
  for (const char of text) {
    if (char === ' ') width += 1
    else if (char === '\t') width += 4 - (width % 4)
    else break
  }
  return width
}

/**
 * Content columns of the list items a line opens, outermost first. A line can
 * open several (`- - item` or `1. - item`), and the whitespace after a marker
 * may hold tabs, which advance to the next multiple of four columns.
 *
 * @param {string} line
 * @returns {number[]}
 */
function listItemColumns(line) {
  /** @type {number[]} */
  const columns = []
  let column = 0
  let rest = line
  for (;;) {
    const lead = /^[ \t]*/u.exec(rest)?.[0] ?? ''
    column = indentWidth(lead, column)
    rest = rest.slice(lead.length)
    const item = LIST_MARKER.exec(rest)
    if (!item) break
    const [, symbol = '', gap = ''] = item
    const markerEnd = column + symbol.length
    const gapEnd = indentWidth(gap, markerEnd)
    // An item that opens empty, or whose text sits five or more columns past
    // the marker (indented code inside the item), has its content one column
    // past the marker.
    if (gap === '' || gapEnd - markerEnd > 4) {
      columns.push(markerEnd + 1)
      break
    }
    columns.push(gapEnd)
    column = gapEnd
    rest = rest.slice(item[0].length)
  }
  return columns
}

/**
 * Calls `visit` for every inline link outside fenced code, indented code and
 * inline code, and returns the markdown with each link replaced by what
 * `visit` returns.
 * Fences follow the CommonMark rules the docs use (`apps/docs/.vitepress/
 * markdown-fences.ts`), minus fences nested in blockquotes, which the docs
 * corpus does not link from.
 *
 * An indented code block starts after a blank line (or a fence, or the start
 * of the page) on a line indented four or more columns past the content of
 * the list item that contains it. Open list items are tracked because a list
 * continuation paragraph is also indented: `-   text`, a blank line, then four
 * spaces and `[a](b.md)` is a paragraph of that item, and its link must still
 * be visited. Treating it as code would let a dead link ship unreported, so
 * every simplification here errs toward visiting. Code that directly follows a
 * heading or an HTML block without a blank line, and list items inside
 * blockquotes, are not detected; their links are visited, as before.
 *
 * @param {string} markdown
 * @param {(link: { text: string; target: string; image: boolean; source: string }) => string} visit
 * @returns {string}
 */
export function mapDocsLinks(markdown, visit) {
  /** @param {string} block */
  const mapBlock = (block) =>
    block.replace(INLINE_CODE_OR_LINK, (source, code, image, text, target) =>
      code === undefined
        ? visit({
            text,
            // CommonMark drops the backslash from an escaped punctuation
            // character, so `foo\(1\).md` names `foo(1).md`.
            target: target
              .replace(/^<|>$/gu, '')
              .replace(/\\([!-/:-@[-`{-~])/gu, '$1'),
            image: image === '!',
            source,
          })
        : source,
    )

  /** @type {string[]} */
  const output = []
  // Lines of the current paragraph. Code spans and links may continue onto the
  // next line but never past a blank line or a fence, so each paragraph is
  // matched as one block.
  /** @type {string[]} */
  let paragraph = []
  const flush = () => {
    if (paragraph.length > 0) output.push(mapBlock(paragraph.join('\n')))
    paragraph = []
  }
  /** @type {{ char: string; length: number } | undefined} */
  let fence
  // Content columns of the open list items, outermost first. A line belongs
  // to an item when it is indented at least to that item's content column.
  /** @type {number[]} */
  const items = []
  // Lines indented at least this many columns continue the open indented
  // code block; blank lines inside it are kept too.
  /** @type {number | undefined} */
  let codeIndent
  for (const line of markdown.split('\n')) {
    const blank = line.trim() === ''
    const indent = blank ? 0 : indentWidth(line)
    if (codeIndent !== undefined) {
      if (blank || indent >= codeIndent) {
        output.push(line)
        continue
      }
      codeIndent = undefined
    }
    if (!blank && !fence) {
      // Without a blank line before it, an indented line continues the
      // paragraph (CommonMark lazy continuation), so only a new block can
      // open indented code or leave a list item.
      const startsBlock = paragraph.length === 0
      if (startsBlock) {
        while (items.length > 0 && indent < (items.at(-1) ?? 0)) items.pop()
      }
      const base = items.at(-1) ?? 0
      if (startsBlock && indent >= base + 4) {
        codeIndent = base + 4
        output.push(line)
        continue
      }
      const opened = indent < base + 4 ? listItemColumns(line) : []
      if (opened.length > 0) {
        // A list marker in the middle of a paragraph opens a sibling or
        // nested item, so items the marker sits left of are closed.
        while (items.length > 0 && indent < (items.at(-1) ?? 0)) items.pop()
        items.push(...opened)
      }
    }
    const marker = FENCE_LINE.exec(line)
    if (fence) {
      if (
        marker?.[1]?.[0] === fence.char &&
        marker[1].length >= fence.length &&
        marker[2]?.trim() === ''
      ) {
        fence = undefined
      }
      output.push(line)
      continue
    }
    const opener = marker?.[1]
    // A backtick in a backtick fence's info string makes it inline code.
    if (opener && !(opener[0] === '`' && marker[2]?.includes('`'))) {
      flush()
      fence = { char: opener[0] ?? '`', length: opener.length }
      output.push(line)
      continue
    }
    if (line.trim() === '') {
      flush()
      output.push(line)
      continue
    }
    paragraph.push(line)
  }
  flush()
  return output.join('\n')
}

/**
 * Site path (no trailing slash, except the root) for a docs source file,
 * following the site's routing: `index.md` and `README.md` serve their
 * directory, and `components/<slug>-spec.md` serves `/specs/<slug>`.
 *
 * @param {string} sourcePath POSIX path below `docs/`, e.g. `docs/adr/0002-x.md`
 */
function sitePathOfSource(sourcePath) {
  const path = sourcePath
    .replace(/^docs\//u, '/')
    .replace(/\.md$/u, '')
    .replace(/(^|\/)(?:index|README)$/u, '$1')
  const spec = /^\/components\/(.+)-spec$/u.exec(path)?.[1]
  return normalizeSitePath(spec ? `/specs/${spec}` : path)
}

/** @param {string} path */
function normalizeSitePath(path) {
  const trimmed = path
    .replace(/\.(?:md|html)$/u, '')
    .replace(/\/(?:index|README)$/u, '/')
    .replace(/\/+$/u, '')
  return trimmed === '' ? '/' : trimmed
}

/**
 * Resolves the in-site page links of a docs corpus against that corpus.
 * Relative links resolve against the page's source file, as the docs build
 * resolves them; root-relative links are site paths. Links to anything that
 * is not a docs page (external URLs, same-page anchors, repository files such
 * as `../../examples/registry.ts`, images) are not page links and yield
 * `undefined`.
 *
 * @param {readonly { link: string; sourcePath: string }[]} pages
 */
export function createDocsLinkResolver(pages) {
  const sourcePaths = new Set(pages.map((page) => page.sourcePath))
  const sitePaths = new Set(pages.map((page) => normalizeSitePath(page.link)))

  /**
   * @param {{ sourcePath: string }} page The page that contains the link.
   * @param {string} target The link target as written.
   * @returns {{ sitePath: string; fragment: string; inBundle: boolean } | undefined}
   */
  return function resolveDocsLink(page, target) {
    if (EXTERNAL_TARGET.test(target) || target.startsWith('#')) return
    const split = /^([^?#]*)((?:[?#].*)?)$/u.exec(target)
    const path = split?.[1] ?? ''
    const fragment = split?.[2] ?? ''
    // A page target ends in `.md` or `.html` (its name may hold more dots, as
    // in `catalogue-review-0.1.0.md`), has an extensionless last segment, or
    // is a directory reference such as `..`.
    if (
      path === '' ||
      !/(?:^|\/)(?:[^/.]*|\.\.?|[^/]*\.(?:md|html))\/?$/u.test(path)
    ) {
      return
    }
    if (path.startsWith('/')) {
      const sitePath = normalizeSitePath(path)
      return { sitePath, fragment, inBundle: sitePaths.has(sitePath) }
    }
    const resolved = posix.join(posix.dirname(page.sourcePath), path)
    if (resolved !== 'docs' && !resolved.startsWith('docs/')) return
    // A directory link (`./`, `..`, or the docs root itself) can only name that
    // directory's index page, never a sibling `<name>.md`.
    const directory =
      resolved.endsWith('/') ||
      resolved === 'docs' ||
      /(?:^|\/)\.\.?$/u.test(path)
    const base = resolved.replace(/\.html$/u, '.md').replace(/\/$/u, '')
    const candidates = base.endsWith('.md')
      ? [base]
      : directory
        ? [`${base}/index.md`, `${base}/README.md`]
        : [`${base}.md`, `${base}/index.md`, `${base}/README.md`]
    const source = candidates.find((candidate) => sourcePaths.has(candidate))
    return {
      sitePath: sitePathOfSource(source ?? candidates[0] ?? base),
      fragment,
      inBundle: source !== undefined,
    }
  }
}

/**
 * Every in-site page link in `pages` whose target is not itself a page of
 * `pages`. An agent reading the bundle cannot follow such a link, so the
 * bundler refuses to ship one.
 *
 * @param {readonly { link: string; sourcePath: string; body: string }[]} pages
 * @returns {string[]}
 */
export function findUnbundledDocsLinks(pages) {
  const resolveDocsLink = createDocsLinkResolver(pages)
  /** @type {Set<string>} */
  const problems = new Set()
  for (const page of pages) {
    mapDocsLinks(page.body, ({ target, image, source }) => {
      const link = image ? undefined : resolveDocsLink(page, target)
      if (link && !link.inBundle) {
        problems.add(
          `docs/pages.json: ${page.link} links to ${target}, which is not a bundled docs page`,
        )
      }
      return source
    })
  }
  return [...problems]
}

/**
 * Collects every bundled asset from the monorepo and validates the
 * cross-asset invariants the server relies on. Throws one error that lists
 * every problem found, so a broken build reports all of them at once.
 *
 * @param {import('./asset-bundle.js').CollectAssetBundleOptions} options
 * @returns {Promise<Map<string, Buffer>>}
 */
export async function collectAssetBundle({
  repositoryRoot,
  loadDocsPages,
  loadExampleCatalog,
  loadComponentExports,
  loadThemeStylesheets,
}) {
  /** @type {Map<string, Buffer>} */
  const files = new Map()
  /** @type {string[]} */
  const problems = []
  /** @type {{ path: string; examples: string[] }[]} */
  const manifestExampleRefs = []

  for (const source of MANIFEST_SOURCES) {
    const directory = join(
      repositoryRoot,
      'packages',
      source.directory,
      'manifests',
    )
    const names = (await readdir(directory))
      .filter((name) => name.endsWith(MANIFEST_SUFFIX))
      .sort(comparePaths)
    for (const name of names) {
      const bytes = await readFile(join(directory, name))
      // Manifests are copied byte-for-byte; parsing is only for validation.
      // The `<family>.manifest.json` name is kept so bundle paths match the
      // `manifestPath` identity in plan §3.2.
      const bundlePath = `${source.bundleDirectory}/${name}`
      /** @type {{ examples?: unknown }} */
      let manifest
      try {
        manifest = JSON.parse(bytes.toString('utf8'))
      } catch {
        problems.push(`${bundlePath} is not valid JSON`)
        continue
      }
      const examples = Array.isArray(manifest.examples)
        ? manifest.examples.filter((id) => typeof id === 'string')
        : []
      manifestExampleRefs.push({ path: bundlePath, examples })
      files.set(bundlePath, bytes)
    }
  }

  // Which names each package publicly exports. Themed compound parts mostly
  // share the headless manifest, so `get_component` needs the export list to
  // tell a real themed export from a Vue-only part (#531).
  const componentExports = await loadComponentExports()
  files.set(
    COMPONENT_EXPORTS_FILE,
    jsonBytes(
      Object.fromEntries(
        Object.entries(COMPONENT_IMPORT_PATHS).map(([pkg, importPaths]) => [
          pkg,
          {
            importPaths,
            exports: [
              ...new Set(
                componentExports[
                  /** @type {keyof typeof COMPONENT_IMPORT_PATHS} */ (pkg)
                ],
              ),
            ].sort(comparePaths),
          },
        ]),
      ),
    ),
  )

  const { palettes, recipes, violations } = await loadThemeStylesheets()
  problems.push(...violations)
  files.set(THEME_STYLESHEETS_FILE, jsonBytes({ palettes, recipes }))

  // `@ghostvue/core` publishes a copy of the canonical schema; the server
  // validates against the bundled copy, so drift would silently change rules.
  const schema = await readFile(
    join(repositoryRoot, 'packages/core/manifest.schema.json'),
  )
  const canonicalSchema = await readOptional(
    join(repositoryRoot, 'schemas/component-manifest.schema.json'),
  )
  if (!canonicalSchema || !schema.equals(canonicalSchema)) {
    problems.push(
      'packages/core/manifest.schema.json is not byte-equal to schemas/component-manifest.schema.json',
    )
  }
  files.set('manifest.schema.json', schema)

  const catalog = await loadExampleCatalog()
  const catalogIds = new Set()
  for (const entry of catalog) {
    if (catalogIds.has(entry.id)) {
      problems.push(`Example catalog lists ${entry.id} more than once`)
    }
    catalogIds.add(entry.id)
  }
  files.set(
    'examples/catalog.json',
    jsonBytes({
      examples: catalog.map((entry) => ({
        id: entry.id,
        title: entry.title,
        description: entry.description,
        layer: entry.layer,
        sourcePath: `examples/${entry.id}.vue`,
      })),
    }),
  )

  // Catalog and sources must match one-to-one: `get_examples` lists catalog
  // metadata and serves the source by id, so either side alone is a bug.
  const examplesRoot = join(repositoryRoot, 'examples')
  const sourceIds = new Set()
  for (const path of await listFiles(examplesRoot)) {
    if (!path.endsWith('.vue')) continue
    const id = path.slice(0, -'.vue'.length)
    sourceIds.add(id)
    if (!catalogIds.has(id)) {
      problems.push(`examples/${path} has no entry in the example catalog`)
      continue
    }
    files.set(
      `examples/sources/${id}.vue`,
      await readFile(join(examplesRoot, path)),
    )
  }
  for (const id of catalogIds) {
    if (!sourceIds.has(id)) {
      problems.push(`Example catalog id ${id} has no examples/${id}.vue`)
    }
  }
  for (const { path, examples } of manifestExampleRefs) {
    for (const id of examples) {
      if (!catalogIds.has(id) || !sourceIds.has(id)) {
        problems.push(`${path} references missing example ${id}`)
      }
    }
  }

  const pages = await loadDocsPages()
  problems.push(...findUnbundledDocsLinks(pages))
  files.set('docs/pages.json', jsonBytes({ pages }))

  // The token catalog ships from the themes build output (plan §3.5). A
  // missing or outdated copy means the themes build did not run first.
  const tokens = await readOptional(
    join(repositoryRoot, 'packages/themes/dist/tokens.json'),
  )
  const generatedTokens = await readOptional(
    join(repositoryRoot, 'packages/themes/src/generated/tokens.json'),
  )
  if (!tokens) {
    problems.push(
      'packages/themes/dist/tokens.json is missing; run `pnpm --filter @ghostvue/themes build` first',
    )
  } else {
    if (!generatedTokens || !tokens.equals(generatedTokens)) {
      problems.push(
        'packages/themes/dist/tokens.json is stale relative to src/generated/tokens.json; rebuild @ghostvue/themes',
      )
    }
    files.set('tokens.json', tokens)
  }

  if (problems.length > 0) {
    throw new Error(
      `Cannot build the @ghostvue/mcp asset bundle:\n${problems
        .map((problem) => `  - ${problem}`)
        .join('\n')}`,
    )
  }

  return sortBundle(files)
}

/**
 * @param {Map<string, Buffer>} files
 */
function sortBundle(files) {
  return new Map(
    [...files].sort(([left], [right]) => comparePaths(left, right)),
  )
}

/**
 * Deterministic id over every bundled byte. Files are hashed in code-unit
 * path order, each framed as `path NUL byteLength NUL bytes`, after the
 * format tag and a NUL. The length framing keeps two different file sets from
 * ever producing the same byte stream.
 *
 * @param {ReadonlyMap<string, Uint8Array>} files
 * @returns {string}
 */
export function computeAssetBundleId(files) {
  const hash = createHash(ASSET_BUNDLE_ALGORITHM)
  hash.update(`${ASSET_BUNDLE_FORMAT}\0`)
  const paths = [...files.keys()].sort(comparePaths)
  for (const path of paths) {
    const bytes = /** @type {Uint8Array} */ (files.get(path))
    hash.update(`${path}\0${bytes.byteLength}\0`)
    hash.update(bytes)
  }
  return `${ASSET_BUNDLE_ALGORITHM}:${hash.digest('hex')}`
}

/**
 * Replaces `assetsDir` with the bundle plus its `bundle.json` metadata.
 *
 * @param {string} assetsDir
 * @param {ReadonlyMap<string, Uint8Array>} files
 * @returns {Promise<import('./asset-bundle.js').AssetBundleMetadata>}
 */
export async function writeAssetBundle(assetsDir, files) {
  if (files.has(ASSET_BUNDLE_METADATA_FILE)) {
    throw new Error(`${ASSET_BUNDLE_METADATA_FILE} is reserved for metadata`)
  }
  // Removing first keeps renamed or deleted sources from lingering in dist.
  await rm(assetsDir, { recursive: true, force: true })
  for (const [path, bytes] of files) {
    const target = join(assetsDir, path)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, bytes)
  }
  const metadata = {
    format: ASSET_BUNDLE_FORMAT,
    algorithm: ASSET_BUNDLE_ALGORITHM,
    assetBundleId: computeAssetBundleId(files),
    fileCount: files.size,
  }
  await mkdir(assetsDir, { recursive: true })
  await writeFile(
    join(assetsDir, ASSET_BUNDLE_METADATA_FILE),
    `${JSON.stringify(metadata, null, 2)}\n`,
  )
  return metadata
}

/**
 * Reads a written bundle back. Returns `undefined` when `assetsDir` is absent.
 *
 * @param {string} assetsDir
 * @returns {Promise<{ files: Map<string, Buffer>; metadata: Partial<import('./asset-bundle.js').AssetBundleMetadata> | undefined } | undefined>}
 */
export async function readAssetBundle(assetsDir) {
  /** @type {string[]} */
  let paths
  try {
    paths = await listFiles(assetsDir)
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return undefined
    }
    throw error
  }
  /** @type {Map<string, Buffer>} */
  const files = new Map()
  let metadata
  for (const path of paths) {
    const bytes = await readFile(join(assetsDir, path))
    if (path === ASSET_BUNDLE_METADATA_FILE) {
      try {
        metadata = JSON.parse(bytes.toString('utf8'))
      } catch {
        metadata = {}
      }
      continue
    }
    files.set(path, bytes)
  }
  return { files, metadata }
}

/**
 * Compares the bundle on disk with the one the current sources produce.
 *
 * @param {ReadonlyMap<string, Uint8Array>} expected
 * @param {string} assetsDir
 * @returns {Promise<import('./asset-bundle.js').AssetBundleCheck>}
 */
export async function checkAssetBundle(expected, assetsDir) {
  const expectedId = computeAssetBundleId(expected)
  const written = await readAssetBundle(assetsDir)
  if (!written) {
    return {
      fresh: false,
      expectedId,
      problems: [`${assetsDir} does not exist; build @ghostvue/mcp first`],
    }
  }

  const actualId = computeAssetBundleId(written.files)
  const recordedId = written.metadata?.assetBundleId
  /** @type {string[]} */
  const problems = []
  for (const [path, bytes] of expected) {
    const actual = written.files.get(path)
    if (!actual) {
      problems.push(`missing ${path}`)
    } else if (!Buffer.from(actual).equals(Buffer.from(bytes))) {
      problems.push(`stale ${path}`)
    }
  }
  for (const path of written.files.keys()) {
    if (!expected.has(path)) problems.push(`unexpected ${path}`)
  }
  if (recordedId !== actualId) {
    problems.push(
      `${ASSET_BUNDLE_METADATA_FILE} records ${String(recordedId)} but the bundled bytes hash to ${actualId}`,
    )
  }

  return {
    fresh: problems.length === 0 && actualId === expectedId,
    expectedId,
    actualId,
    ...(typeof recordedId === 'string' ? { recordedId } : {}),
    problems,
  }
}
