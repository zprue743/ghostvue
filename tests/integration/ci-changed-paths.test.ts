/** @vitest-environment node */

import { execFileSync, spawnSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import {
  classifyChangedPaths,
  isExecutableMarkdown,
  isHeavySkipEligible,
  stripMarkdownCode,
} from '../../scripts/lib/ci-changed-paths.js'

const repositoryRoot = process.cwd()
const cliScriptPath = resolve(repositoryRoot, 'scripts/ci-changed-paths.mjs')

function readRepoDoc(relativePath: string): string {
  return readFileSync(resolve(repositoryRoot, relativePath), 'utf8')
}

describe('ci-changed-paths classifier', () => {
  const tempDirs: string[] = []

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  describe('isExecutableMarkdown', () => {
    it('returns false for prose-only markdown and mentions inside code', () => {
      const prose = [
        '# Guide',
        '',
        'Use `<script setup lang="ts">` and `<style>` in SFCs.',
        'Also mention `<GhostExample id="button/basic" />` inline.',
        '',
        '```vue',
        '<script setup lang="ts">',
        'import { GhostButton } from "@ghostvue/themes"',
        '</script>',
        '<template>',
        '  <GhostButton>{{ label }}</GhostButton>',
        '</template>',
        '<style scoped>.btn {}</style>',
        '```',
        '',
        '~~~md',
        '<GhostExample id="button/basic" />',
        '<<< @/../examples/button/basic.vue',
        '~~~',
      ].join('\n')

      expect(isExecutableMarkdown(prose)).toBe(false)
      expect(stripMarkdownCode(prose)).not.toContain('GhostButton')
    })

    it('detects live script, style, template, Vue tags, interpolations, and includes', () => {
      expect(
        isExecutableMarkdown('<script setup>\nconst x = 1\n</script>\n# Hi'),
      ).toBe(true)
      expect(isExecutableMarkdown('# Hi\n\n<style>\n.a {}\n</style>')).toBe(
        true,
      )
      expect(
        isExecutableMarkdown('# Hi\n\n<template><div></div></template>'),
      ).toBe(true)
      expect(
        isExecutableMarkdown('# Button\n\n<GhostExample id="button/basic" />'),
      ).toBe(true)
      expect(isExecutableMarkdown('# Motion\n\n<MotionReplayDemo />')).toBe(
        true,
      )
      expect(isExecutableMarkdown('# Demo\n\nValue: {{ count }}')).toBe(true)
      expect(
        isExecutableMarkdown('# Snippet\n\n<<< @/../examples/button/basic.vue'),
      ).toBe(true)
      expect(
        isExecutableMarkdown('# Include\n\n<!--@include: ./partial.md-->'),
      ).toBe(true)
    })

    it('matches real repository docs accurately', () => {
      // Executable docs pages
      expect(isExecutableMarkdown(readRepoDoc('docs/themes/density.md'))).toBe(
        true,
      )
      expect(
        isExecutableMarkdown(readRepoDoc('docs/themes/elevation.md')),
      ).toBe(true)
      expect(isExecutableMarkdown(readRepoDoc('docs/themes/motion.md'))).toBe(
        true,
      )
      expect(
        isExecutableMarkdown(readRepoDoc('docs/components/button.md')),
      ).toBe(true)
      expect(isExecutableMarkdown(readRepoDoc('docs/getting-started.md'))).toBe(
        true,
      )

      // Prose-only docs pages (including those with fenced/inline code mentions)
      expect(isExecutableMarkdown(readRepoDoc('docs/philosophy.md'))).toBe(
        false,
      )
      expect(isExecutableMarkdown(readRepoDoc('docs/standards/vue.md'))).toBe(
        false,
      )
      expect(
        isExecutableMarkdown(readRepoDoc('docs/adr/0008-define-theme.md')),
      ).toBe(false)
      expect(
        isExecutableMarkdown(readRepoDoc('docs/components/button-spec.md')),
      ).toBe(false)
    })
  })

  describe('classifyChangedPaths', () => {
    it('skips heavy CI for prose-only docs and AGENTS.md on PRs', () => {
      const prose = '# Philosophy\n\nPlain prose update.\n'
      const result = classifyChangedPaths({
        eventName: 'pull_request',
        files: ['AGENTS.md', 'CLAUDE.md', 'docs/philosophy.md'],
        readAtBase: () => prose,
        readAtHead: () => `${prose}\nMore prose.\n`,
      })

      expect(result.skipHeavy).toBe(true)
    })

    it('requires full CI when an executable docs page is edited', () => {
      const executable = '<script setup>\nconst n = 1\n</script>\n\n# Demo\n'
      const result = classifyChangedPaths({
        eventName: 'pull_request',
        files: ['docs/themes/density.md'],
        readAtBase: () => executable,
        readAtHead: () => `${executable}\nUpdated prose.\n`,
      })

      expect(result.skipHeavy).toBe(false)
    })

    it('requires full CI when a PR adds executable blocks to a prose page or deletes an executable page', () => {
      expect(
        isHeavySkipEligible('docs/guide.md', {
          readAtBase: () => '# Guide\n\nProse only.\n',
          readAtHead: () => '# Guide\n\n<GhostExample id="button/basic" />\n',
        }),
      ).toBe(false)

      expect(
        isHeavySkipEligible('docs/guide.md', {
          readAtBase: () => '# Guide\n\n<script setup></script>\n',
          readAtHead: () => null,
        }),
      ).toBe(false)
    })

    it('requires full CI for prose pages with generated docs-api tables, which pnpm docs:api checks', () => {
      const generated = [
        '# MCP',
        '',
        '<!-- @generated docs-api:mcp-tools begin -->',
        '| Tool | Description |',
        '<!-- @generated docs-api:mcp-tools end -->',
        '',
      ].join('\n')
      expect(
        isHeavySkipEligible('docs/tooling/mcp-server.md', {
          readAtBase: () => generated,
          readAtHead: () => generated.replace('Description', 'Purpose'),
        }),
      ).toBe(false)
      expect(
        isHeavySkipEligible('docs/tooling/mcp-server.md', {
          readAtBase: () => generated,
          readAtHead: () => '# MCP\n\nProse only.\n',
        }),
      ).toBe(false)
    })

    it('requires full CI for prose edits to the AI agents guide, whose snippets are tested', () => {
      const prose = '# Using GhostVue with AI agents\n\nProse only.\n'
      const result = classifyChangedPaths({
        eventName: 'pull_request',
        files: ['docs/tooling/ai-agents.md'],
        readAtBase: () => prose,
        readAtHead: () => `${prose}\nMore prose.\n`,
      })

      expect(result.skipHeavy).toBe(false)
    })

    it('requires full CI when prose-only docs are mixed with executable docs or code', () => {
      const files = new Map<string, string>([
        ['docs/philosophy.md', '# Philosophy\n\nProse.\n'],
        [
          'docs/components/button.md',
          '# Button\n\n<GhostExample id="button/basic" />\n',
        ],
      ])

      const mixedDocs = classifyChangedPaths({
        eventName: 'pull_request',
        files: ['docs/philosophy.md', 'docs/components/button.md'],
        readAtBase: (f) => files.get(f) ?? null,
        readAtHead: (f) => files.get(f) ?? null,
      })
      expect(mixedDocs.skipHeavy).toBe(false)

      const withSource = classifyChangedPaths({
        eventName: 'pull_request',
        files: ['docs/philosophy.md', 'packages/vue/src/index.ts'],
        readAtBase: (f) => files.get(f) ?? null,
        readAtHead: (f) => files.get(f) ?? null,
      })
      expect(withSource.skipHeavy).toBe(false)
    })

    it('never skips heavy CI on push events or empty diffs', () => {
      expect(
        classifyChangedPaths({
          eventName: 'push',
          files: ['docs/philosophy.md'],
          readAtBase: () => '# Philosophy\n',
          readAtHead: () => '# Philosophy\n',
        }).skipHeavy,
      ).toBe(false)

      expect(
        classifyChangedPaths({
          eventName: 'pull_request',
          files: [],
        }).skipHeavy,
      ).toBe(false)
    })

    it('classifies docs page and docs baseline PRs to docs e2e scope and skips unrelated partitions', () => {
      const executable = '<GhostExample id="button/themed" />\n'
      const result = classifyChangedPaths({
        eventName: 'pull_request',
        files: [
          'docs/components/button.md',
          'tests/e2e/docs-showcase-visual.spec.ts-snapshots/button.png',
          '.changeset/docs-update.md',
        ],
        readAtBase: () => executable,
        readAtHead: () => executable,
      })

      expect(result).toMatchObject({
        skipHeavy: false,
        runNuxt: false,
        runCrossBrowser: false,
        runNode24: false,
        runFullScaffold: false,
        e2eScope: 'docs',
      })
    })

    it.each([
      'apps/docs/.vitepress/theme/DemoPreview.vue',
      'tests/e2e/docs-button-showcase.spec.ts',
      'tests/e2e/examples-visual.spec.ts',
    ])('adds Firefox and WebKit to the docs e2e scope for %s', (file) => {
      expect(
        classifyChangedPaths({ eventName: 'pull_request', files: [file] }),
      ).toMatchObject({ runCrossBrowser: true, e2eScope: 'docs' })
    })

    it('runs the full e2e suite when an example changes, because component specs mount examples', () => {
      expect(
        classifyChangedPaths({
          eventName: 'pull_request',
          files: ['docs/components/button.md', 'examples/button/themed.vue'],
          readAtHead: () => '<GhostExample id="button/themed" />\n',
        }),
      ).toMatchObject({
        skipHeavy: false,
        runNuxt: false,
        runCrossBrowser: true,
        runNode24: false,
        e2eScope: 'full',
      })
    })

    it('enables nuxt without cross-browser or full e2e when only Nuxt files change', () => {
      const result = classifyChangedPaths({
        eventName: 'pull_request',
        files: ['packages/nuxt/src/module.ts', 'apps/nuxt-fixture/app.vue'],
      })

      expect(result).toMatchObject({
        skipHeavy: false,
        runNuxt: true,
        runCrossBrowser: false,
        runNode24: false,
        runFullScaffold: false,
        e2eScope: 'full',
      })
    })

    it('enables full browser, cross-browser, and nuxt for core component changes', () => {
      const result = classifyChangedPaths({
        eventName: 'pull_request',
        files: [
          'packages/vue/src/GhostButton.vue',
          'docs/components/button.md',
        ],
      })

      expect(result).toMatchObject({
        skipHeavy: false,
        runNuxt: true,
        runCrossBrowser: true,
        runNode24: false,
        runFullScaffold: false,
        e2eScope: 'full',
      })
    })

    it('enables cross-browser when non-docs e2e specs or support helpers change', () => {
      expect(
        classifyChangedPaths({
          eventName: 'pull_request',
          files: ['tests/e2e/dialog.spec.ts'],
        }),
      ).toMatchObject({
        runNuxt: false,
        runCrossBrowser: true,
        e2eScope: 'full',
      })

      expect(
        classifyChangedPaths({
          eventName: 'pull_request',
          files: ['tests/support/playground.ts'],
        }),
      ).toMatchObject({
        runCrossBrowser: true,
        e2eScope: 'full',
      })
    })

    describe('pull requests that only edit Vitest files', () => {
      const edited = 'tests/integration/component-styling-hooks.test.ts'

      function classifyEdit(
        files: string[],
        {
          eventName = 'pull_request',
          deleted = [],
        }: { eventName?: string; deleted?: string[] } = {},
      ) {
        return classifyChangedPaths({
          eventName,
          files,
          readAtBase: () => 'before',
          readAtHead: (file) => (deleted.includes(file) ? null : 'after'),
        })
      }

      it('skips the browser jobs and nothing else', () => {
        const result = classifyEdit([
          edited,
          'packages/vue/src/GhostButton.test.ts',
        ])
        expect(result.runBrowser).toBe(false)
        expect(result.runCrossBrowser).toBe(false)
        expect(result.skipHeavy).toBe(false)
        expect(result.runNuxt).toBe(true)
      })

      it.each([
        ['component code', 'packages/vue/src/GhostButton.vue'],
        ['a shared helper', 'tests/support/shared-source-files.ts'],
        ['a helper next to the tests', 'tests/integration/workflow-text.ts'],
        ['the runner configuration', 'vitest.config.ts'],
        ['a browser spec', 'tests/e2e/button.spec.ts'],
        ['a Vitest file among the browser specs', 'tests/e2e/button.test.ts'],
        ['a Nuxt browser file', 'tests/nuxt/fixture.test.ts'],
        ['a fixture', 'tests/fixtures/example.test.ts'],
        ['a changeset', '.changeset/some-change.md'],
        ['an unknown path', 'somewhere/new.test.ts'],
      ])('runs the browser jobs when %s changes too', (_, file) => {
        expect(classifyEdit([edited, file]).runBrowser).toBe(true)
        expect(classifyEdit([file]).runBrowser).toBe(true)
      })

      it('runs the browser jobs when a file was deleted or moved', () => {
        expect(classifyEdit([edited], { deleted: [edited] }).runBrowser).toBe(
          true,
        )
      })

      it('runs the browser jobs when the files cannot be read', () => {
        const result = classifyChangedPaths({
          eventName: 'pull_request',
          files: [edited],
        })
        expect(result.runBrowser).toBe(true)
      })

      it.each(['push', 'merge_group', 'schedule'])(
        'runs the browser jobs on %s',
        (eventName) => {
          expect(classifyEdit([edited], { eventName }).runBrowser).toBe(true)
        },
      )

      it('runs the browser jobs for an empty diff', () => {
        expect(classifyEdit([]).runBrowser).toBe(true)
      })

      it('skips them when a prose page changes too', () => {
        const result = classifyEdit([edited, 'docs/philosophy.md'])
        expect(result.runBrowser).toBe(false)
        expect(result.skipHeavy).toBe(false)
      })

      it('holds because nothing outside Vitest reads a test file', () => {
        const { stdout } = spawnSync(
          'git',
          [
            'grep',
            '-lE',
            `(from|import|require)\\b.*['"][^'"]*\\.test(\\.[jt]s)?['"]`,
            '--',
            '*.ts',
            '*.js',
            '*.mjs',
            '*.vue',
            '*.md',
            ':!*.test.ts',
            ':!*.test.mjs',
          ],
          { cwd: repositoryRoot, encoding: 'utf8' },
        )
        expect(stdout).toBe('')
      })
    })

    describe('pull requests that record a spec approval', () => {
      const spec = 'docs/components/tabs-spec.md'
      const manifest = 'packages/vue/manifests/ghost-tabs.manifest.json'
      const before = {
        name: 'GhostTabs',
        props: [],
        spec: { path: spec, status: 'proposed', evidence: 'Proposed.' },
      }

      function classifyManifest(
        after: string | null,
        {
          file = manifest,
          base = JSON.stringify(before),
        }: { file?: string; base?: string | null } = {},
      ) {
        return classifyChangedPaths({
          eventName: 'pull_request',
          files: [spec, file],
          readAtBase: (path) => (path === file ? base : '# Tabs\n'),
          readAtHead: (path) => (path === file ? after : '# Tabs\n'),
        })
      }
      const approved = JSON.stringify({
        ...before,
        spec: { path: spec, status: 'approved', evidence: 'Approved.' },
      })

      it('skips the browser jobs and keeps every other check', () => {
        const result = classifyManifest(approved)
        expect(result.runBrowser).toBe(false)
        expect(result.runCrossBrowser).toBe(false)
        expect(result.skipHeavy).toBe(false)
      })

      it.each([
        ['another field changes', JSON.stringify({ ...before, props: ['a'] })],
        [
          'the spec path changes',
          JSON.stringify({ ...before, spec: { ...before.spec, path: 'x' } }),
        ],
        [
          'the spec gains a field',
          JSON.stringify({ ...before, spec: { ...before.spec, extra: 1 } }),
        ],
        ['the manifest is deleted', null],
        ['the manifest is not JSON', '{'],
        ['the manifest holds no object', 'null'],
      ])('runs the browser jobs when %s', (_, after) => {
        expect(classifyManifest(after).runBrowser).toBe(true)
      })

      it('runs the browser jobs for a new manifest and for other JSON', () => {
        expect(classifyManifest(approved, { base: null }).runBrowser).toBe(true)
        expect(
          classifyManifest(approved, {
            file: 'packages/vue/registry/tabs.registry.json',
          }).runBrowser,
        ).toBe(true)
      })
    })

    it('enables full scaffold verification only on scaffold changes or schedule', () => {
      expect(
        classifyChangedPaths({
          eventName: 'pull_request',
          files: ['scripts/lib/new-component.js'],
        }),
      ).toMatchObject({
        runNuxt: true,
        runFullScaffold: true,
      })

      expect(
        classifyChangedPaths({
          eventName: 'push',
          files: ['packages/vue/src/GhostButton.vue'],
        }),
      ).toMatchObject({
        skipHeavy: false,
        runNuxt: true,
        runCrossBrowser: true,
        runNode24: true,
        runFullScaffold: false,
        e2eScope: 'full',
      })

      expect(
        classifyChangedPaths({
          eventName: 'schedule',
          files: [],
        }),
      ).toMatchObject({
        skipHeavy: false,
        runNuxt: true,
        runCrossBrowser: true,
        runNode24: true,
        runFullScaffold: true,
        e2eScope: 'full',
      })
    })

    it('enables Node 24 matrix when runtime or CI configs change', () => {
      expect(
        classifyChangedPaths({
          eventName: 'pull_request',
          files: ['package.json'],
        }),
      ).toMatchObject({
        runNuxt: true,
        runCrossBrowser: true,
        runNode24: true,
        e2eScope: 'full',
      })
    })
  })

  describe('CLI integration', () => {
    function initGitRepo(): string {
      const repoDir = mkdtempSync(join(tmpdir(), 'ghostvue-ci-paths-'))
      tempDirs.push(repoDir)
      const git = (args: string[]) =>
        execFileSync('git', args, { cwd: repoDir, encoding: 'utf8' }).trim()

      git(['init'])
      git(['config', 'user.email', 'ci@example.com'])
      git(['config', 'user.name', 'CI Test'])
      return repoDir
    }

    function commitFile(
      repoDir: string,
      relPath: string,
      content: string,
    ): string {
      const fullPath = join(repoDir, relPath)
      mkdirSync(dirname(fullPath), { recursive: true })
      writeFileSync(fullPath, content, 'utf8')
      execFileSync('git', ['add', relPath], { cwd: repoDir })
      execFileSync('git', ['commit', '-m', `update ${relPath}`], {
        cwd: repoDir,
      })
      return execFileSync('git', ['rev-parse', 'HEAD'], {
        cwd: repoDir,
        encoding: 'utf8',
      }).trim()
    }

    function runClassifierCli(
      repoDir: string,
      baseSha: string,
      eventName = 'pull_request',
    ): string {
      const eventPath = join(repoDir, 'event.json')
      const outputPath = join(repoDir, 'output.txt')
      writeFileSync(
        eventPath,
        JSON.stringify(
          eventName === 'pull_request'
            ? { pull_request: { base: { sha: baseSha } } }
            : {},
        ),
        'utf8',
      )
      writeFileSync(outputPath, '', 'utf8')

      execFileSync(process.execPath, [cliScriptPath], {
        cwd: repoDir,
        env: {
          ...process.env,
          GITHUB_EVENT_NAME: eventName,
          GITHUB_EVENT_PATH: eventPath,
          GITHUB_OUTPUT: outputPath,
        },
        encoding: 'utf8',
      })

      return readFileSync(outputPath, 'utf8')
    }

    it('outputs skip_heavy=true for prose-only docs PR and skip_heavy=false for executable docs PR', () => {
      const repoDir = initGitRepo()
      const baseSha = commitFile(
        repoDir,
        'docs/prose.md',
        '# Prose\n\nInitial.\n',
      )
      commitFile(repoDir, 'docs/prose.md', '# Prose\n\nUpdated.\n')

      expect(runClassifierCli(repoDir, baseSha)).toContain('skip_heavy=true')

      const execBaseSha = commitFile(
        repoDir,
        'docs/live.md',
        '<script setup>\nconst a = 1\n</script>\n\n# Live\n',
      )
      commitFile(
        repoDir,
        'docs/live.md',
        '<script setup>\nconst a = 2\n</script>\n\n# Live\n',
      )

      const liveOutput = runClassifierCli(repoDir, execBaseSha)
      expect(liveOutput).toContain('skip_heavy=false')
      expect(liveOutput).toContain('e2e_scope=docs')
      expect(liveOutput).toContain('run_nuxt=false')
      expect(liveOutput).toContain('run_browser=true')
      expect(liveOutput).toContain('run_cross_browser=false')
      expect(liveOutput).toContain('run_node24=false')
      expect(liveOutput).toContain('run_full_scaffold=false')

      const testFile = 'tests/integration/one.test.ts'
      const testBaseSha = commitFile(repoDir, testFile, '// before\n')
      commitFile(repoDir, testFile, '// after\n')
      expect(runClassifierCli(repoDir, testBaseSha)).toContain(
        'run_browser=false',
      )

      const scheduleOutput = runClassifierCli(repoDir, execBaseSha, 'schedule')
      expect(scheduleOutput).toContain('skip_heavy=false')
      expect(scheduleOutput).toContain('run_full_scaffold=true')
      expect(scheduleOutput).toContain('e2e_scope=full')
    })
  })
})
