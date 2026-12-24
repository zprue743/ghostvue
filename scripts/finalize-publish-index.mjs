import {
  access,
  readFile,
  readdir,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises'
import { dirname, extname, join, resolve } from 'node:path'

import ts from 'typescript'

// Vite/esbuild use the shim `index.ts`; publish typings and themes ESM entry
// come from `.publish-index.generated.*` so dist stays byte-stable. The publish
// build emits no source maps (tsconfig.build.json), so there is no map to rename.
const dist = resolve(process.argv[2])
const publishStem = '.publish-index.generated'
const stagedPublishDir = join(dist, '.publish-build')
const stagedIndexTypes = join(stagedPublishDir, 'index.d.ts')

/** @param {string} from @param {string} to */
async function renamePublishArtifact(from, to) {
  try {
    await rename(from, to)
    return true
  } catch (error) {
    if (/** @type {NodeJS.ErrnoException} */ (error).code === 'ENOENT')
      return false
    throw error
  }
}

const publishTypes = join(dist, `${publishStem}.d.ts`)
const indexTypes = join(dist, 'index.d.ts')
const hasStagedIndex = await access(stagedIndexTypes)
  .then(() => true)
  .catch(() => false)
if (hasStagedIndex) {
  await renamePublishArtifact(stagedIndexTypes, indexTypes)
} else {
  await renamePublishArtifact(publishTypes, indexTypes)
}
try {
  let types = await readFile(indexTypes, 'utf8')
  types = types
    .replaceAll(`${publishStem}.js`, 'index.js')
    .replaceAll('.publish-build/index.js', 'index.js')
  await writeFile(indexTypes, types)
} catch (error) {
  if (/** @type {NodeJS.ErrnoException} */ (error).code !== 'ENOENT')
    throw error
}
await renamePublishArtifact(
  join(dist, `${publishStem}.js`),
  join(dist, 'index.js'),
)

// tsc with `moduleResolution: Bundler` writes relative specifiers as authored
// (`./generated/tokens`). Node's ESM loader needs the file extension, so a
// server that keeps the package external cannot import `components.js` until
// each specifier names its `.js` file. Rewriting the emit keeps source
// specifiers in the workspace style that Vite and the generated registries use.
// Runs before `components.js` is derived from `index.js` so both carry the
// rewrite, and before esbuild replaces `define.js` with a bundle.
/** @param {string} directory */
async function addRelativeJsExtensions(directory) {
  for (const file of await readdir(directory, { recursive: true })) {
    if (!file.endsWith('.js')) continue
    const path = join(directory, file)
    let source = await readFile(path, 'utf8')
    const imports = ts
      .preProcessFile(source, true, true)
      .importedFiles.toReversed()
    for (const { fileName, end } of imports) {
      // Specifiers that already name a file (`./default.css`, copied into dist
      // by a later step) stay as written.
      if (!fileName.startsWith('.') || extname(fileName)) continue
      try {
        await access(resolve(dirname(path), `${fileName}.js`))
      } catch {
        // A directory or missing module would ship a Node resolution failure.
        throw new Error(
          `${file}: relative import '${fileName}' has no matching .js file in dist`,
        )
      }
      // `end` is the index of the specifier's last character.
      source = `${source.slice(0, end + 1)}.js${source.slice(end + 1)}`
    }
    await writeFile(path, source)
  }
}
await addRelativeJsExtensions(dist)

// `@ghostvue/themes/components` (#386): the same named exports as the main
// entry without its `import './default.css'`, so apps can pair one palette with
// only the recipe stylesheets they need. Deriving it from the built entry keeps
// the two export lists identical by construction instead of maintaining a
// second generated barrel.
const allInCssImport = /^import '\.\/default\.css';\r?\n/m
const componentsHeader =
  '/** Themed wrappers without CSS. Pair with `@ghostvue/themes/base.css`, one palette, and `@ghostvue/themes/recipes/*.css`. */\n'
const indexJs = await readFile(join(dist, 'index.js'), 'utf8')
if (!allInCssImport.test(indexJs)) {
  throw new Error(
    "dist/index.js no longer imports './default.css'; update the components entry derivation",
  )
}
const components = indexJs.replace(allInCssImport, '')
if (/\.css['"]/.test(components)) {
  throw new Error('dist/components.js would still import CSS')
}
const leadingDocComment = /^\/\*\*.*\*\/\r?\n/
await writeFile(
  join(dist, 'components.js'),
  componentsHeader + components.replace(leadingDocComment, ''),
)
// Declarations carry no CSS; finalize-declarations adds `.js` specifiers later.
await writeFile(
  join(dist, 'components.d.ts'),
  componentsHeader +
    (await readFile(indexTypes, 'utf8'))
      .replace(leadingDocComment, '')
      .replace(/^import ['"][^'"]+\.css['"];?\r?\n/gm, ''),
)

await rm(join(dist, '.registries'), { recursive: true, force: true })
await rm(stagedPublishDir, { recursive: true, force: true })
