/** @vitest-environment node */

/**
 * Exercises scripts/backport.mjs against temporary git repositories: a bare
 * `origin`, a maintainer clone that writes history, and a runner clone like
 * the workflow's checkout. GitHub is an in-memory fake, so every pull request
 * and comment the script would create is visible to the assertions.
 */

import { execFileSync } from 'node:child_process'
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
  type BackportApi,
  type PullCommit,
  type PullRequest,
  backportBranch,
  buildReport,
  createGitHubApi,
  parseBackportLabel,
  parseChangeset,
  runBackport,
} from '../../scripts/backport.mjs'

const RUN_URL = 'https://github.com/acme/widgets/actions/runs/42'
const CHANGESET_PATH = '.changeset/fix-value.md'
const CHANGESET = `---
'@ghostvue/vue': patch
"@ghostvue/themes": patch
---

Fix the value shown after a reset.
`

const tempDirs: string[] = []

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true })
  }
})

function git(cwd: string, args: string[]): string {
  // Piped stderr keeps git's progress chatter out of the test output.
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
}

function identify(cwd: string) {
  git(cwd, ['config', 'user.email', 'backport-test@example.com'])
  git(cwd, ['config', 'user.name', 'Backport Test'])
  git(cwd, ['config', 'commit.gpgsign', 'false'])
}

function write(cwd: string, files: Record<string, string | null>) {
  for (const [path, content] of Object.entries(files)) {
    const full = join(cwd, path)
    if (content === null) {
      rmSync(full, { force: true })
      git(cwd, ['rm', '--quiet', '--cached', '--ignore-unmatch', path])
      continue
    }
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, content)
    git(cwd, ['add', path])
  }
}

function commit(
  cwd: string,
  message: string,
  files: Record<string, string | null>,
) {
  write(cwd, files)
  git(cwd, ['commit', '--quiet', '-m', message])
  return git(cwd, ['rev-parse', 'HEAD'])
}

/**
 * Builds origin with `v0.2.0`, maintenance branches `release/0.2.x` and
 * `release/0.3.x` cut from it, and `master` holding an unrelated feature
 * that must never reach a backport.
 */
function setupRepository() {
  const root = mkdtempSync(join(tmpdir(), 'ghostvue-backport-test-'))
  tempDirs.push(root)
  const origin = join(root, 'origin.git')
  const dev = join(root, 'dev')
  const runner = join(root, 'runner')
  git(root, ['init', '--quiet', '--bare', '-b', 'master', origin])
  git(root, ['clone', '--quiet', origin, dev])
  identify(dev)
  git(dev, ['checkout', '--quiet', '-b', 'master'])
  commit(dev, 'chore: release 0.2.0', {
    'src/value.ts': 'export const value = 1\n',
    'src/other.ts': 'export const other = 1\n',
    '.changeset/README.md': 'Changesets\n',
    '.changeset/config.json': '{}\n',
  })
  git(dev, ['tag', 'v0.2.0'])
  git(dev, ['branch', 'release/0.2.x'])
  git(dev, ['branch', 'release/0.3.x'])
  commit(dev, 'feat: unrelated master work (#5)', {
    'src/feature.ts': 'export const feature = true\n',
    '.changeset/feature.md': "---\n'@ghostvue/vue': minor\n---\n\nFeature.\n",
  })
  git(dev, ['push', '--quiet', 'origin', '--all'])
  git(dev, ['push', '--quiet', 'origin', '--tags'])
  return { root, origin, dev, runner }
}

function cloneRunner(repo: { origin: string; runner: string }) {
  git(dirname(repo.runner), ['clone', '--quiet', repo.origin, repo.runner])
  identify(repo.runner)
}

/** Lands a fix the way a squash merge does: one commit on master. */
function squashFix(dev: string, files?: Record<string, string | null>) {
  const sha = commit(
    dev,
    'fix(vue): correct the value after a reset (#12)',
    files ?? {
      'src/value.ts': 'export const value = 2\n',
      'tests/value.test.ts': 'expect(value).toBe(2)\n',
      [CHANGESET_PATH]: CHANGESET,
    },
  )
  // Later master work consumes the Changeset in a version commit.
  commit(dev, 'chore: version packages (#13)', {
    [CHANGESET_PATH]: null,
    '.changeset/feature.md': null,
    'CHANGELOG.md': '## 0.3.0\n',
  })
  git(dev, ['push', '--quiet', 'origin', 'master'])
  return sha
}

