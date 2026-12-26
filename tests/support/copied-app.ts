import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'

import vue from '@vitejs/plugin-vue'
import { build } from 'vite'

import playground from '../../apps/playground/vite.config'
import {
  ghostExampleById,
  ghostExampleSourcePath,
} from '../../examples/registry'
import { exampleSetup } from '../../examples/setup'
import { startStaticServer } from '../e2e/static-server'

/** The files a reader copies, by their path in the reader's folder. */
export type CopiedFiles = Readonly<Record<string, string>>

/** Source tab of an example screen: `<<< @/../path [name in the reader's folder]`. */
const SOURCE_TAB = /^<<< @\/\.\.\/(\S+) \[([^\]]+)\]$/gmu

/** What the page of an example gives a reader: the file and its `main.ts`. */
export async function copiedExample(id: string): Promise<CopiedFiles> {
  const example = ghostExampleById(id)
  if (!example) throw new Error(`Unknown example ${id}.`)
  const path = ghostExampleSourcePath(id)
  return {
    [path.slice(path.lastIndexOf('/') + 1)]: await readFile(path, 'utf8'),
    'main.ts': exampleSetup(id, example.layer),
  }
}

/** Every file under "View source" on `docs/examples/<page>.md`. */
export async function copiedScreen(page: string): Promise<CopiedFiles> {
  const markdown = await readFile(`docs/examples/${page}.md`, 'utf8')
  const tabs = [...markdown.matchAll(SOURCE_TAB)]
  const files = await Promise.all(
    tabs.map(async ([, path = '', name = '']) => [
      name,
      await readFile(path, 'utf8'),
    ]),
  )
  return Object.fromEntries(files) as CopiedFiles
}

/** The same copy with one part changed; fails when the part is not there. */
export function change(
  files: CopiedFiles,
  path: string,
  from: string | RegExp,
  to: string,
): CopiedFiles {
  const before = files[path] ?? ''
  const after = before.replace(from, to)
  if (after === before) throw new Error(`${path} has no ${String(from)}.`)
  return { ...files, [path]: after }
}

/** Packages in `package.json`, or in the `// npm install` line of a `main.ts`. */
export function installedPackages(files: CopiedFiles): string[] {
  if (files['package.json']) {
    const { dependencies } = JSON.parse(files['package.json']) as {
      dependencies: Record<string, string>
    }
    return Object.keys(dependencies)
  }
  const line = /^\/\/ npm install (.+)$/mu.exec(files['main.ts'] ?? '')
  if (!line?.[1]) throw new Error('main.ts names no packages to install.')
  return line[1].split(' ')
}

export interface CopiedApps {
  /** Address of the app that was given under `name`. */
  urlOf: (name: string) => string
  close: () => Promise<void>
}

/**
 * Builds copied files the way an app of their reader would: in a folder of
 * their own outside this repository, with only Vue and the packages that their
 * `main.ts` tells the reader to install. A file, package or stylesheet that
 * the copy leaves out fails the build or is missing on the page.
 *
 * GhostVue itself comes from source, as in the playground, because the browser
 * jobs in CI have no built packages.
 */
export async function serveCopiedApps(
  apps: Readonly<Record<string, CopiedFiles>>,
): Promise<CopiedApps> {
  const root = await mkdtemp(join(tmpdir(), 'ghostvue-copied-'))
  const remove = () => rm(root, { recursive: true, force: true })
  try {
    const names = Object.keys(apps)
    await Promise.all(
      Object.entries(apps).map(async ([name, files]) => {
        // One level deeper, for files that a screen shares with its sibling.
        const app = join(root, name, 'app')
        await Promise.all(
          Object.entries(files).map(async ([path, content]) => {
            const file = resolve(app, path)
            if (relative(join(root, name), file).startsWith('..')) {
              throw new Error(`${path} leaves the folder of the app.`)
            }
            await mkdir(dirname(file), { recursive: true })
            await writeFile(file, content)
          }),
        )
        // A sandbox is a whole project and has a page of its own.
        if (!files['index.html'])
          await writeFile(
            join(app, 'index.html'),
            `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${name}</title>
    <link rel="icon" href="data:," />
  </head>
  <body>
    <main>
      <h1>${name}</h1>
      <div id="app"></div>
    </main>
    <script type="module" src="./main.ts"></script>
  </body>
</html>
`,
          )
        await Promise.all(
          [...new Set(['vue', ...installedPackages(files)])]
            .filter((specifier) => !specifier.startsWith('@ghostvue/'))
            .map(async (specifier) => {
              const link = join(root, name, 'node_modules', specifier)
              await mkdir(dirname(link), { recursive: true })
              await symlink(resolve('node_modules', specifier), link, 'dir')
            }),
        )
      }),
    )
    await build({
      root,
      configFile: false,
      logLevel: 'error',
      // Pages sit in folders, so their assets need relative addresses.
      base: './',
      plugins: [vue()],
      ...(playground.resolve ? { resolve: playground.resolve } : {}),
      build: {
        minify: false,
        rolldownOptions: {
          input: Object.fromEntries(
            names.map((name) => [name, join(root, name, 'app/index.html')]),
          ),
        },
      },
    })
    const server = await startStaticServer(join(root, 'dist'))
    return {
      urlOf: (name) => `${server.url}/${name}/app/index.html`,
      close: async () => {
        await server.close()
        await remove()
      },
    }
  } catch (error) {
    await remove()
    throw error
  }
}
