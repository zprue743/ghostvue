# MCP eval harness

`pnpm eval` benchmarks whether GhostVue's AI-native layer (`@ghostvue/mcp` manifests, examples, docs search, and tokens) improves real UI code generation compared to documentation alone.

## Benchmark design

Every run compares two conditions using the same pinned model and generation settings:

| Condition   | Tools provided to the agent                                                                                                   | Purpose                                                              |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `docs-only` | `docs_search`, `docs_read` over the Markdown pages bundled with the server                                                    | Baseline with published docs and no MCP manifest/example server      |
| `docs+mcp`  | Live `@ghostvue/mcp` stdio tools (`list_components`, `get_component`, `get_examples`, `search_docs`, `get_doc`, `get_tokens`) | Measures the incremental value of structured MCP component contracts |

Both conditions can read every page in full. `docs_read` runs the server's own `get_doc` reader over the same bundled pages: it lists a page's headings, returns one section for a link with an `#anchor`, and gives a `nextCursor` while more text follows. The one difference is example source. `get_doc` names an example that `get_examples` serves, and `docs_read` keeps it in the page, because `docs-only` has no `get_examples`.

### Fixed five-task suite

The task set (`EVAL_TASK_SET_VERSION` `1.0.0` in `scripts/lib/eval/tasks.js`) uses only shipped GhostVue primitives:

| Task ID                 | Primitives exercised                                                                             | Key grading checks                                                                                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `login-form`            | `GhostCard`, `GhostField`, `GhostInput`, `GhostCheckbox`, `GhostButton`                          | Empty submit validation (`aria-invalid="true"`, `role="alert"`), valid submit status, `Tab` / `Space` / `Enter` keyboard flow                                      |
| `settings-dialog`       | `GhostDialog*`, `GhostSwitch`, `GhostField`, `GhostInput`, `GhostButton`                         | `role="dialog"` + `aria-modal="true"`, `Tab` focus trap, `Space` switch toggle, `Escape` draft discard + focus restoration, save summary update                    |
| `async-combobox-search` | `GhostCombobox*`, `GhostSpinner`, `useGhostComboboxAsyncSearch`                                  | Out-of-order async search race safety (`begin` / `isLatest`), empty state, `ArrowDown` (`aria-activedescendant`), `Enter`, `Escape` focus retention                |
| `paginated-table`       | `GhostTable*`, `GhostPagination` (explicitly **forbids** `GhostDataTable` / `useGhostDataTable`) | Semantic `<table>` + `<caption>` + `scope="col"`, 5 rows/page slicing, keyboard `Enter` pagination + `aria-current="page"` + boundary disable state                |
| `validation-error-form` | `GhostField*`, `GhostInput`, `GhostInlineAlert`, `GhostButton`                                   | `GhostInlineAlert` error summary + field errors, focus moved to first `[aria-invalid="true"]` control on invalid submit, error clearing + status on valid resubmit |

## Separate scoring and visual evidence

`pnpm eval` never collapses results into a single misleading accessibility or quality score. Each `(task, condition)` trial reports every grading dimension separately, with explicit `passed`, `failed`, `skipped`, and `missing` counts:

- **Constraints (`constraints`)**: SFC structure (`<script>` + `<template>`), expected primitives, and forbidden-API checks (such as rejecting `GhostDataTable` on `paginated-table`).
- **ESLint (`eslint`)**: `@ghostvue/eslint-plugin` [`configs.recommended`](./eslint-plugin.md).
- **Typecheck (`typecheck`)**: Isolated `vue-tsc --noEmit` against workspace `@ghostvue/themes` and `@ghostvue/vue` types.
- **Build (`build`)**: Vite + `@vitejs/plugin-vue` bundle inside a `.ghost-theme` (`default.css`) host page.
- **Behavior (`behavior`) & Keyboard (`keyboard`)**: Real Chromium Playwright assertions for functional DOM state, focus movement (`document.activeElement`), and `aria-*` updates. When `--skip-browser` is passed or Vite build fails, browser checks are marked `skipped` rather than omitted or passed.
- **Axe (`axe`)**: Per-state `@axe-core/playwright` scans (`initial`, `open`, `validation-error`, `page-2`, etc.), reporting exact violations per state.
- **Visual evidence (`visual`)**: Full-page Playwright PNG screenshots saved under `reports/eval/<run-id>/artifacts/<condition>/<taskId>/<state>.png` with `status: "captured-pending-human-review"`, `reviewed: false`, and `humanAssessment: "unreviewed"`. Unreviewed images never count as having passed human visual assessment.