interface FakeOptions {
  labels: string[]
  merged?: boolean
  mergeSha?: string
  commits?: PullCommit[]
}

/** In-memory GitHub with one pull request (#12) into master. */
function fakeGitHub(options: FakeOptions) {
  const pull: PullRequest = {
    number: 12,
    title: 'fix(vue): correct the value after a reset',
    merged: options.merged ?? true,
    merge_commit_sha: options.mergeSha ?? null,
    labels: options.labels.map((name) => ({ name })),
    base: { ref: 'master', repo: { default_branch: 'master' } },
  }
  const created: {
    number: number
    head: string
    base: string
    title: string
    body: string
  }[] = []
  const comments: { number: number; body: string }[] = []
  const api: BackportApi = {
    getPull: (number) => {
      expect(number).toBe(12)
      return Promise.resolve(structuredClone(pull))
    },
    listPullCommits: () =>
      Promise.resolve(
        options.commits ?? [
          {
            sha: 'head',
            commit: {
              message: 'wip',
              author: { date: '2020-01-01T00:00:00Z' },
            },
          },
        ],
      ),
    findPullsByHead: (branch) =>
      Promise.resolve(created.filter((pr) => pr.head === branch)),
    createPull: (input) => {
      const pr = { number: 100 + created.length, ...input }
      created.push(pr)
      return Promise.resolve(pr)
    },
    createComment: (number, body) => {
      comments.push({ number, body })
      return Promise.resolve({ id: comments.length })
    },
  }
  return { api, pull, created, comments }
}

function remoteBranches(origin: string): string[] {
  return git(origin, [
    'for-each-ref',
    '--format=%(refname:short)',
    'refs/heads',
  ])
    .split('\n')
    .sort()
}

function filesBetween(origin: string, from: string, to: string): string[] {
  return git(origin, ['diff', '--name-only', from, to]).split('\n').sort()
}

describe('backport label convention', () => {
  it('maps backport:X.Y.x to release/X.Y.x for any line', () => {
    expect(parseBackportLabel('backport:0.2.x')).toEqual({
      label: 'backport:0.2.x',
      line: '0.2.x',
      target: 'release/0.2.x',
    })
    expect(parseBackportLabel('backport:1.4.x')?.target).toBe('release/1.4.x')
    expect(parseBackportLabel('backport:1.4')).toBeUndefined()
    expect(parseBackportLabel('backport:01.4.x')).toBeUndefined()
    expect(parseBackportLabel('backport:1.4.1')).toBeUndefined()
    expect(backportBranch(12, '1.4.x')).toBe('backport/12-to-1.4.x')
  })

  it('reads package bumps from a Changeset', () => {
    expect(parseChangeset(CHANGESET)?.releases).toEqual([
      { name: '@ghostvue/vue', type: 'patch' },
      { name: '@ghostvue/themes', type: 'patch' },
    ])
    expect(parseChangeset('No front matter')).toBeUndefined()
  })
})

