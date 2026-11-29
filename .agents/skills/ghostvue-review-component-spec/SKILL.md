---
name: ghostvue-review-component-spec
description: Draft or review a GhostVue component contract by tracing consumer tasks through its proposed public API. Use for drafting, first spec review, or follow-up on a revised spec.
---

# Review a GhostVue component contract

Read the draft, relevant [spec template](../../../docs/components/spec-template.md), [component gate](../../../docs/agents/COMPONENT_WORKFLOW.md), and [review rules](../../../AGENTS.md#code-review-rules). Read the public docs, types, or manifests for existing contracts the draft extends or composes. Treat proposed behavior as a contract to review before implementation.

## Trace the consumer's task

For each material promise, start with the task and the public entry point the consumer would actually use. Trace applicable presets, manual parts, and composables separately. Give the consumer only the props, slots, emitted events, exposed ref members, and other documented controls available at that entry point.

- Show how the consumer supplies input, observes or controls state, and invokes every operation required by the task.
- Follow the task through relevant mount or remount, prop or data changes, async ordering, and focus transitions. Check the result the consumer can observe.
- Check each handoff between public surfaces. A preset can contain a part with exposed methods, reactive state, or DOM handles. Verify that the preset exposes a supported route to anything its consumer needs. Where a capability requires manual composition, confirm that the draft scopes the promise accordingly.
- Compare shared events, state ownership, and lifecycle guarantees with the existing public contract. Identify proposed changes explicitly and check that the acceptance evidence drives the same public entry point.

## Draft or review

- **Drafting.** Write the smallest coherent contract for the requested workflows. Surface unresolved decisions with the observable consequence of each option. Preserve the actual approval status and separate planned tests, including manual assistive-technology checks, from recorded evidence.
- **First review.** Review the full draft. Group related failures and order substantiated findings by impact. For each, give the consumer sequence, cite the promise and limiting public surface, and describe the smallest acceptable observable API or narrower guarantee. Distinguish a demonstrated gap in the draft from a question for the maintainer.
- **Follow-up.** Compare the current draft with the last reviewed revision and read any open findings and replies. Replay each open consumer sequence against the revised contract. State which change closes the finding or which step still fails. Inspect behavior affected by the revision and apply the repository's follow-up review rules to new blockers.

A passing `pnpm specs:check` verifies spec conventions. Design approval and completed manual checks require their own evidence.