## Safety and budget enforcement

Live paid runs are **manual only** and **fail closed**:

1. **Default $5 total cap:** `--budget` defaults to `5` USD, covering **both** `docs-only` and `docs+mcp` across all selected tasks (not $5 per task or condition).
2. **Explicit authorization:** Paid providers (`anthropic`, `openai`, `gemini`) require `--allow-paid`, an explicit `--model`, and the provider API key (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, or `GEMINI_API_KEY`).
3. **CI / PR guard:** Paid providers are blocked whenever `CI`, `GITHUB_ACTIONS`, or `CONTINUOUS_INTEGRATION` is set. Automated tests and CI only run offline `--provider mock` or stubbed HTTP transports.
4. **Fail-closed preflight:** Before issuing any API request, `evaluateBudgetPreflight` verifies pinned pricing for `(provider, model)` and finite `maxTurnsPerTrial`, `maxInputTokensPerTurn`, `maxOutputTokensPerTurn`, and `maxRetries = 0`. Unknown model pricing or worst-case total cost above `--budget` aborts before spending $0.00 (`EvalBudgetError`).
5. **Per-call ledger & zero retries:** `BudgetLedger.assertCanExecuteCall` checks worst-case remaining headroom before every single turn, and `maxRetries` is locked to `0` on paid runs.

## Running `pnpm eval`

Offline deterministic run (uses the real `@ghostvue/mcp` stdio server for `docs+mcp` and $0.00 mock agent output):

```bash
pnpm build
pnpm eval
```

Run a fast static/typecheck smoke without launching Chromium:

```bash
pnpm eval --skip-browser --tasks login-form,paginated-table
```

Run a manual bounded comparison against a live model (local terminal only). With the default limits the worst case of this command is $2.67. A model with higher prices needs tighter limits, fewer tasks, or a larger approved budget:

```bash
ANTHROPIC_API_KEY=... pnpm eval \
  --provider anthropic \
  --model claude-haiku-4-5-20251001 \
  --budget 5 \
  --allow-paid
```

Only models with a pinned price in `scripts/lib/eval/budget.js` can run. When a provider retires one, replace its entry there.

### CLI flags

| Flag                  | Default                 | Description                                                                                            |
| --------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------ |
| `--provider`          | `mock`                  | `mock`, `anthropic`, `openai`, or `gemini`                                                             |
| `--model`             | `mock-deterministic-v1` | Pinned model identifier (required for paid providers)                                                  |
| `--budget`            | `5`                     | Total USD cap across all selected tasks and conditions                                                 |
| `--allow-paid`        | `false`                 | Required explicit opt-in for non-`mock` providers                                                      |
| `--tasks`             | all 5 tasks             | Comma-separated task IDs                                                                               |
| `--conditions`        | `docs-only,docs+mcp`    | Comma-separated conditions                                                                             |
| `--mock-profile`      | `comparison`            | `comparison` (shows representative `docs-only` gaps vs `docs+mcp`) or `reference` (all reference SFCs) |
| `--max-turns`         | `6`                     | Maximum tool/completion turns per trial                                                                |
| `--max-input-tokens`  | `24000`                 | Upper bound on input tokens per turn for budget preflight                                              |
| `--max-output-tokens` | `4096`                  | Output token cap per turn                                                                              |
| `--out-dir`           | `reports/eval`          | Directory where per-run folders are written (gitignored)                                               |
| `--skip-browser`      | `false`                 | Skip Playwright behavior, keyboard, axe, and visual checks                                             |
| `--skip-typecheck`    | `false`                 | Skip `vue-tsc` typecheck                                                                               |

## Mock and live evidence

Every report and every trial in it is labelled `evidence: "offline-mock"` or `evidence: "live"`, and `summary.md` and the command output repeat the label. A mock run calls no model. Its answers are scripted and its token count is always zero, so it can only show that the harness works.

`results.json` keeps the two apart:

| Field               | Mock run                                      | Live run                                |
| ------------------- | --------------------------------------------- | --------------------------------------- |
| `comparisonSummary` | Empty                                         | Grading, tokens, and cost per condition |
| `mockSummary`       | Grading of the scripted answers, without cost | Absent                                  |

Reports with `schemaVersion` `1.0.0` have no label and list mock runs in `comparisonSummary`; tell them apart by `provider`. In those runs `docs_read` also cut each page after 12,000 characters without saying so, so don't compare their `docs-only` results with newer ones.

