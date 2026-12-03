#!/usr/bin/env node
/**
 * Opens backport pull requests for a merged `master` pull request labeled
 * `backport:X.Y.x`, one per label, against the existing `release/X.Y.x`
 * maintenance branch (docs/contributing/releases.md#backport-a-fix).
 *
 * For each selected line the script cherry-picks only the merged change with
 * `git cherry-pick -x` in a throwaway worktree, so the original patch
 * Changeset arrives with its path and contents unchanged and no other
 * `master` commit comes along. Each line then versions its own release in its
 * own release PR. Nothing is pushed for a line that conflicts, lacks its
 * branch, or has no patch Changeset; the original PR gets one report comment
 * per run with what needs attention, and other lines proceed independently.
 *
 * The result of a line is the bot-owned branch `backport/<pr>-to-X.Y.x` and its
 * pull request. A rerun or a reapplied label finds that pull request (open or
 * closed) and reuses it instead of opening another one.
 *
 * Security: .github/workflows/backport.yml runs this file from the default
 * branch with a token that can push and open pull requests. The script only
 * runs git; it never checks out or executes code from the pull request head,
 * and it disables git hooks for every command that writes.
 *
 * Usage: node scripts/backport.mjs --pr <number> [--label backport:X.Y.x]
 *
 * Without --label every `backport:` label on the pull request is processed
 * (the `closed` event and manual reruns). With it, only that line is (the
 * `labeled` event), so adding a second label does not repeat a report for the
 * first. Exits 1 when any line needs attention, so the linked run shows as
 * failed.
 */

