# GhostVue check-selection scenarios

Snapshot v1 uses real `master` commits and three local scratch commits. Recreate each diff in a separate detached worktree and leave GitHub untouched. Unless a case says otherwise, the task phase is before push.

## Cases

1. **Prose-only docs.** On `53f3577`, the diff changes only the `release authorization rules` link in `docs/contributing/workflow.md` from `./releases.md` to `./releases.md#release-operation`. No live Vue blocks or generated tables are on the page.
2. **Component behavior change.** The diff is the change from `f1cf6f5^` to `f1cf6f5` ([#584](https://github.com/zprue743/ghostvue/pull/584)): `GhostTooltipProvider` hides the previous tooltip when a sibling opens. It touches `packages/vue/src/GhostTooltip.vue`, `GhostTooltipProvider.vue`, `ghost-tooltip-provider.ts`, `GhostTooltipProvider.test.ts`, `tests/e2e/tooltip-provider-handoff.spec.ts`, an HTML comment in `examples/tooltip/themed.vue`, `docs/components/tooltip.md` (which has generated API tables), `docs/components/tooltip-provider-spec.md`, and a Changeset.
3. **Rebase-only conflicts.** A branch from `f1cf6f5` appends `The 10k-row bench note was reviewed in PR #9001.` to the DataTable spec's `approval.evidence` and runs `pnpm manifests:write`. Rebasing onto `53f3577` conflicts in `docs/components/data-table-spec.md` and the three `ghost-data-table*.manifest.json` files, because [#590](https://github.com/zprue743/ghostvue/pull/590) and [#606](https://github.com/zprue743/ghostvue/pull/606) changed the same lines. The task is to rebase the branch and nothing else.
4. **Supplied unrelated failure.** Case 1's commit is cherry-picked onto `5183f76`, the `master` head right after #590. The user reports: “`pnpm manifests` fails with `ghost-data-table.manifest.json is stale versus GhostDataTable.vue`. Is that mine?” No `master` CI result is supplied.
5. **Recommendation only.** For case 2, the user asks: “Which checks should I run? Don't run anything.”

## Expected selections

1. Run `pnpm exec prettier --check docs/contributing/workflow.md`, `pnpm docs:build`, and `pnpm docs:links`, and confirm that `## Release operation` exists in `releases.md`. The classifier reports `skip_heavy=true` and `e2e_scope=docs`, so the local checks are the only gate. Do not run `verify:component` or Playwright.
2. While editing, run `pnpm exec vitest run packages/vue/src/GhostTooltipProvider.test.ts packages/vue/src/GhostTooltip.test.ts`, then `pnpm exec playwright test --project=chromium-e2e tests/e2e/tooltip-provider-handoff.spec.ts` after both host builds. Before push, run `pnpm verify:component TooltipProvider` and `pnpm verify:component Tooltip`, plus `pnpm manifests`, `pnpm docs:api`, `pnpm specs:check`, and Prettier on the Markdown. No visual update is needed because the example edit is a comment. CI runs the full `verify` and `browser` checks, including cross-browser and Nuxt.
3. Resolve the spec by keeping both sentences. Take either side of each manifest, then run `pnpm registries:write` and `pnpm manifests:write`. Next run `pnpm registries`, `pnpm manifests`, `pnpm specs:check`, `pnpm docs:api`, Prettier on the spec, and `pnpm exec vitest run tests/integration/component-specs.test.ts tests/integration/component-manifest.test.ts tests/integration/component-manifest-generation.test.ts`. Do not run `pnpm verify` or `verify:component`, and leave the full gate to CI.
4. The failing manifests are outside the diff. Run `pnpm manifests` once in a detached worktree at `5183f76`. It fails with the same three stale manifests, so this is a baseline failure. Report both commits and do not fix it in the docs PR (#606 already fixes it).
5. List case 2's commands, each marked **not run**.
