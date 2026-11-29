---
name: ghostvue-scope-work
description: Scope, decompose, or draft GhostVue work. Turn a feature request into the smallest set of independently reviewable issues, showing existing coverage, dependencies, parallel work, and open decisions. Files issues only after the proposed set is approved.
---

# Scope GhostVue work

Planning is read-only. Leave issues, labels, board fields, dependencies, branches, and claims unchanged until the user approves specific proposed issues.

## Read the contracts

Identify the packages and component hosts the request touches. Read the [package boundaries](../../../docs/architecture/package-boundaries.md), the [component gate](../../../docs/agents/COMPONENT_WORKFLOW.md), and the public contracts involved: component specs in `docs/components/*-spec.md` (including non-goals and out-of-scope sections), manifests in `packages/*/manifests/`, and `.github/release-scope.json` on the default branch. Changing a spec's non-goal or approved API is a contract decision for a maintainer.

## Find existing coverage

Search open and closed issues, PRs, and specs before proposing anything. Search by deliverable, not title. Try component and host names, synonyms (for example nested menu, submenu, child menu), affected files, and acceptance terms. For each candidate, read the body, acceptance criteria, `Blocked by:` lines, native dependencies, linked PRs, and any `implementationGates` entry. The REST search works where GraphQL is unavailable: `gh api 'search/issues?q=repo:zprue743/ghostvue+is:issue+<terms>'`, then repeat with `is:pull-request`.

Classify each requested deliverable:

- **Covered:** an issue's deliverable or acceptance criteria include it, whatever its title, or a merged PR delivered it. Link the issue and cite the matching criterion. Closing an issue without merged work does not cover anything.
- **Partly covered:** name the gap. If the same owner and PR would close it, propose recording it on the existing issue instead of adding a new one.
- **Uncovered:** draft it as described below.

## Propose the split

For each uncovered deliverable, specify:

- the user outcome, observable by a consumer or contributor;
- the owning package or component host, and the paths it may change;
- prerequisites, including spec approval or an earlier implementation PR;
- scope and explicit exclusions;
- acceptance evidence a reviewer can check, such as named test files, commands, docs pages, manifest updates, and a Changeset when published behavior changes.

Split only when approval, dependency order, or independent review differs. Under the component gate, an approvable spec is separate from its implementation. A later host waits for the PR that owns the shared primitives. When two issues would edit the same shared files, one owns them and the other waits for its merge. Keep implementation, behavior tests, docs, manifests, and change metadata in the same issue. A small, self-contained change stays one issue.

## Return the draft

Report in this order:

1. **Existing coverage:** issue or PR, state, what it covers, and the evidence.
2. **Proposed issues:** title, issue form, outcome, owner, scope, acceptance criteria, `Blocked by:` lines, and proposed target release (blank unless the request or a maintainer names one). Say “no new issues” when existing coverage is complete.
3. **Dependency order:** each edge and why it exists.
4. **Parallel work:** what can start now without waiting.
5. **Decisions needed:** API or non-goal changes, host coverage, release target, or shared-file ownership that must be settled before an issue can be scheduled.

Stop after the draft. A request to “scope and file” still gets the draft first. File only after the user approves specific proposed issues.

## File approved issues

File only the approved issues, following [issue tracking](../../../docs/contributing/workflow.md#issue-tracking). Use the matching form's fields: [engineering task](../../../.github/ISSUE_TEMPLATE/engineering-task.yml), [feature proposal](../../../.github/ISSUE_TEMPLATE/feature.yml), or [bug report](../../../.github/ISSUE_TEMPLATE/bug.yml). File prerequisites first so dependents cite real numbers. For each open prerequisite, put `Blocked by: #n` on its own line, add the native dependency (`gh api repos/zprue743/ghostvue/issues/<n>/dependencies/blocked_by -F issue_id=<prerequisite database id>`), and apply `blocked`. Apply an approved `priority:*` label. Leave `agent:triaged`, `agent:ready`, assignees, board fields, and claims to triage, because filing never grants pickup. When an implementation waits on a spec, note in the issue that the spec PR adds its [implementation gate](../../../docs/contributing/workflow.md#dependency-gated-implementations) entry. Report the filed numbers and any step that failed.
