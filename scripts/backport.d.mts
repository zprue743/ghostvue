export interface BackportLine {
  label: string
  /** `X.Y.x` */
  line: string
  /** `release/X.Y.x` */
  target: string
}

export interface PullRequest {
  number: number
  title: string
  merged: boolean
  merge_commit_sha: string | null
  labels: { name: string }[]
  base: { ref: string; repo: { default_branch: string } }
}

export interface PullCommit {
  sha: string
  commit: { message: string; author: { date: string } }
}

export interface PullSummary {
  number: number
  html_url?: string
}

export interface BackportApi {
  getPull(number: number): Promise<PullRequest>
  listPullCommits(number: number): Promise<PullCommit[]>
  /** Pull requests in any state whose head is `branch` in this repository. */
  findPullsByHead(branch: string): Promise<PullSummary[]>
  createPull(input: {
    head: string
    base: string
    title: string
    body: string
  }): Promise<PullSummary>
  createComment(number: number, body: string): Promise<{ id: number }>
}

export interface BackportSource {
  /** The commit the replayed range starts after. */
  base: string
  commits: string[]
  /** True for a merge commit, replayed with `-m 1`. */
  mainline: boolean
}

export interface ChangesetFile {
  path: string
  content: string
  parsed: { releases: { name: string; type: string }[] } | undefined
}

export type BackportStatus =
  | 'opened'
  | 'reused'
  | 'invalid-label'
  | 'needs-attention'
  | 'already-applied'
  | 'conflict'
  | 'error'

export interface BackportResult {
  label: string
  parsed: BackportLine | undefined
  source: BackportSource
  status: BackportStatus
  pull?: PullSummary
  reasons?: ('missing-branch' | 'missing-changeset' | 'not-patch')[]
  changesets?: ChangesetFile[]
  files?: string[]
  /** For a conflict: source commits already on the line, skipped. */
  skipped?: string[]
  message?: string
}

export interface BackportOutcome {
  pr: PullRequest
  skipped?: 'not-merged' | 'not-default-branch' | 'no-label'
  results: BackportResult[]
  comment?: { id: number }
}

export function parseBackportLabel(name: string): BackportLine | undefined

export function backportBranch(prNumber: number, line: string): string

export function parseChangeset(
  text: string,
): { releases: { name: string; type: string }[] } | undefined

export function resolveSource(
  cwd: string,
  mergeSha: string,
  prCommits: PullCommit[],
): BackportSource

export function findChangesets(
  cwd: string,
  source: BackportSource,
): { changesets: ChangesetFile[]; problem?: 'missing' | 'not-patch' }

export function buildPullBody(input: {
  pr: PullRequest
  parsed: BackportLine
  source: BackportSource
  changesets: ChangesetFile[]
  runUrl: string
}): string

export function buildReport(input: {
  pr: PullRequest
  results: BackportResult[]
  runUrl: string
}): string

export function needsAttention(result: BackportResult): boolean

export function runBackport(options: {
  cwd: string
  api: BackportApi
  prNumber: number
  label?: string
  runUrl: string
  remote?: string
  auth?: { serverUrl: string; header: string }
}): Promise<BackportOutcome>

export function createGitHubApi(options: {
  token: string
  repository: string
  apiUrl?: string
  fetchImpl?: typeof fetch
}): BackportApi