## Stored per-run artifacts

Each run writes a self-contained folder under `reports/eval/<run-id>/` (ignored by Git and Prettier):

- `results.json` — Pinned task versions and prompt hashes, model/provider/settings, budget preflight & actual token/USD usage, Git SHA + dirty flag, workspace package versions, live MCP `assetBundleId`, tool traces, and per-dimension grading results.
- `summary.md` — Evidence label and side-by-side table across `docs-only` and `docs+mcp` with separate dimension counts and visual review notices.
- `generated/<condition>/<taskId>/TaskOutput.vue` — Generated SFC source for inspection.
- `artifacts/<condition>/<taskId>/<state>.png` — Unreviewed visual evidence screenshots.

## Snippet-feedback experiment

`pnpm eval --experiment snippet-feedback` measures whether immediate feedback on a draft helps an agent write correct GhostVue code. It is a separate experiment: the default `docs-only` vs `docs+mcp` benchmark above is unchanged and still runs when `--experiment` is omitted.

### Arms

Both arms run under one comparison condition (default `docs+mcp`) with the same MCP tools, system prompt, model settings, task prompts, fixtures, package versions, and repair budget. Only the feedback differs.

| Arm                  | After each draft, the agent receives                                                                                           |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `no-feedback`        | The revision request: review the component and return it, revised or unchanged.                                                |
| `immediate-feedback` | The same revision request, preceded by a static check of that draft for unknown props, unknown slots, and undeclared `v-model` |

The check is `lintGeneratedSfc()` limited to `ghostvue/no-unknown-props`, `ghostvue/no-unknown-slots`, and `ghostvue/no-undeclared-v-model`. Feedback is harness text in the conversation; no MCP tool is added. Every trial gets exactly `--repair-budget` revision turns (default 1) in both arms. The initial draft is stored and scored before any feedback is computed, and the report keeps a per-trial timeline (`draft`, `feedback`, `revision-request`, `draft`) that shows when feedback arrived. Arm order alternates on each repeat.

### Natural and seeded trials

- **Natural trials** reuse the five authoring tasks. The agent writes the initial draft, so any usage errors are its own. Initial and final drafts are scored with the existing grading dimensions; a draft is correct when no dimension failed or is missing, and skipped dimensions are listed with the result.
- **Seeded trials** start from a draft the harness supplies (`scripts/lib/eval/snippet-feedback-cases.js`). Each case is drawn from one of the five tasks and covers one category: unknown prop, unknown slot, undeclared `v-model`, valid usage, or an ambiguous dynamic binding (`v-bind` spread, dynamic argument, `<component :is>`). The set includes the same `<GhostButton variant="soft">` imported from `@ghostvue/vue` (an error) and from `@ghostvue/themes` (valid).

Seeded results are reported apart from natural ones, so a planted error never counts as an error the agent made.

### Answer key

Each seeded case has an expected result written by hand from the component manifests, without running the check under evaluation. Tests re-check every proven finding and valid case against the manifest JSON. The key decides seeded correctness by text conditions (the error is gone, the intended usage is kept), so a false positive from the check cannot change a score. Dynamic cases are always `unverified`: they are never counted as correct or incorrect, and any diagnostic on them counts as a false positive. The key's version and hash are stored in every report; bump `SNIPPET_FEEDBACK_KEY_VERSION` when a case or a manifest it relies on changes. Changes to the key need a reviewer other than the author.

### Report

`results.json` and `summary.md` report, by task and arm and by seeded category and arm:

- trial counts, completed trials, and initial and final correctness and unverified cases from completed trials only (a failed or budget-aborted trial still counts toward spend and latency);
- the final correct rate per repeat (mean and sample standard deviation across repeats; a repeat with only unverified trials is left out of the sample);
- repair attempts (revision turns that changed the draft), feedback diagnostics delivered on every turn, and false positives on the first feedback turn (seeded trials only, because the key covers only the seeded draft: a diagnostic on a revised draft may be a new, real error; natural trials have no key and show `not assessed`);
- usage errors in the agent's initial natural draft, measured in both arms with the ESLint dimension;
- model latency, tokens, and cost (mean ± sample standard deviation), with feedback latency recorded separately per trial;
- a feedback accuracy table (true positives, false positives, false negatives per seeded case), measured once and independently of the arms, so the accuracy of the check is not confused with the benefit of receiving it.