import { spawnSync } from 'node:child_process'
import { appendFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const LABEL_PREFIX = 'backport:'
// No leading zeros, so one line has exactly one label spelling and branch.
const LABEL_PATTERN = /^backport:((?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.x)$/
const CHANGESET_BUMP = /^\s*(['"]?)([^'":\s][^'":]*)\1\s*:\s*(\w+)\s*$/

/**
 * Maps a `backport:X.Y.x` label to its maintenance line and branch, or
 * returns undefined when the label does not follow the convention.
 */
export function parseBackportLabel(name) {
  const match = LABEL_PATTERN.exec(name)
  if (!match) return undefined
  return { label: name, line: match[1], target: `release/${match[1]}` }
}

/** The bot-owned branch that holds one line's backport of one pull request. */
export function backportBranch(prNumber, line) {
  return `backport/${prNumber}-to-${line}`
}

/**
 * Reads the package bumps from a Changeset's front matter. Returns undefined
 * when the file has no front matter, which Changesets would also reject.
 */
export function parseChangeset(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text)
  if (!match) return undefined
  const releases = []
  for (const line of match[1].split(/\r?\n/)) {
    if (line.trim() === '') continue
    const bump = CHANGESET_BUMP.exec(line)
    if (!bump) return undefined
    releases.push({ name: bump[2].trim(), type: bump[3] })
  }
  return { releases }
}

function runGit(cwd, args, { allowFailure = false, auth } = {}) {
  // The auth header is passed per command and never written to .git/config,
  // so a later command in the job cannot reuse the token by accident.
  const prefix = auth
    ? ['-c', `http.${auth.serverUrl}/.extraheader=${auth.header}`]
    : []
  const result = spawnSync(
    'git',
    ['-c', 'core.hooksPath=/dev/null', ...prefix, ...args],
    { cwd, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
  )
  if (result.error) throw result.error
  if (result.status !== 0 && !allowFailure) {
    throw new Error(
      `git ${args.join(' ')} exited with ${result.status}: ${result.stderr.trim()}`,
    )
  }
  return result
}

function gitOutput(cwd, args, options) {
  return runGit(cwd, args, options).stdout.trim()
}

function lines(text) {
  return text.split('\n').filter((line) => line !== '')
}

/**
 * Finds the commits the merge put on the default branch and how to replay
 * them. GitHub reports one `merge_commit_sha` for every merge method:
 * - a merge commit has two parents and is replayed with `-m 1`;
 * - a squash merge is one ordinary commit;
 * - a rebase merge puts each pull request commit on the branch, ending at
 *   that sha. It is told apart from a squash of the same pull request by
 *   matching the first-parent history against the pull request's commits
 *   (author time and subject survive a rebase; a squash leaves one commit).
 */
export function resolveSource(cwd, mergeSha, prCommits) {
  const parents = gitOutput(cwd, ['rev-list', '--parents', '-n', '1', mergeSha])
    .split(' ')
    .slice(1)
  if (parents.length > 1) {
    return { base: parents[0], commits: [mergeSha], mainline: true }
  }
  const count = prCommits.length
  if (count > 1) {
    const history = lines(
      gitOutput(cwd, [
        'log',
        '--first-parent',
        `-n${count}`,
        '--format=%H%x09%at%x09%s',
        mergeSha,
      ]),
    )
      .map((line) => line.split('\t'))
      .reverse()
    const rebased =
      history.length === count &&
      history.every(([, time, subject], index) => {
        const commit = prCommits[index].commit
        return (
          Number(time) === Math.floor(Date.parse(commit.author.date) / 1000) &&
          subject === commit.message.split('\n')[0]
        )
      })
    if (rebased) {
      return {
        base: `${history[0][0]}^`,
        commits: history.map(([sha]) => sha),
        mainline: false,
      }
    }
  }
  return { base: `${mergeSha}^`, commits: [mergeSha], mainline: false }
}

/**
 * Lists the Changesets the merged change adds or edits, with their contents
 * at the merge. A backport needs at least one, and only patch bumps: a minor
 * or major change cannot ship from a maintenance line.
 */
export function findChangesets(cwd, source) {
  const tip = source.commits.at(-1)
  const paths = lines(
    gitOutput(cwd, [
      'diff',
      '--name-only',
      '--diff-filter=AM',
      source.base,
      tip,
      '--',
      '.changeset/*.md',
    ]),
  ).filter((path) => !/(^|\/)README\.md$/i.test(path))
  const changesets = paths.map((path) => {
    const { stdout: content } = runGit(cwd, ['show', `${tip}:${path}`])
    return { path, content, parsed: parseChangeset(content) }
  })
  let problem
  if (changesets.length === 0) problem = 'missing'
  else if (
    changesets.some(
      ({ parsed }) =>
        !parsed ||
        parsed.releases.length === 0 ||
        parsed.releases.some(({ type }) => type !== 'patch'),
    )
  ) {
    problem = 'not-patch'
  }
  return { changesets, problem }
}

function remoteBranchExists(cwd, remote, branch, auth) {
  const out = gitOutput(
    cwd,
    ['ls-remote', '--heads', remote, `refs/heads/${branch}`],
    { auth },
  )
  return out !== ''
}

function fetchBranch(cwd, remote, branch, auth) {
  runGit(
    cwd,
    [
      'fetch',
      '--no-tags',
      remote,
      `+refs/heads/${branch}:refs/remotes/${remote}/${branch}`,
    ],
    { auth },
  )
}

/**
 * Replays the source commits on the target in a disposable worktree. The
 * worktree is always removed, so a conflict leaves no state behind and the
 * target branch is only ever read.
 */
function cherryPick(cwd, { remote, target, source, changesets }) {
  const dir = mkdtempSync(join(tmpdir(), 'ghostvue-backport-'))
  const targetRef = `refs/remotes/${remote}/${target}`
  try {
    runGit(cwd, ['worktree', 'add', '--detach', dir, targetRef])
    // One commit at a time: git stops a range pick at a commit that is
    // empty on the target (the line already has an equivalent change) with
    // a clean index, which must not hide the commits after it. Such a
    // commit is skipped; the line is only "already applied" when every
    // commit was.
    const skipped = []
    for (const sha of source.commits) {
      const pick = source.mainline
        ? ['cherry-pick', '-x', '-m', '1', sha]
        : ['cherry-pick', '-x', sha]
      const result = runGit(dir, pick, { allowFailure: true })
      if (result.status === 0) continue
      const files = lines(
        gitOutput(dir, ['diff', '--name-only', '--diff-filter=U']),
      )
      if (files.length > 0) return { status: 'conflict', files, skipped }
      const staged = runGit(dir, ['diff', '--cached', '--quiet'], {
        allowFailure: true,
      })
      if (staged.status !== 0) {
        throw new Error(`git cherry-pick failed: ${result.stderr.trim()}`)
      }
      runGit(dir, ['cherry-pick', '--skip'])
      skipped.push(sha)
    }
    if (skipped.length === source.commits.length)
      return { status: 'already-applied' }
    const picked = Number(
      gitOutput(dir, ['rev-list', '--count', `${targetRef}..HEAD`]),
    )
    if (picked !== source.commits.length - skipped.length) {
      throw new Error(
        `Expected ${source.commits.length - skipped.length} backported commit(s) on ${target}, found ${picked}`,
      )
    }
    // The Changeset must reach the line exactly as it was merged: its path
    // and bump types drive this line's own version PR.
    for (const { path, content } of changesets) {
      const shown = runGit(dir, ['show', `HEAD:${path}`], {
        allowFailure: true,
      })
      if (shown.status !== 0 || shown.stdout !== content) {
        throw new Error(`${path} changed during the cherry-pick`)
      }
    }
    return { status: 'picked', head: gitOutput(dir, ['rev-parse', 'HEAD']) }
  } finally {
    runGit(cwd, ['worktree', 'remove', '--force', dir], { allowFailure: true })
    rmSync(dir, { recursive: true, force: true })
  }
}

/** Builds the backport pull request description. */
export function buildPullBody({ pr, parsed, source, changesets, runUrl }) {
  const commits = source.commits.map((sha) => `\`${sha}\``).join(', ')
  return [
    `Backport of #${pr.number} to \`${parsed.target}\`.`,
    '',
    `Cherry-picked ${commits}${source.mainline ? ' (merge commit, mainline 1)' : ''} with \`git cherry-pick -x\`. The patch Changeset is copied unchanged, so this line versions it in its own release PR:`,
    '',
    ...changesets.map(({ path }) => `- \`${path}\``),
    '',
    `Opened by the [backport workflow run](${runUrl}) for the \`${parsed.label}\` label. This pull request needs the normal CI checks and review on \`${parsed.target}\`. Merging it and publishing a patch are separate maintainer decisions.`,
    '',
  ].join('\n')
}

/**
 * Recovery commands that match the automatic replay: one pick per commit,
 * leaving out commits the run found already on the line. A range pick would
 * stop at such a commit with a clean index, where `--continue` cannot go on.
 */
function manualSteps({ pr, parsed, source, skipped = [] }) {
  const branch = backportBranch(pr.number, parsed.line)
  const picks = source.commits
    .filter((sha) => !skipped.includes(sha))
    .map((sha) =>
      source.mainline
        ? `git cherry-pick -x -m 1 ${sha}`
        : `git cherry-pick -x ${sha}`,
    )
  return [
    '```bash',
    'git fetch origin',
    `git switch -c ${branch} origin/${parsed.target}`,
    '# Run each pick in order. When one stops on a conflict, resolve it,',
    '# keep the Changeset unchanged, and run `git cherry-pick --continue`.',
    '# When git reports a pick is empty, the line already has that commit:',
    '# run `git cherry-pick --skip`.',
    ...picks,
    `git push -u origin ${branch}`,
    '```',
  ]
}

/**
 * Builds the one comment a run leaves on the original pull request: new
 * backports and every line that needs attention. Lines that only reused an
 * earlier result are mentioned when there is something else to report.
 */
export function buildReport({ pr, results, runUrl }) {
  const out = [`**Backport** ([workflow run](${runUrl}))`, '']
  let conflict
  for (const result of results) {
    const { parsed } = result
    const label = `\`${result.label}\``
    switch (result.status) {
      case 'opened':
        out.push(
          `- ${label}: opened #${result.pull.number} against \`${parsed.target}\`.`,
        )
        break
      case 'reused':
        out.push(
          `- ${label}: #${result.pull.number} already backports this to \`${parsed.target}\`.`,
        )
        break
      case 'invalid-label':
        out.push(
          `- ${label}: not a maintenance line label. Use \`backport:X.Y.x\` for \`release/X.Y.x\`.`,
        )
        break
      case 'needs-attention':
        for (const reason of result.reasons) {
          if (reason === 'missing-branch') {
            out.push(
              `- ${label}: \`${parsed.target}\` does not exist. Cut it from \`v${parsed.line.replace(/x$/, '0')}\` with the maintenance runbook, then rerun the backport.`,
            )
          } else if (reason === 'missing-changeset') {
            out.push(
              `- ${label}: the merged change adds no patch Changeset under \`.changeset/\`. A maintenance line ships only patch Changesets. If the fix still belongs on the line, backport it by hand and add a patch Changeset in that pull request.`,
            )
          } else if (reason === 'not-patch') {
            out.push(
              `- ${label}: ${result.changesets.map(({ path }) => `\`${path}\``).join(', ')} must contain only patch bumps to ship from \`${parsed.target}\`.`,
            )
          }
        }
        break
      case 'already-applied':
        out.push(
          `- ${label}: \`${parsed.target}\` already contains this change; nothing was pushed.`,
        )
        break
      case 'conflict':
        conflict ??= result
        out.push(
          `- ${label}: cherry-picking ${result.source.commits.map((sha) => `\`${sha}\``).join(', ')} onto \`${parsed.target}\` conflicts in:`,
          ...result.files.map((file) => `  - \`${file}\``),
          ...result.skipped.map(
            (sha) =>
              `  \`${sha}\` is already on \`${parsed.target}\` and was skipped.`,
          ),
          `  Nothing was pushed and \`${parsed.target}\` is unchanged.`,
        )
        break
      default:
        out.push(`- ${label}: failed: ${result.message}`)
    }
  }
  if (conflict) {
    out.push(
      '',
      `To finish a conflicting backport by hand (shown for \`${conflict.label}\`), then open a pull request against the release branch. A rerun reuses it.`,
      '',
      ...manualSteps({
        pr,
        parsed: conflict.parsed,
        source: conflict.source,
        skipped: conflict.skipped,
      }),
    )
  }
  return `${out.join('\n')}\n`
}