describe('backport runs', () => {
  it('waits for the merge when labeled before it, then backports on close', async () => {
    const repo = setupRepository()
    cloneRunner(repo)
    const before = fakeGitHub({ labels: ['backport:0.2.x'], merged: false })
    const early = await runBackport({
      cwd: repo.runner,
      api: before.api,
      prNumber: 12,
      label: 'backport:0.2.x',
      runUrl: RUN_URL,
    })
    expect(early.skipped).toBe('not-merged')
    expect(before.created).toEqual([])
    expect(before.comments).toEqual([])

    const mergeSha = squashFix(repo.dev)
    const after = fakeGitHub({ labels: ['backport:0.2.x'], mergeSha })
    // The `closed` event passes no label and processes every backport label.
    const outcome = await runBackport({
      cwd: repo.runner,
      api: after.api,
      prNumber: 12,
      runUrl: RUN_URL,
    })
    expect(outcome.results.map((r) => r.status)).toEqual(['opened'])
    expect(after.created).toMatchObject([
      {
        head: 'backport/12-to-0.2.x',
        base: 'release/0.2.x',
        title: 'fix(vue): correct the value after a reset [backport 0.2.x]',
      },
    ])
    expect(after.created[0]?.body).toContain('Backport of #12')
    expect(after.created[0]?.body).toContain(`\`${CHANGESET_PATH}\``)
    expect(after.created[0]?.body).toContain(RUN_URL)
    expect(after.comments).toHaveLength(1)
    expect(after.comments[0]?.body).toContain(
      '`backport:0.2.x`: opened #100 against `release/0.2.x`.',
    )
  })

  it('keeps the original Changeset and excludes unrelated master work when labeled after merge', async () => {
    const repo = setupRepository()
    const mergeSha = squashFix(repo.dev)
    cloneRunner(repo)
    const releaseBefore = git(repo.origin, ['rev-parse', 'release/0.2.x'])
    const github = fakeGitHub({
      labels: ['backport:0.2.x', 'bug'],
      mergeSha,
    })
    const outcome = await runBackport({
      cwd: repo.runner,
      api: github.api,
      prNumber: 12,
      label: 'backport:0.2.x',
      runUrl: RUN_URL,
    })
    expect(outcome.results.map((r) => r.status)).toEqual(['opened'])

    const branch = 'backport/12-to-0.2.x'
    // Exactly one commit on top of the untouched release branch.
    expect(git(repo.origin, ['rev-parse', 'release/0.2.x'])).toBe(releaseBefore)
    expect(
      git(repo.origin, ['rev-list', '--count', `release/0.2.x..${branch}`]),
    ).toBe('1')
    expect(filesBetween(repo.origin, 'release/0.2.x', branch)).toEqual([
      CHANGESET_PATH,
      'src/value.ts',
      'tests/value.test.ts',
    ])
    // The Changeset was consumed on master since, but arrives as merged.
    expect(
      execFileSync('git', ['show', `${branch}:${CHANGESET_PATH}`], {
        cwd: repo.origin,
        encoding: 'utf8',
      }),
    ).toBe(CHANGESET)
    expect(git(repo.origin, ['log', '-1', '--format=%B', branch])).toContain(
      `(cherry picked from commit ${mergeSha})`,
    )
  })

  it('opens one pull request per labeled line', async () => {
    const repo = setupRepository()
    const mergeSha = squashFix(repo.dev)
    cloneRunner(repo)
    const github = fakeGitHub({
      labels: ['backport:0.2.x', 'backport:0.3.x'],
      mergeSha,
    })
    const outcome = await runBackport({
      cwd: repo.runner,
      api: github.api,
      prNumber: 12,
      runUrl: RUN_URL,
    })
    expect(outcome.results.map((r) => r.status)).toEqual(['opened', 'opened'])
    expect(github.created.map(({ head, base }) => [head, base])).toEqual([
      ['backport/12-to-0.2.x', 'release/0.2.x'],
      ['backport/12-to-0.3.x', 'release/0.3.x'],
    ])
    expect(remoteBranches(repo.origin)).toEqual(
      expect.arrayContaining(['backport/12-to-0.2.x', 'backport/12-to-0.3.x']),
    )
    // One report comment per run, naming both.
    expect(github.comments).toHaveLength(1)
    expect(github.comments[0]?.body).toContain('opened #100')
    expect(github.comments[0]?.body).toContain('opened #101')
  })

  it('reuses the existing backport on a repeated event', async () => {
    const repo = setupRepository()
    const mergeSha = squashFix(repo.dev)
    cloneRunner(repo)
    const github = fakeGitHub({ labels: ['backport:0.2.x'], mergeSha })
    const options = {
      cwd: repo.runner,
      api: github.api,
      prNumber: 12,
      label: 'backport:0.2.x',
      runUrl: RUN_URL,
    }
    await runBackport(options)
    const tip = git(repo.origin, ['rev-parse', 'backport/12-to-0.2.x'])

    const again = await runBackport(options)
    expect(again.results).toMatchObject([
      { status: 'reused', pull: { number: 100 } },
    ])
    expect(github.created).toHaveLength(1)
    // Nothing new to report, so no second comment.
    expect(github.comments).toHaveLength(1)
    expect(git(repo.origin, ['rev-parse', 'backport/12-to-0.2.x'])).toBe(tip)
  })

  it('opens the pull request from a branch an interrupted run already pushed', async () => {
    const repo = setupRepository()
    const mergeSha = squashFix(repo.dev)
    cloneRunner(repo)
    const first = fakeGitHub({ labels: ['backport:0.2.x'], mergeSha })
    first.api.createPull = () => Promise.reject(new Error('API outage'))
    const failed = await runBackport({
      cwd: repo.runner,
      api: first.api,
      prNumber: 12,
      runUrl: RUN_URL,
    })
    expect(failed.results).toMatchObject([
      { status: 'error', message: 'API outage' },
    ])
    const tip = git(repo.origin, ['rev-parse', 'backport/12-to-0.2.x'])

    const rerun = fakeGitHub({ labels: ['backport:0.2.x'], mergeSha })
    const outcome = await runBackport({
      cwd: repo.runner,
      api: rerun.api,
      prNumber: 12,
      runUrl: RUN_URL,
    })
    expect(outcome.results.map((r) => r.status)).toEqual(['opened'])
    expect(git(repo.origin, ['rev-parse', 'backport/12-to-0.2.x'])).toBe(tip)
  })

  it('reports a missing target branch while other lines proceed', async () => {
    const repo = setupRepository()
    const mergeSha = squashFix(repo.dev)
    cloneRunner(repo)
    const github = fakeGitHub({
      labels: ['backport:0.9.x', 'backport:0.2.x'],
      mergeSha,
    })
    const outcome = await runBackport({
      cwd: repo.runner,
      api: github.api,
      prNumber: 12,
      runUrl: RUN_URL,
    })
    expect(outcome.results).toMatchObject([
      { status: 'needs-attention', reasons: ['missing-branch'] },
      { status: 'opened' },
    ])
    expect(github.created.map(({ base }) => base)).toEqual(['release/0.2.x'])
    expect(remoteBranches(repo.origin)).not.toContain('backport/12-to-0.9.x')
    const body = github.comments[0]?.body ?? ''
    expect(body).toContain('`release/0.9.x` does not exist')
    expect(body).toContain(RUN_URL)
  })

  it('reports a missing patch Changeset and pushes nothing', async () => {
    const repo = setupRepository()
    const mergeSha = squashFix(repo.dev, {
      'src/value.ts': 'export const value = 2\n',
      'tests/value.test.ts': 'expect(value).toBe(2)\n',
    })
    cloneRunner(repo)
    const branchesBefore = remoteBranches(repo.origin)
    const github = fakeGitHub({ labels: ['backport:0.2.x'], mergeSha })
    const outcome = await runBackport({
      cwd: repo.runner,
      api: github.api,
      prNumber: 12,
      runUrl: RUN_URL,
    })
    expect(outcome.results).toMatchObject([
      { status: 'needs-attention', reasons: ['missing-changeset'] },
    ])
    expect(github.created).toEqual([])
    expect(remoteBranches(repo.origin)).toEqual(branchesBefore)
    expect(github.comments[0]?.body).toContain('adds no patch Changeset')
  })

  it('refuses a Changeset with a minor bump', async () => {
    const repo = setupRepository()
    const mergeSha = squashFix(repo.dev, {
      'src/value.ts': 'export const value = 2\n',
      [CHANGESET_PATH]: "---\n'@ghostvue/vue': minor\n---\n\nNew.\n",
    })
    cloneRunner(repo)
    const github = fakeGitHub({ labels: ['backport:0.2.x'], mergeSha })
    const outcome = await runBackport({
      cwd: repo.runner,
      api: github.api,
      prNumber: 12,
      runUrl: RUN_URL,
    })
    expect(outcome.results).toMatchObject([
      { status: 'needs-attention', reasons: ['not-patch'] },
    ])
    expect(github.created).toEqual([])
  })

  it('reports a conflicting cherry-pick without pushing or opening a pull request', async () => {
    const repo = setupRepository()
    // The maintenance line changed the same line differently.
    git(repo.dev, ['checkout', '--quiet', 'release/0.2.x'])
    commit(repo.dev, 'fix: line-specific value', {
      'src/value.ts': 'export const value = 10\n',
    })
    git(repo.dev, ['push', '--quiet', 'origin', 'release/0.2.x'])
    git(repo.dev, ['checkout', '--quiet', 'master'])
    const mergeSha = squashFix(repo.dev)
    cloneRunner(repo)
    const releaseBefore = git(repo.origin, ['rev-parse', 'release/0.2.x'])
    const branchesBefore = remoteBranches(repo.origin)

    const github = fakeGitHub({
      labels: ['backport:0.2.x', 'backport:0.3.x'],
      mergeSha,
    })
    const outcome = await runBackport({
      cwd: repo.runner,
      api: github.api,
      prNumber: 12,
      runUrl: RUN_URL,
    })
    expect(outcome.results).toMatchObject([
      { status: 'conflict', files: ['src/value.ts'] },
      { status: 'opened' },
    ])
    expect(github.created.map(({ base }) => base)).toEqual(['release/0.3.x'])
    expect(git(repo.origin, ['rev-parse', 'release/0.2.x'])).toBe(releaseBefore)
    expect(remoteBranches(repo.origin)).toEqual(
      [...branchesBefore, 'backport/12-to-0.3.x'].sort(),
    )
    const body = github.comments[0]?.body ?? ''
    expect(body).toContain('`release/0.2.x`')
    expect(body).toContain(mergeSha)
    expect(body).toContain('`src/value.ts`')
    expect(body).toContain(RUN_URL)
    expect(body).toContain(
      'git switch -c backport/12-to-0.2.x origin/release/0.2.x',
    )
    expect(body).toContain(`git cherry-pick -x ${mergeSha}`)
    // The runner's checkout is left clean for the next line.
    expect(git(repo.runner, ['status', '--porcelain'])).toBe('')
    expect(git(repo.runner, ['worktree', 'list']).split('\n')).toHaveLength(1)
  })

  it('reports a change that is already on the line', async () => {
    const repo = setupRepository()
    const mergeSha = squashFix(repo.dev)
    git(repo.dev, ['checkout', '--quiet', 'release/0.2.x'])
    git(repo.dev, ['cherry-pick', mergeSha])
    git(repo.dev, ['push', '--quiet', 'origin', 'release/0.2.x'])
    cloneRunner(repo)
    const github = fakeGitHub({ labels: ['backport:0.2.x'], mergeSha })
    const outcome = await runBackport({
      cwd: repo.runner,
      api: github.api,
      prNumber: 12,
      runUrl: RUN_URL,
    })
    expect(outcome.results.map((r) => r.status)).toEqual(['already-applied'])
    expect(github.created).toEqual([])
  })

  it('replays a merge commit against its first parent', async () => {
    const repo = setupRepository()
    git(repo.dev, ['checkout', '--quiet', '-b', 'fix-branch', 'master'])
    commit(repo.dev, 'fix the value', {
      'src/value.ts': 'export const value = 2\n',
      [CHANGESET_PATH]: CHANGESET,
    })
    git(repo.dev, ['checkout', '--quiet', 'master'])
    git(repo.dev, [
      'merge',
      '--quiet',
      '--no-ff',
      '-m',
      'Merge #12',
      'fix-branch',
    ])
    const mergeSha = git(repo.dev, ['rev-parse', 'HEAD'])
    git(repo.dev, ['push', '--quiet', 'origin', 'master'])
    cloneRunner(repo)
    const github = fakeGitHub({ labels: ['backport:0.2.x'], mergeSha })
    const outcome = await runBackport({
      cwd: repo.runner,
      api: github.api,
      prNumber: 12,
      runUrl: RUN_URL,
    })
    expect(outcome.results.map((r) => r.status)).toEqual(['opened'])
    expect(
      filesBetween(repo.origin, 'release/0.2.x', 'backport/12-to-0.2.x'),
    ).toEqual([CHANGESET_PATH, 'src/value.ts'])
  })

  it('replays every commit of a rebase merge', async () => {
    const repo = setupRepository()
    const first = commit(repo.dev, 'fix: correct the value', {
      'src/value.ts': 'export const value = 2\n',
    })
    const second = commit(repo.dev, 'test: cover the value', {
      'tests/value.test.ts': 'expect(value).toBe(2)\n',
      [CHANGESET_PATH]: CHANGESET,
    })
    git(repo.dev, ['push', '--quiet', 'origin', 'master'])
    cloneRunner(repo)
    const commits = [first, second].map((sha) => ({
      sha: `pr-${sha}`,
      commit: {
        message: git(repo.dev, ['log', '-1', '--format=%B', sha]),
        author: { date: git(repo.dev, ['log', '-1', '--format=%aI', sha]) },
      },
    }))
    const github = fakeGitHub({
      labels: ['backport:0.2.x'],
      mergeSha: second,
      commits,
    })
    const outcome = await runBackport({
      cwd: repo.runner,
      api: github.api,
      prNumber: 12,
      runUrl: RUN_URL,
    })
    expect(outcome.results[0]).toMatchObject({
      status: 'opened',
      source: { commits: [first, second] },
    })
    const branch = 'backport/12-to-0.2.x'
    expect(
      git(repo.origin, ['rev-list', '--count', `release/0.2.x..${branch}`]),
    ).toBe('2')
    expect(filesBetween(repo.origin, 'release/0.2.x', branch)).toEqual([
      CHANGESET_PATH,
      'src/value.ts',
      'tests/value.test.ts',
    ])
  })

  it('skips a rebase-merged commit the line already has and replays the rest', async () => {
    const repo = setupRepository()
    const first = commit(repo.dev, 'fix: correct the value', {
      'src/value.ts': 'export const value = 2\n',
    })
    const second = commit(repo.dev, 'test: cover the value', {
      'tests/value.test.ts': 'expect(value).toBe(2)\n',
      [CHANGESET_PATH]: CHANGESET,
    })
    git(repo.dev, ['push', '--quiet', 'origin', 'master'])
    // The line already carries an equivalent of the first commit only.
    git(repo.dev, ['checkout', '--quiet', 'release/0.2.x'])
    git(repo.dev, ['cherry-pick', first])
    git(repo.dev, ['push', '--quiet', 'origin', 'release/0.2.x'])
    cloneRunner(repo)
    const commits = [first, second].map((sha) => ({
      sha: `pr-${sha}`,
      commit: {
        message: git(repo.dev, ['log', '-1', '--format=%B', sha]),
        author: { date: git(repo.dev, ['log', '-1', '--format=%aI', sha]) },
      },
    }))
    const github = fakeGitHub({
      labels: ['backport:0.2.x'],
      mergeSha: second,
      commits,
    })
    const outcome = await runBackport({
      cwd: repo.runner,
      api: github.api,
      prNumber: 12,
      runUrl: RUN_URL,
    })
    expect(outcome.results.map((r) => r.status)).toEqual(['opened'])
    const branch = 'backport/12-to-0.2.x'
    expect(
      git(repo.origin, ['rev-list', '--count', `release/0.2.x..${branch}`]),
    ).toBe('1')
    expect(filesBetween(repo.origin, 'release/0.2.x', branch)).toEqual([
      CHANGESET_PATH,
      'tests/value.test.ts',
    ])
  })

  it('gives per-commit recovery steps when a rebase merge conflicts after a commit the line already has', async () => {
    const repo = setupRepository()
    const first = commit(repo.dev, 'fix: correct the value', {
      'src/value.ts': 'export const value = 2\n',
    })
    const second = commit(repo.dev, 'test: cover the value', {
      'tests/value.test.ts': 'expect(value).toBe(2)\n',
      [CHANGESET_PATH]: CHANGESET,
    })
    git(repo.dev, ['push', '--quiet', 'origin', 'master'])
    // The line has the first commit and its own version of the test file.
    git(repo.dev, ['checkout', '--quiet', 'release/0.2.x'])
    git(repo.dev, ['cherry-pick', first])
    commit(repo.dev, 'test: line-specific value test', {
      'tests/value.test.ts': 'expect(value).toBe(20)\n',
    })
    git(repo.dev, ['push', '--quiet', 'origin', 'release/0.2.x'])
    cloneRunner(repo)
    const commits = [first, second].map((sha) => ({
      sha: `pr-${sha}`,
      commit: {
        message: git(repo.dev, ['log', '-1', '--format=%B', sha]),
        author: { date: git(repo.dev, ['log', '-1', '--format=%aI', sha]) },
      },
    }))
    const github = fakeGitHub({
      labels: ['backport:0.2.x'],
      mergeSha: second,
      commits,
    })
    const outcome = await runBackport({
      cwd: repo.runner,
      api: github.api,
      prNumber: 12,
      runUrl: RUN_URL,
    })
    expect(outcome.results).toMatchObject([
      { status: 'conflict', files: ['tests/value.test.ts'] },
    ])
    const body = github.comments[0]?.body ?? ''
    // A range pick would stop at the redundant first commit with a clean
    // index, where `git cherry-pick --continue` cannot proceed.
    expect(body).not.toMatch(/git cherry-pick -x \S+\.\./)
    expect(body).not.toContain(`git cherry-pick -x ${first}`)
    expect(body).toContain(`git cherry-pick -x ${second}`)
    expect(body).toContain(`\`${first}\` is already on \`release/0.2.x\``)
    expect(body).toContain('git cherry-pick --skip')
  })

  it('ignores a label that was removed before the run and unrelated labels', async () => {
    const repo = setupRepository()
    const mergeSha = squashFix(repo.dev)
    cloneRunner(repo)
    const github = fakeGitHub({ labels: ['bug'], mergeSha })
    const outcome = await runBackport({
      cwd: repo.runner,
      api: github.api,
      prNumber: 12,
      label: 'backport:0.2.x',
      runUrl: RUN_URL,
    })
    expect(outcome.skipped).toBe('no-label')
    expect(github.comments).toEqual([])
  })

  it('reports a backport label that names no maintenance line', () => {
    const report = buildReport({
      pr: fakeGitHub({ labels: [] }).pull,
      runUrl: RUN_URL,
      results: [
        {
          label: 'backport:latest',
          parsed: undefined,
          source: { base: 'a^', commits: ['a'], mainline: false },
          status: 'invalid-label',
        },
      ],
    })
    expect(report).toContain('`backport:latest`: not a maintenance line label')
  })
})

