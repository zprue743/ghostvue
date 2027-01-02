# CI and dependency updates

CI runs from `.github/workflows/`. These rules apply to every workflow in that
directory, including future release or publish workflows. They are enforced by
`tests/integration/ci-workflow-policy.test.ts`.

## Pinned actions

Every `uses:` reference is pinned to a full 40-character commit SHA with the
exact release in a trailing comment:

```yaml
- uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0
```

Tags such as `@v4` can be moved by whoever controls the action repository; a
commit SHA cannot. When adding or bumping an action by hand:

1. Resolve the SHA from the upstream repository, for example
   `git ls-remote --tags https://github.com/actions/checkout 'refs/tags/v4*'`.
   For an annotated tag, use the peeled `^{}` commit, not the tag object.
2. Use the exact release the major tag points to (`v4` → `v4.4.0`), and write
   that release in the comment.
3. Use one SHA per action repository across all workflows. CodeQL `init` and
   `analyze` must come from the same `github/codeql-action` release.

Never copy a SHA from a blog post or another repository without checking it
against upstream.

Container images are pinned by exact tag. The Playwright image tag must match
`@playwright/test` in `package.json`; it also provides the browsers (Chromium,
Firefox, and WebKit with their system libraries). On Playwright 1.65.1,
`browser-cross` installs Firefox revision 1575 for the
[upstream accessibility fix](https://github.com/microsoft/playwright/pull/43982).
The version-specific pnpm patch selects the same browser for local
`pnpm exec playwright install firefox`. Remove the patch and CI install step
when the pinned image includes the fix. The `browser-shard` matrix (4 Chromium shards) runs the
Chromium projects. The `browser-cross` matrix runs `firefox-e2e` and
`webkit-e2e` in one job each, from the same image; see the
[cross-browser matrix](../standards/testing.md#cross-browser-functional-matrix).

## Token permissions

The default `GITHUB_TOKEN` is read-only (`contents: read`, or `{}` at workflow
level). Grant extra scopes per job, only where needed, with a comment explaining
why. Keep write scopes off jobs that run pull-request code; the exception is
CodeQL's `security-events: write`, which only uploads scan results. GitHub
downgrades the token to read-only for pull requests from forks.
A future release workflow follows the same rules: pinned SHAs, job-level
scopes such as `id-token: write` for provenance only on the publish job, and no
publish steps triggered by untrusted events. See [releases](./releases.md).

## Install scripts

`pnpm install --frozen-lockfile` runs with dependency install scripts blocked
except those listed under `allowBuilds` in `pnpm-workspace.yaml`. Adding an entry
needs the review described in the [dependency policy](../standards/dependencies.md).

## Node versions

`engines.node` is `>=22`. The `verify-static`, `verify-unit` (with coverage),
`verify-integration`, `verify-scaffold`, `verify-build`, `bundle-size`, `build-browser-hosts`, `nuxt-fixture`, `browser-shard`, and
`browser-cross` jobs run on Node 22. Node 24 compatibility is exercised without
duplicate coverage instrumentation by `verify-unit-node24` on pushes to `master`,
merge groups, weekly scheduled runs, and pull requests that change Node/tooling
configuration (`package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`,
`vitest.config.ts`, or `.github/workflows/ci.yml`). Raising the `engines` floor
needs its own reviewed change.

## Guarded paths

The `Guarded paths` workflow fails a pull request that changes the files other
checks depend on, until the PR carries an approval label for each tier it
touches. The path list and labels live in
`scripts/lib/guarded-paths-check.js`.

| Tier          | Paths                                                                                                                                  | Accepted label                                        |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Maintainer    | `.github/`, `AGENTS.md`, `CLAUDE.md`, `docs/agents/`, the component gate, and the scripts that implement checks, release and baselines | `guarded-change-approved`                             |
| Second review | `scripts/bundle-size-budgets/` and Playwright snapshot directories                                                                     | `second-review-approved` or `guarded-change-approved` |

Only a maintainer applies `guarded-change-approved`. A reviewer other than the
PR's author applies `second-review-approved` after checking the posted budget
report or screenshots. The label stays on later pushes, so re-check the diff
before merging if guarded files changed after approval.

A PR that changes `.github/workflows/**` must also be up to date with its base
branch: the check fails while the PR head is missing any base branch commit
and asks the author to update the branch. Workflow files are checked together
(for example, one pinned version per action across workflows), so a workflow
change that passed CI on an old merge base can still break the base branch
once merged. The approval label does not waive this, and because the check
re-runs when a label is added, approving a stale workflow PR re-checks it
against the current base branch. Other PRs are not held to this, whatever
their merge base. The check does not re-run on its own when the base branch
moves, so update the branch again if the base branch changed after approval.

A helper module that a maintainer-tier script imports, directly or through
another helper, is in the maintainer tier too, along with its `.d.ts`.

The workflow runs on `pull_request_target`: GitHub takes the workflow file and
the checked-out scripts from the base branch, and the job reads the PR's
changed files and labels from the API without checking out PR code. A PR is
therefore judged by the rules already merged, and can't edit the step that
judges it. The repository's Actions policy must allow `pull_request_target`
for `.github/workflows/guarded-paths.yml`.

## Runs on master

A new commit on a pull request cancels that pull request's running checks. On
`master` a running check always finishes. Pushes that arrive meanwhile wait, and
only the newest one is kept, so when merges come quickly some commits have no
run of their own. The next run covers them, because every push runs the full
suite whatever it changed. The one exception is `verify-scaffold`, which looks
at the files in that push only: it also runs on the pull request that changes
the scaffolding and every week.

When a `master` run fails, check the commits since the last completed run, not
only the one it ran on.

## Path-scoped checks and caching

The `changes` job classifies pull request diffs via
`scripts/ci-changed-paths.mjs`:

- Prose-only docs (`docs/**/*.md` without live Vue/VitePress blocks or
  `<!-- @generated docs-api:… -->` tables), `AGENTS.md`, and `CLAUDE.md` PRs
  set `skip_heavy=true` while keeping required `verify` and `browser` checks
  green. Pages with generated API tables still run `verify-static`, whose
  `pnpm docs:api` step checks those tables. Component spec frontmatter
  (`docs/components/*-spec.md`) is copied into generated manifests, so
  `docs-check` also runs `pnpm specs:check` and `pnpm manifests`. A spec edit
  that needs `pnpm manifests:write` fails there.
- On that skip path the `docs-check` job runs the Vitest files that read docs
  pages and that a prose edit can break, and `verify` fails unless it passes.
  The job installs dependencies and runs the tests without building packages;
  the tests themselves take about 6 seconds. The list is `docsCheckTestFiles`
  in `scripts/ci-heavy-integration-tests.mjs`: `docs-english-copy`,
  `component-specs`, `ghost-codes-docs`, `docs-hosting`, `docs-links` (dead
  links, which otherwise fail in the site build), `llms-txt` and
  `token-pipeline` (the generated token catalog). The job also checks the
  formatting of `docs/`, `AGENTS.md` and `CLAUDE.md`. On every other run
  `verify-unit` and `verify-static` cover these and `docs-check` is skipped. When a
  new test reads docs pages and needs no build, add it to that list so
  docs-only PRs run it too. To run the check locally:

  ```bash
  pnpm exec vitest run $(node scripts/vitest-ci-args.mjs docs-check)
  ```

- Docs and showcase PRs (`e2e_scope=docs`) scope `browser-shard` to
  `docs-*.spec.ts`, `examples*.spec.ts`, and any other spec that opens a docs
  page (it uses the `docsUrl` fixture or serves `apps/docs/.vitepress/dist`),
  and skip unrelated `nuxt-fixture` and `verify-unit-node24` jobs
  (`verify-static` still runs `pnpm keyboard-evidence` in list mode). Edits to
  Markdown pages and docs baselines also skip `browser-cross`. Changes to
  `apps/docs/` or to a docs or example spec run it, because some of those
  specs are tagged `@cross-browser`.
- `run_browser=false` skips only the browser jobs. It applies when every changed
  file is a Vitest file (`*.test.ts` in `tests/integration/` or
  `packages/*/src/`), a prose page as above, or a component manifest in which
  only the approval record (`spec.status` and `spec.evidence`) differs. All
  other jobs run, and `verify` still requires a passing test in every Vitest
  file. Anything else in the diff, including a helper in `tests/` or a deleted or
  moved test, runs the browser jobs as before.
- A change under `examples/` runs the full browser suite in every engine.
  About a hundred component specs mount examples in the playground, so the
  docs scope would skip the specs that check the edited example.
- `verify-unit` starts the files listed in `tests/slow-first-sequencer.ts` before
  all others. CI has no earlier timings, so Vitest starts large files first, and
  a small file that takes long would start last and hold up the whole job. Add a
  small test file there when it takes about 15 seconds or more in CI. The
  `dom` project starts last; see
  [local Vitest runs](../standards/testing.md#local-vitest-runs).
- Every test file starts with an empty module graph, so what it imports is
  loaded again for that file. `tests/direct-entry-imports.ts` makes a named
  import from `@ghostvue/vue` or `@ghostvue/themes`, or from their `src/index`,
  load only the files behind those names. `import * as` loads every component,
  so use it only in a test that looks at all of them. Start a test that needs no
  DOM with `/** @vitest-environment node */`, which saves starting jsdom.
- `tests/integration/new-component.test.ts` scaffolds a default component and a
  `--headless-only` component into one copy of the repository. By default it
  runs targeted verification over the files both scaffolds touch; CI runs it
  that way in `verify-integration`. Setting `RUN_FULL_SCAFFOLD_VERIFY=1`
  instead runs one full nested `pnpm verify` over that copy, one stage at a
  time, and prints each stage's duration, so a failure or timeout names the
  stage. CI runs this full check in its own `verify-scaffold` job (45-minute
  timeout) on scaffolding changes and the weekly `CI` schedule, so a slow
  nested stage cannot time out `verify-integration`. `verify` requires
  `verify-scaffold` to pass when it runs and accepts it as skipped otherwise.
  To run the full check locally:

  ```bash
  RUN_FULL_SCAFFOLD_VERIFY=1 pnpm exec vitest run tests/integration/new-component.test.ts
  ```

  On 4 CPUs it takes about 21 minutes and peaks at about 7 GB of memory, most
  of it the two ESLint workers in the nested `pnpm lint`. On 2 CPUs ESLint uses
  one process and the peak is about 5 GB, but the run can exceed the test's
  31-minute deadline for the nested verify; the stage log then shows which
  stage ran out of time. The nested `pnpm lint` runs typed ESLint rules over the
  whole copy, which needs more than Node's default heap limit of about 2 GB on
  a 7 GB machine. The test raises the heap limit to 6 GB for the commands it
  runs in the copy only, unless `NODE_OPTIONS` already sets a higher limit.
  Without the variable, the test takes about 4 minutes.

- `verify-static` caches `.prettiercache` (`static-prettier-cache`). It and
  `build-browser-hosts` set `GHOSTVUE_REGISTRIES_READY=1` after `pnpm install` (`prepare`) runs
  `registries:write` so `pretypecheck` and `prebuild` hooks skip redundant
  rewrites while `pnpm registries` verification still executes.
- The type checks in `verify:static` use 2 to 4 GB each, and a runner has 16 GB.
  So `pnpm typecheck` checks two packages at a time and `static:root` runs its
  two checks one after the other, which keeps the peak near 11 GB. Adding another
  parallel `static:` script or raising `--workspace-concurrency` can get the job
  killed for lack of memory.

`tests/integration/ci-required-checks.test.ts` maps each kind of protected
input to the jobs that check it. For each one it classifies a sample diff,
evaluates the job conditions in `ci.yml`, and runs the shell of the `verify` and
`browser` jobs to show that a failed, cancelled, or skipped owner fails the
required check. Add a row there when you add a check or a path rule.

`verify` and `browser` also run `scripts/check-test-report.mjs` on the merged
reports, and `docs-check` runs it on its own. It fails when a test file the run
selected has no passing test. Without it, a file that moved out of the test
globs or skipped every test would leave its job green.

The `build-browser-hosts` job builds the playground and docs, checks the built
site links, and uploads one artifact for every browser runner. It starts alongside
`verify-build`, which builds the packages and runs the export, packed-consumer,
packed-theme, agent guide, and MCP asset checks, and `bundle-size`, which builds
the packages and checks the size limits. All three jobs must pass for `verify`
to succeed on heavy runs. The `browser` check waits for the hosts and
the selected browser jobs.

When a pull request exceeds a size limit, the browser jobs do not start, and
both `verify` and `browser` fail. The size report is still posted. Fix the size or
raise the limit first, see [performance](../standards/performance.md). To see
browser results before that, run the specs locally with `pnpm test:e2e`. A
`bundle-size` job that fails without measuring, for example because the build
broke, does not stop the browser jobs, and neither does any failure on `master`.

## Docs deployment

The `ghost-vue-docs` project serves `ghostvue.dev` on Vercel. GitHub Actions builds
the docs from the exact verified npm release commit on `master` and uploads a
prebuilt deployment. The staged deployment must pass clean URL, redirect, and
`llms.txt` checks before the workflow moves the production domains. It promotes
through the Vercel REST API rather than `vercel promote`, and the job passes only
once `ghostvue.dev` serves the promoted deployment. Maintenance
releases and [release candidates](./releases.md#release-candidates) use their own
npm tags and leave the main docs site on `latest`.

In GitHub Actions, use **Deploy GhostVue docs → Run workflow** on `master`.

- `verify` stages the docs for npm `latest` and checks them without assigning
  the production domains.
- `publish-latest` publishes the docs for npm `latest`, including after a failed
  release deployment.
- `publish-master` publishes the selected `master` commit. Use it for a docs-only
  correction or when you explicitly want the site to show unreleased work, not
  while `master` holds a release candidate.

The workflow reads `VERCEL_TOKEN` from the `docs-production` environment, which
allows deployments from `master`. The release workflow names `VERCEL_TOKEN` in
its reusable workflow call so the deploy job can resolve the environment secret.
After the first `verify` run passes, set the Vercel project's Ignored Build Step
to `exit 0` and set the repository Actions variable `VERCEL_DOCS_RELEASE_DEPLOY`
to `true` to enable release publishing.

The docs build loads Vercel Web Analytics when `VERCEL_ENV=production`.
Enable Web Analytics on that project before deploying. After deployment, visit
a docs page and follow an internal link. Check for one `/_vercel/insights/view`
request per page and confirm both paths appear in the Analytics dashboard.
See the [Vercel Web Analytics quickstart](https://vercel.com/docs/analytics/quickstart).

## Browser shard balancing

Playwright's `--shard` splits tests by count, but the cheap `chromium`
screenshot tests and the heavy docs and example specs cost very different
amounts, so equal counts left one shard doing most of the work. Each
`browser-shard` job instead runs `scripts/e2e-shard-plan.mjs`, which lists the
selected tests, groups them into project/spec-file units, costs each unit from
the mean per-test durations in `scripts/e2e-shard-timings.json`, and packs the
units onto the four shards heaviest first. The job then runs its share with
`playwright test --test-list`. Every job computes the same plan, so the shards
never overlap or drop a test. A spec file missing from the timing table is
costed at its project's median, so new specs only make the balance slightly
worse until the table is refreshed.

After each full run, the `browser` job compares the table with the measured
times and adds a **Chromium shard balance** section to the run summary: planned
and measured test time per shard, the specs without a recorded timing, and
their share of the measured time. It never fails the run.

Refresh the table when that step warns, which it does when the slowest and
fastest shard differ by more than 40%, or when specs without a timing take more
than 10% of the test time. Runners alone cause a gap of up to about 37%, so a
smaller gap says nothing about the table. Check that a second full `master` run
warns too. Then download the
`playwright-results-json` artifact from two or three successful full `master`
runs and run
`node scripts/e2e-shard-plan.mjs --write-timings=<first.json>,<second.json>`.
Leave out docs-scoped and cancelled runs, and runs whose `browser` job failed. A
failure in another job doesn't change the timings. The warning step also prints
a table refreshed from that one run. When artifacts are out of reach, average
the tables from two or three runs.
Only relative durations matter, so a local full Chromium run also works.

## Keyboard evidence

The `browser` job merges every Playwright blob report into HTML, GitHub
annotations, and `.artifacts/playwright/results.json`, and on full E2E runs
(`e2e_scope != 'docs'`) runs
`node scripts/check-keyboard-evidence.mjs --report` on that JSON. It fails when
any test mapped in a manifest's `accessibility.verification.automatedKeyboard`
did not execute in `chromium-e2e` or did not pass. See
[accessibility verification](../architecture/component-manifest.md#accessibility-verification).

### Playwright retry summary

The `browser` job uses the merged Playwright results to list tests that passed on
retry in the Actions run summary, including the project, spec location, full
test title, and successful retry number. When the summary lists a retry pass,
download the `playwright-report` artifact, open its HTML report, and select
the retry to view its trace when available.

## Vue release candidates

The `Vue candidate` workflow (`vue-candidate.yml`) runs the type checks, the unit
tests, the packed Vite and Nuxt apps, the Nuxt fixture and the Chromium suite
against the npm tag `rc` of Vue. It runs every Wednesday, by hand with any tag or
version, and on pull requests that change the workflow or its helper. No required
check depends on it.

The lockfile stays on the released Vue. Each job moves its own checkout with
`scripts/use-vue-version.mjs`. To repeat a failure, do the same in a second
clone, and don't commit the result:

```bash
node scripts/use-vue-version.mjs rc
pnpm install --no-frozen-lockfile
```

When Vue 3.6 is released, move the repository's pins to it. After that, `rc` is
older than the release until the next candidate, so disable or delete the
workflow. What the candidate changes is recorded in the
[dependency policy](../standards/dependencies.md#vue-release-candidates).

## Nuxt SSR fixture

The `nuxt-fixture` job builds `apps/nuxt-fixture` (the `@ghostvue/nuxt`
consumer) in its headless default and themed opt-in variants and runs
`pnpm test:nuxt` in the same pinned Playwright image as `browser-shard`. It
runs on `master`, merge groups, weekly runs, and PRs touching workspace
packages, Nuxt fixture/config, `scripts/`, or CI configuration; when run, the
aggregate `verify` check requires it. Run it locally after building the packages:
`pnpm --filter "@ghostvue/nuxt-fixture^..." build && pnpm test:nuxt`.

## Security scanning

`.github/workflows/codeql.yml` runs CodeQL for `javascript-typescript` and
`actions`. It runs on pushes and pull requests to `master` when code, package,
or workflow files change, plus an unfiltered weekly schedule. Results appear
under the repository's code scanning alerts.

## Automated dependency updates

[Dependabot](https://docs.github.com/en/code-security/dependabot)
(`.github/dependabot.yml`) opens update pull requests on Monday mornings
(UTC) for `npm` and `github-actions`:

- npm versions stay exact (`versioning-strategy: increase` alongside `saveExact`
  in `pnpm-workspace.yaml`). Installs keep `strictPeerDependencies` and
  `engineStrict`; Dependabot does not override them.
- A new npm release must be at least 3 days old before Dependabot proposes it
  (`cooldown.default-days: 3`), which gives the registry time to pull a bad or
  compromised version. Dependabot security updates continue immediately without
  delay.
- Dependabot security updates only work for direct dependencies. For a
  transitive one, its updater runs `pnpm update <pkg>@<version> -r`, which
  pnpm 11 does not apply below the top level, so the run fails with
  `security_update_not_possible` and opens no pull request, even when the fix
  is inside the parent's range. `.github/workflows/security-lockfile-refresh.yml`
  covers this: every Monday after Dependabot it re-resolves each package
  `pnpm audit` flags inside its parents' ranges
  (`scripts/security-lockfile-refresh.mjs`) and opens or updates one
  `deps/security-lockfile-refresh` pull request when that clears an advisory.
  It can also be run by hand from the Actions tab. It needs
  `DEPENDENCY_REFRESH_TOKEN` (contents and pull requests write on this
  repository) in the `dependency-refresh` environment, limited to `master`,
  because pull requests opened with `GITHUB_TOKEN` do not start CI.
- GitHub Actions are grouped into one `github-actions` pull request and
  Dependabot preserves the full 40-character commit SHA pins and version
  comments enforced by `tests/integration/ci-workflow-policy.test.ts`.
- Playwright packages (`@playwright/test`, `playwright`, and `playwright-core`)
  are grouped into one `playwright` pull request. Dependabot does not rewrite
  container image tags in `.github/workflows/ci.yml`,
  `scripts/lib/test-visual-docker.js`, or `.cursor/environment.json`. When a
  Playwright PR updates `@playwright/test`, update the pinned
  `mcr.microsoft.com/playwright` tag in those files to match (enforced in CI by
  `tests/integration/ci-workflow-policy.test.ts`).
- Major updates for `node`, `@types/node`, and `pnpm` are ignored in
  `.github/dependabot.yml` so runtime floor bumps remain explicit human pull
  requests.
- The hourly PR sweep may merge routine upgrades to existing dependencies
  after reviewing the upstream changes and verifying the required checks.
  Major-version upgrades and updates with severe breaking changes require
  explicit admin approval. The sweep reports the affected version and the
  concrete impact, such as a raised runtime floor or a removed API GhostVue
  uses. Mechanical updates to matching version pins follow the same dependency
  rule. Changes to workflow behavior or permissions require admin approval.

Security advisories are triaged as described in the
[dependency policy](../standards/dependencies.md#security-audit-triage).