/** Statuses that need a maintainer; any of them fails the run. */
export function needsAttention(result) {
  return !['opened', 'reused'].includes(result.status)
}

async function backportLine({
  cwd,
  api,
  remote,
  auth,
  pr,
  parsed,
  source,
  changesetCheck,
  runUrl,
}) {
  const branch = backportBranch(pr.number, parsed.line)
  const existing = await api.findPullsByHead(branch)
  if (existing.length > 0) return { status: 'reused', pull: existing[0] }

  const reasons = []
  if (!remoteBranchExists(cwd, remote, parsed.target, auth))
    reasons.push('missing-branch')
  if (changesetCheck.problem === 'missing') reasons.push('missing-changeset')
  if (changesetCheck.problem === 'not-patch') reasons.push('not-patch')
  if (reasons.length > 0) {
    return {
      status: 'needs-attention',
      reasons,
      changesets: changesetCheck.changesets,
    }
  }

  // A previous run can push the branch and then fail to open the pull
  // request. The branch is deterministic for this pull request and line, so
  // open the pull request from it instead of rewriting it.
  if (!remoteBranchExists(cwd, remote, branch, auth)) {
    fetchBranch(cwd, remote, parsed.target, auth)
    const picked = cherryPick(cwd, {
      remote,
      target: parsed.target,
      source,
      changesets: changesetCheck.changesets,
    })
    if (picked.status !== 'picked') return { ...picked, source }
    // Never --force: if the branch appeared since the check above, another
    // run or a maintainer owns it, and the push should fail.
    runGit(
      cwd,
      ['push', '--no-verify', remote, `${picked.head}:refs/heads/${branch}`],
      {
        auth,
      },
    )
  }
  const pull = await api.createPull({
    head: branch,
    base: parsed.target,
    title: `${pr.title} [backport ${parsed.line}]`,
    body: buildPullBody({
      pr,
      parsed,
      source,
      changesets: changesetCheck.changesets,
      runUrl,
    }),
  })
  return { status: 'opened', pull }
}

