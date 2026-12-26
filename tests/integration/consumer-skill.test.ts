/** @vitest-environment node */

import { execFileSync } from 'node:child_process'
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { countTokens as countCl100k } from 'gpt-tokenizer/encoding/cl100k_base'
import { countTokens as countO200k } from 'gpt-tokenizer/encoding/o200k_base'
import { afterEach, describe, expect, it } from 'vitest'

import {
  AI_AGENTS_GUIDE_PATH,
  extractFences,
} from '../../scripts/lib/ai-agents-guide.js'
import {
  CONSUMER_SKILL_PATH,
  PUBLISHED_SKILL_PATH,
  skillFields,
  skillFiles,
  skillLookups,
} from '../../scripts/lib/consumer-skill.js'
import { lintGeneratedSfc } from '../../scripts/lib/eval/grader.js'
import { loadExampleCatalog } from '../../scripts/lib/mcp-asset-sources.js'

/*
 * `packages/mcp/SKILL.md` is loaded whole into an agent's context and followed
 * literally. `mcp-documented-lookups.test.ts` runs its lookups, and
 * `pnpm consumer:packed` type-checks, builds and uses its app with the packed
 * packages.
 */

/** An agent reads the file on every task that uses it. */
const tokenBudget = 2000

const root = process.cwd()
const skill = await readFile(join(root, CONSUMER_SKILL_PATH), 'utf8')
const guide = await readFile(join(root, AI_AGENTS_GUIDE_PATH), 'utf8')

const directories: string[] = []

afterEach(async () => {
  await Promise.all(
    directories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  )
})

describe('consumer skill', () => {
  // https://agentskills.io/specification
  it('has the fields that agents load it by', () => {
    const fields = skillFields(skill)

    expect(Object.keys(fields).sort()).toEqual([
      'description',
      'license',
      'name',
    ])
    expect(fields['name']).toBe('ghostvue')
    expect(fields['description']?.length).toBeLessThanOrEqual(1024)
    expect(fields['description']).toContain('Use when')
    // YAML reads `: ` and ` #` in an unquoted value as syntax.
    expect(fields['description']).not.toMatch(/: | #/u)
  })

  it('stays within 2,000 tokens', () => {
    expect(countO200k(skill)).toBeLessThanOrEqual(tokenBudget)
    expect(countCl100k(skill)).toBeLessThanOrEqual(tokenBudget)
  })

  it('names only examples that ship', async () => {
    const ids = new Set<string>(
      (await loadExampleCatalog(root)).map((entry) => entry.id),
    )
    const named = skillLookups(skill).flatMap((words) => {
      const at = words.indexOf('--id')
      return at === -1 ? [] : [words[at + 1] ?? '']
    })

    expect(named.length).toBeGreaterThan(0)
    expect(named.filter((id) => !ids.has(id))).toEqual([])
  })

  it('shows a whole app whose form passes the lint rules', async () => {
    const files = skillFiles(skill)
    expect(Object.keys(files).sort()).toEqual([
      'index.html',
      'src/App.vue',
      'src/main.ts',
    ])

    const lint = await lintGeneratedSfc(root, files['src/App.vue'] ?? '')
    expect(lint.messages).toEqual([])
  })
})

describe('installing the consumer skill', () => {
  const commands = extractFences(guide)
    .filter((fence) => fence.heading.startsWith('Skill for agents'))
    .flatMap((fence) => fence.body.split('\n'))
    .filter((line) => line.startsWith('node -e '))

  /** An app with `@ghostvue/mcp` installed. */
  async function app(): Promise<string> {
    const directory = await mkdtemp(join(tmpdir(), 'ghostvue-skill-'))
    directories.push(directory)
    const published = join(
      directory,
      'node_modules/@ghostvue/mcp',
      PUBLISHED_SKILL_PATH,
    )
    await mkdir(dirname(published), { recursive: true })
    await writeFile(published, skill)
    return directory
  }

  const run = (command: string, cwd: string) =>
    execFileSync('sh', ['-c', command], { cwd, stdio: 'pipe' })

  it('is documented for the two folders that agents read', () => {
    expect(commands).toHaveLength(2)
  })

  it.each(commands)(
    'copies the file and never replaces yours: %s',
    async (command) => {
      const cwd = await app()
      run(command, cwd)
      const copies = (await readdir(cwd, { recursive: true })).filter(
        (path) => path.endsWith('SKILL.md') && !path.includes('node_modules'),
      )
      expect(copies).toHaveLength(1)
      const [copy = ''] = copies
      // The folder must have the name of the skill.
      expect(copy).toMatch(/skills\/ghostvue\/SKILL\.md$/u)
      expect(await readFile(join(cwd, copy), 'utf8')).toBe(skill)

      await writeFile(join(cwd, copy), 'My own rules')
      expect(() => run(command, cwd)).toThrow(/EEXIST|already exists/u)
      expect(await readFile(join(cwd, copy), 'utf8')).toBe('My own rules')
    },
  )
})
