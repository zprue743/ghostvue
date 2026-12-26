import { createHash } from 'node:crypto'
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  readlink,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'

/** File contents by path; objects are written as JSON. */
export type ProjectFiles = Record<string, string | object>

/** An installed package: `node_modules/<name>/package.json`. */
export function installed(name: string, version: string): ProjectFiles {
  return { [`node_modules/${name}/package.json`]: { name, version } }
}

const directories: string[] = []

/** Writes a project into a new temporary folder and returns its real path. */
export async function createProject(files: ProjectFiles): Promise<string> {
  // macOS links its temporary folder, so compare against the real path.
  const root = await realpath(
    await mkdtemp(join(tmpdir(), 'ghostvue-cli-project-')),
  )
  directories.push(root)
  await writeFiles(root, files)
  return root
}

export async function writeFiles(
  root: string,
  files: ProjectFiles,
): Promise<void> {
  for (const [path, content] of Object.entries(files)) {
    const file = join(root, path)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(
      file,
      typeof content === 'string'
        ? content
        : `${JSON.stringify(content, null, 2)}\n`,
    )
  }
}

export async function removeProjects(): Promise<void> {
  await Promise.all(
    directories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  )
}

/** Every path under `root` with a hash of its content, to prove no writes. */
export async function snapshot(root: string): Promise<Record<string, string>> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true })
  const result: Record<string, string> = {}
  for (const entry of entries) {
    const path = join(entry.parentPath, entry.name)
    result[relative(root, path)] = entry.isDirectory()
      ? 'directory'
      : entry.isSymbolicLink()
        ? `link:${await readlink(path)}`
        : createHash('sha256')
            .update(await readFile(path))
            .digest('hex')
  }
  return result
}
