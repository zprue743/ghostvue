---
name: ghostvue-select-checks
description: Choose, run, or interpret GhostVue checks for a scoped change. Picks the quickest focused feedback while editing, the gates required before push or completion, and the jobs left to CI, and handles a failure that appears outside the diff.
---

# Select GhostVue checks

The rules come from the [local checks and CI policy](../../../docs/agents/TESTING_RULES.md#local-checks-and-ci), the [agent workflow](../../../AGENTS.md#agent-workflow), [component verification](../../../docs/contributing/verify-component.md), and [path-scoped CI](../../../docs/contributing/ci.md#path-scoped-checks-and-caching). This skill applies them to one diff. Name only commands that exist in `package.json` scripts or are direct `pnpm exec vitest`, `pnpm exec playwright`, `pnpm exec eslint`, or `pnpm exec prettier` runs, plus the CI classifier preview `node scripts/ci-changed-paths.mjs` below.

## Read the change

1. Refresh the base first with `git fetch origin master`, so every later use of `origin/master` reads the current PR base. Then list the changed paths: `git diff --name-only origin/master...HEAD`, plus `git status --short --untracked-files=all` for uncommitted work, so files inside new untracked directories are listed one by one. Read the hunks, not only the names.
2. Identify the task phase: editing, before push or completion, a rebase-only task, or a request for recommendations only.
3. Find the tests that cover each changed behavior. Search for the public name, example id, and docs path in `packages/*/src/*.test.ts`, `tests/integration/`, and `tests/e2e/`. A neighboring suite can cover a change even when its name differs.
4. Preview what CI will run for the committed diff with the classifier CI itself uses:

   ```bash
   printf '{"pull_request":{"base":{"sha":"%s"}}}' "$(git merge-base HEAD origin/master)" > /tmp/ci-event.json
   GITHUB_EVENT_NAME=pull_request GITHUB_EVENT_PATH=/tmp/ci-event.json GITHUB_OUTPUT=/dev/stdout node scripts/ci-changed-paths.mjs
   ```

   In CI, the classifier diffs the PR's current base SHA against the PR merge commit. The merge-base preview matches that only while the branch is current with `origin/master`. Diffing `origin/master` directly against a branch that is behind would count master's newer changes as part of the PR. When the branch is behind, rebuild CI's merge commit in a throwaway detached worktree, so the working branch and its history stay untouched:

   ```bash
   preview="$(mktemp -d)/ci-preview"
   git worktree add --detach "$preview" HEAD
   git -C "$preview" merge --no-edit origin/master
   printf '{"pull_request":{"base":{"sha":"%s"}}}' "$(git rev-parse origin/master)" > /tmp/ci-event.json
   (cd "$preview" && GITHUB_EVENT_NAME=pull_request GITHUB_EVENT_PATH=/tmp/ci-event.json GITHUB_OUTPUT=/dev/stdout node scripts/ci-changed-paths.mjs)
   git worktree remove --force "$preview"
   ```

   If that merge conflicts, CI cannot build a merge commit either. Remove the preview worktree and resolve the conflict on the branch the way the [agent workflow](../../../AGENTS.md#agent-workflow) describes; for rebase-only work, that means rebasing and pushing with `--force-with-lease`.

## Classify each path

Decide which checks a path needs by what reads it.

- **Prose docs** (`docs/**/*.md` with no live Vue or VitePress blocks and no `<!-- @generated docs-api:` tables): run `pnpm exec prettier --check <files>`. When links change, run `pnpm docs:build` and then `pnpm docs:links`. `docs:links` checks page paths, not `#anchors`, so confirm each new anchor's heading exists.
- **Docs read by a generator or checker:** a page with generated API tables needs `pnpm docs:api` (`pnpm docs:api:write` to regenerate). Spec frontmatter in `docs/components/*-spec.md` needs `pnpm specs:check` and `pnpm manifests` (see [path-scoped CI](../../../docs/contributing/ci.md#path-scoped-checks-and-caching) for why CI may skip them). `docs/tooling/ai-agents.md` needs `pnpm agents-guide`. Live Vue blocks need `pnpm docs:build` and the `docs-*.spec.ts` suites for that page.
- **Component source, examples, or themes:** follow the worked selection in [component verification](../../../docs/contributing/verify-component.md#worked-selection-workflow). Add the suites its discovery misses, and list the `@visual` baselines the change can affect.
- **Other generated outputs and contracts:** registry metadata needs `pnpm registries`. Adapter catalog entries need `pnpm adapters`. Manifest keyboard evidence needs `pnpm keyboard-evidence`. Package dependencies need `pnpm boundaries`. Theme tokens need `pnpm contrast`. A script or workflow needs its own test under `tests/integration/`, for example `ci-workflow-policy.test.ts` for `.github/workflows/`.

## Select by phase

- **While editing:** run the smallest command that exercises the changed behavior. Use `pnpm exec vitest run <test files>`. Use `pnpm exec playwright test --project=chromium-e2e <spec files>` after building the playground (`pnpm --filter @ghostvue/playground build`) and the docs host (`pnpm --filter @ghostvue/docs build`). Also run `pnpm exec eslint <files>`, `pnpm exec prettier --check <files>`, and `pnpm --filter @ghostvue/<package> typecheck` when TypeScript contracts change.
- **Before push or completion:** run the focused checks above plus the generator checks for every input the diff touches. For a component, `pnpm verify:component <Name>` is the ordinary gate, run once per changed component family together with the suites its discovery misses. Verify `@visual` changes only through `pnpm test:visual:docker`. Never use host screenshots.
- **Left to CI:** full `pnpm verify`, full `pnpm test:e2e`, the Visual and cross-browser projects, the Nuxt fixture, and Node 24. Use the classifier output to say which CI jobs run. A prose-only diff skips the heavy jobs, so the local checks are its only gate. The required GitHub `verify` and `browser` checks must pass before merge. Run a full local `pnpm verify` only for cross-stage diagnosis or on request.
- **Rebase-only task:** follow the [rebase-only exception](../../../AGENTS.md#agent-workflow). Resolve conflicts in generated files by regenerating them from the resolved inputs. Do not merge them by hand. Then run the matching check (`pnpm registries`, `pnpm manifests`, `pnpm docs:api`) and targeted tests for the touched area. Do not run or wait for `pnpm verify` or `pnpm verify:component`.

When a prerequisite fails, its dependents did not run. A failed host build means its Playwright run is skipped. A failed discovery step in `verify:component` marks its other checks `skip`. Fix the prerequisite and rerun the dependents. Do not report them as passed. Check that each selection is not empty and that every failure is an assertion rather than an environment problem, as described under [empty selection, environment failure or assertion failure](../../../docs/contributing/verify-component.md#empty-selection-environment-failure-or-assertion-failure).

## Failure outside the diff

Apply the [baseline failure policy](../../../docs/agents/TESTING_RULES.md#local-checks-and-ci). If an existing `master` CI result, issue, or PR records the same check and diagnostic, reuse that evidence. Otherwise compare once:

```bash
git worktree add --detach ../ghostvue-base origin/master
cd ../ghostvue-base && git rev-parse --short HEAD && pnpm install --frozen-lockfile
<the identical failing command>
cd - && git worktree remove ../ghostvue-base
```

The separate worktree preserves your branch and uncommitted changes, so do not stash, reset, or check out over them. If the base fails the same way, it is a baseline failure. Record the base and branch commits, platform, command, and diagnostic in the PR. Keep the fix out of scope and point to the existing tracking issue or [record a new one](../../../docs/contributing/workflow.md#split-a-roadmap-item-into-agent-sized-issues). If the base passes, the diff caused the failure, so fix it. Do not repeat the comparison or change the gate to get a different answer.

## Report

For each command, give the phase, the behavior it covers, the revision, and one result:

- **passed** or **failed**, with counts or the first diagnostic;
- **skipped**, with the prerequisite that failed;
- **not run**, when a check is left to CI or the request was for recommendations only.

For a recommendation-only request, every command is **not run**. Do not describe a recommendation as a result. End with the current GitHub `verify` and `browser` status for the PR head, or say that they are pending.