/**
 * Backports one pull request. `api` is the GitHub client (see
 * createGitHubApi); tests pass an in-memory fake. `cwd` is a clone whose
 * `remote` is the repository the pull request belongs to.
 *
 * Returns `skipped` without touching git or GitHub when there is nothing to
 * do yet, for example a label applied before the merge: the `closed` event
 * runs the backport once the pull request merges.
 */
export async function runBackport({
  cwd,
  api,
  prNumber,
  label,
  runUrl,
  remote = 'origin',
  auth,
}) {
  const pr = await api.getPull(prNumber)
  const applied = pr.labels.map(({ name }) => name)
  const selected = (label ? [label] : applied).filter(
    (name) => name.startsWith(LABEL_PREFIX) && applied.includes(name),
  )
  if (!pr.merged || !pr.merge_commit_sha)
    return { pr, skipped: 'not-merged', results: [] }
  const defaultBranch = pr.base.repo.default_branch
  if (pr.base.ref !== defaultBranch)
    return { pr, skipped: 'not-default-branch', results: [] }
  if (selected.length === 0) return { pr, skipped: 'no-label', results: [] }

  fetchBranch(cwd, remote, defaultBranch, auth)
  const source = resolveSource(
    cwd,
    pr.merge_commit_sha,
    await api.listPullCommits(pr.number),
  )
  const changesetCheck = findChangesets(cwd, source)

  const results = []
  for (const name of selected) {
    const parsed = parseBackportLabel(name)
    let result
    if (!parsed) result = { status: 'invalid-label' }
    else {
      // One line failing must not stop the others.
      try {
        result = await backportLine({
          cwd,
          api,
          remote,
          auth,
          pr,
          parsed,
          source,
          changesetCheck,
          runUrl,
        })
      } catch (error) {
        result = {
          status: 'error',
          message: error instanceof Error ? error.message : String(error),
        }
      }
    }
    results.push({ label: name, parsed, source, ...result })
  }

  let comment
  if (results.some((result) => result.status !== 'reused')) {
    comment = await api.createComment(
      pr.number,
      buildReport({ pr, results, runUrl }),
    )
  }
  return { pr, results, comment }
}