describe('GitHub client', () => {
  it('finds backports in any state by head branch and opens pull requests', async () => {
    const calls: { url: string; init: RequestInit }[] = []
    const fetchImpl: typeof fetch = (url, init) => {
      calls.push({
        url: url instanceof Request ? url.url : url.toString(),
        init: init ?? {},
      })
      return Promise.resolve(new Response(JSON.stringify([]), { status: 200 }))
    }
    const api = createGitHubApi({
      token: 'secret',
      repository: 'acme/widgets',
      fetchImpl,
    })
    await api.findPullsByHead('backport/12-to-0.2.x')
    await api.createPull({
      head: 'backport/12-to-0.2.x',
      base: 'release/0.2.x',
      title: 't',
      body: 'b',
    })
    expect(calls[0]?.url).toBe(
      'https://api.github.com/repos/acme/widgets/pulls?state=all&per_page=100&head=acme%3Abackport%2F12-to-0.2.x',
    )
    expect(calls[0]?.init.headers).toMatchObject({
      Authorization: 'Bearer secret',
    })
    expect(calls[1]?.init.method).toBe('POST')
    const body = calls[1]?.init.body
    expect(typeof body).toBe('string')
    expect(JSON.parse(typeof body === 'string' ? body : '{}')).toMatchObject({
      head: 'backport/12-to-0.2.x',
      base: 'release/0.2.x',
    })
  })
})