Every report is labelled `evidence: "offline-mock"` or `evidence: "live"`. Mock results exercise the harness only. The mock agent is scripted to repair a draft whenever feedback lists a diagnostic, so its numbers say nothing about real models.

### Offline run

```bash
pnpm build
pnpm eval --experiment snippet-feedback --skip-browser --skip-typecheck --repeats 2
```

`tests/integration/snippet-feedback-eval.test.ts` covers both arms, feedback timing, the answer key, reporting, and paid-provider safeguards with deterministic mocks and a stubbed provider.

### Manual live run

A maintainer's live run follows the safeguards in [Safety and budget enforcement](#safety-and-budget-enforcement): local terminal only, `--allow-paid`, a pinned `--model` with pinned pricing, and an approved `--budget`. Preflight bounds the run by exchanges (an initial draft plus each revision turn), each allowed up to `--max-turns` model calls, so a full run needs tighter limits or a larger budget than the default benchmark. Five repeats of all five tasks and eleven seeded cases is 210 exchanges; with the limits below the worst case is about $34.47. The budget must still be approved before the run. For example:

```bash
ANTHROPIC_API_KEY=... pnpm eval --experiment snippet-feedback \
  --provider anthropic \
  --model claude-sonnet-4-6 \
  --conditions docs+mcp \
  --repeats 5 \
  --repair-budget 1 \
  --max-turns 3 \
  --max-input-tokens 8000 \
  --max-output-tokens 2048 \
  --budget 40 \
  --allow-paid
```

If preflight rejects the run, it spends nothing; reduce `--repeats`, `--tasks`, `--cases`, `--origins`, or the per-turn limits, or get a larger budget approved. Report the actual trial counts and variability from `summary.md`, together with any limitations.

| Flag              | Default          | Description                                                      |
| ----------------- | ---------------- | ---------------------------------------------------------------- |
| `--experiment`    | none             | `snippet-feedback` runs this experiment instead of the benchmark |
| `--conditions`    | `docs+mcp`       | One condition, shared by both arms                               |
| `--repeats`       | `1`              | Repeats per task or case and arm (1 to 10)                       |
| `--repair-budget` | `1`              | Revision turns per trial in both arms (1 to 3)                   |
| `--origins`       | `natural,seeded` | Run natural task trials, seeded cases, or both                   |
| `--cases`         | all cases        | Comma-separated seeded case IDs                                  |

`--tasks`, `--provider`, `--model`, `--budget`, `--allow-paid`, the turn and token limits, `--skip-browser`, and `--skip-typecheck` behave as in the benchmark.

## Lookup token baseline

`pnpm eval:lookups` counts the tokens in the MCP responses an agent reads to use one component: a name search, the full contract, and example source. It runs the built server offline and calls no model. The eight lookups in `scripts/lib/eval/lookup-tokens.js` are fixed so counts stay comparable between releases. Each is measured with one example fetched by `id`, which the [discovery sequence](./ai-agents.md#discovery-sequence) recommends, and with every example for the component. The run fails if the two do not return the same source.

`scripts/lib/eval/lookup-token-baseline.json` holds the approved counts, with the GhostVue and tokenizer versions that produced them. The command prints the current counts next to them: each lookup, the total by `id` and with every example, and for how many of all examples it takes fewer tokens to list a component's examples without source and then fetch one than to fetch them all. These counts change with every new example, so quote them together with the commit they come from.

Every count is recorded for `o200k_base` and `cl100k_base`, in two channels:

| Channel   | Counts                                                                                                                                                     |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `wire`    | The JSON-RPC response frame as the server wrote it. For `tools/list` that includes output schemas.                                                         |
| `visible` | What this harness passes to the model: the structured result of a call, and each tool's name, description, and input schema. It leaves output schemas out. |

Other hosts may forward more or less than `visible`. The counts cover responses only, not prompts, history, generated code, or repairs, so they are not the cost of a finished task. They also assume the agent picks the right example. The encodings are OpenAI's; other providers' models count differently.

`tests/integration/mcp-lookup-tokens.test.ts` repeats the measurement in CI against the source server. It fails when a lookup by `id`, or the tool schemas, grows more than `growthLimitPercent` over the baseline. The counts with every example are recorded but not limited, because they grow with each new example. When growth is intended, raise the baseline and give the reason, with the before and after counts, in the pull request:

```bash
pnpm build
pnpm eval:lookups --write
```

## Related

- [MCP server reference](./mcp-server.md)
- [Using GhostVue with AI agents](./ai-agents.md)