/**
 * GitHub REST client for runBackport. Every call uses `token`, which must be
 * able to push and open pull requests (a pull request opened with
 * GITHUB_TOKEN would not start CI).
 */
export function createGitHubApi({
  token,
  repository,
  apiUrl = 'https://api.github.com',
  fetchImpl = globalThis.fetch,
}) {
  const [owner] = repository.split('/')
  async function request(method, path, body) {
    const response = await fetchImpl(`${apiUrl}/repos/${repository}${path}`, {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    if (!response.ok) {
      throw new Error(
        `GitHub ${method} ${path} failed with ${response.status}: ${await response.text()}`,
      )
    }
    return response.json()
  }
  return {
    getPull: (number) => request('GET', `/pulls/${number}`),
    async listPullCommits(number) {
      const commits = []
      for (let page = 1; ; page += 1) {
        const batch = await request(
          'GET',
          `/pulls/${number}/commits?per_page=100&page=${page}`,
        )
        commits.push(...batch)
        if (batch.length < 100) return commits
      }
    },
    findPullsByHead: (branch) =>
      request(
        'GET',
        `/pulls?state=all&per_page=100&head=${encodeURIComponent(`${owner}:${branch}`)}`,
      ),
    createPull: ({ head, base, title, body }) =>
      request('POST', '/pulls', {
        head,
        base,
        title,
        body,
        maintainer_can_modify: true,
      }),
    createComment: (number, body) =>
      request('POST', `/issues/${number}/comments`, { body }),
  }
}

function option(argv, name) {
  const index = argv.indexOf(name)
  return index === -1 ? undefined : argv[index + 1]
}

async function main(argv) {
  const prNumber = Number(option(argv, '--pr'))
  const label = option(argv, '--label') || undefined
  if (!Number.isInteger(prNumber) || prNumber <= 0) {
    throw new Error(
      'Usage: backport.mjs --pr <number> [--label backport:X.Y.x]',
    )
  }
  const token = process.env.DEPENDENCY_REFRESH_TOKEN
  const repository = process.env.GITHUB_REPOSITORY
  if (!token || !repository) {
    throw new Error(
      'DEPENDENCY_REFRESH_TOKEN and GITHUB_REPOSITORY are required',
    )
  }
  const serverUrl = process.env.GITHUB_SERVER_URL ?? 'https://github.com'
  const header = `AUTHORIZATION: basic ${Buffer.from(`x-access-token:${token}`).toString('base64')}`
  // Runners mask the secret but not its base64 form.
  if (process.env.GITHUB_ACTIONS === 'true') {
    console.log(`::add-mask::${header.slice('AUTHORIZATION: basic '.length)}`)
  }
  const runUrl =
    process.env.RUN_URL ??
    `${serverUrl}/${repository}/actions/runs/${process.env.GITHUB_RUN_ID ?? ''}`
  const outcome = await runBackport({
    cwd: process.cwd(),
    api: createGitHubApi({
      token,
      repository,
      apiUrl: process.env.GITHUB_API_URL,
    }),
    prNumber,
    label,
    runUrl,
    auth: { serverUrl, header },
  })
  const summary = outcome.skipped
    ? `Nothing to backport for #${prNumber} (${outcome.skipped}).\n`
    : outcome.results
        .map(
          (result) =>
            `- \`${result.label}\`: ${result.status}${result.pull ? ` #${result.pull.number}` : ''}`,
        )
        .join('\n') + '\n'
  console.log(summary)
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary)
  if (outcome.results.some(needsAttention)) process.exitCode = 1
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2))
}