describe('backport workflow', () => {
  const workflow = readFileSync(
    resolve(process.cwd(), '.github/workflows/backport.yml'),
    'utf8',
  )

  it('runs from the default branch on close, label, or dispatch', () => {
    expect(workflow).toMatch(
      /^ {2}pull_request_target:\n {4}branches: \[master\]\n {4}types: \[closed, labeled\]$/m,
    )
    expect(workflow).toMatch(/^ {2}workflow_dispatch:$/m)
    expect(workflow).toContain(
      "github.ref == format('refs/heads/{0}', github.event.repository.default_branch)",
    )
    expect(workflow).toContain('github.event.pull_request.merged')
  })

  it('keeps the token in the dependency-refresh environment and off pull request code', () => {
    expect(workflow).toMatch(/^permissions: \{\}$/m)
    expect(workflow).toMatch(/^ {4}environment: dependency-refresh$/m)
    expect(workflow).toContain(
      'ref: ${{ github.event.repository.default_branch }}',
    )
    expect(workflow).toContain('persist-credentials: false')
    expect(workflow).not.toMatch(/head\.(sha|ref)|refs\/pull\//)
    expect(workflow).not.toMatch(/pnpm|npm (?:ci|install)/)
    expect(
      workflow
        .match(/node [^\n]*/g)
        ?.every((run) => run.startsWith('node scripts/backport.mjs ')),
    ).toBe(true)
    // The secret value enters exactly one step through env.
    expect(
      workflow.match(/\$\{\{ secrets\.DEPENDENCY_REFRESH_TOKEN \}\}/g),
    ).toHaveLength(1)
  })

  it('never expands event fields inside run scripts', () => {
    const runLines = workflow
      .split(/\n(?= {6}- )/)
      .map((step) => /run: \|\n([\s\S]*)$/.exec(step)?.[1] ?? '')
      .join('\n')
    expect(runLines).not.toBe('')
    expect(runLines).not.toContain('${{')
  })
})
