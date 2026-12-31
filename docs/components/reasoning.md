# GhostReasoning

`GhostReasoning` shows the short progress summaries of an assistant at work,
such as "Searched the docs". It is open while they arrive, closes when the work
is complete, and stops moving by itself as soon as the reader has opened or
closed it. Import it from `@ghostvue/themes`. To style it yourself, see
[Advanced: headless composition](#advanced-headless-composition).

## Show progress while a reply is on its way {#streaming}

<GhostExample id="reasoning/streaming" />

Set `status` to `streaming` while summaries arrive and to `complete` when the
reply text starts. A stopped or failed run is `complete` too: nothing more will
arrive, and your app says what happened next to the reply.

- **Give each message its own instance.** Use the message's id as `key`, so one
  reader choice is never applied to another message.
- **Put `v-if` on an empty list.** Until the slot has content, the label is plain
  text without a button. An empty `<ul>` counts as content.
- **Show summaries written for readers.** The component shows whatever you pass.
  Do not pass a model's raw internals.
- **Leave the component out** when a message has no summaries.

### In a chat message

Place it in the default slot of [`GhostChatMessage`](./chat-message.md), before
the reply text. That slot is not rendered while the message is `typing`, so
switch the message to `streaming` when the first summary arrives. The
[streaming chat](./chat-message.md#build-a-chat) does this.

```vue
<GhostChatMessage :status="message.status">
  <GhostReasoning
    v-if="message.steps.length"
    :key="message.id"
    :status="message.text ? 'complete' : 'streaming'"
  >
    <ul>
      <li v-for="step in message.steps" :key="step.id">{{ step.text }}</li>
    </ul>
  </GhostReasoning>
  {{ message.text }}
</GhostChatMessage>
```

## When it opens and closes {#open-state}

| What happens                       | Result                                                          |
| ---------------------------------- | --------------------------------------------------------------- |
| It mounts                          | Open while `streaming`, closed when `complete`                  |
| `status` becomes `complete`        | Closes, unless focus is inside or `collapse-on-complete` is off |
| `status` becomes `streaming` again | Opens                                                           |
| The reader toggles it              | Neither status change moves it any more                         |
| New summaries arrive               | Nothing                                                         |

`default-open` replaces only the first state. It does not count as the reader's
choice.

## Open and close several together {#controlled}

<GhostExample id="reasoning/expand-all" />

Bind `v-model:open` to a ref that holds `true` or `false`. A value your app sets
counts as a choice, so a reply that is expanded this way stays open when it
completes. The `label` slot replaces the text, here with the duration your app
measured. It is inside the button: use text and inline markup only.

Change the default texts with `messages`:

```vue
<GhostReasoning
  :messages="{ streaming: 'Working on it', complete: 'How I got there' }"
/>
```

## Accessibility

- **A disclosure button.** A native button with `aria-expanded` and
  `aria-controls`, named by the visible label. `Enter` and `Space` toggle it.
- **Focus stays.** The button is the same element while streaming and after. The
  content does not close by itself while focus is inside it. If your app closes
  it then, focus moves to the button.
- **Nothing is announced.** The component has no live region, so streamed lines
  do not interrupt. Announce once that a reply has started and once that it is
  complete, from the one status region of your chat. See
  [chat announcements](./chat-message.md#announcements).
- **Progress.** The solid dot above the rule becomes a ring when the reply
  finishes. The first step turns the label into a button of the same height.
- **Motion.** The label pulse, the chevron and the height transition are off under
  `prefers-reduced-motion: reduce`. The label text says whether work goes on.

Screen reader checks with NVDA and VoiceOver have not been done yet.

## Advanced: headless composition {#advanced-headless-composition}

For teams that bring their own design system, `GhostReasoning` from
`@ghostvue/vue` renders the same markup without styles.

<GhostExample id="reasoning/headless" />

For other markup, `useGhostReasoning` returns the open state with the same
policy. Pass the content element so that completing never hides focus.

```vue
<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { useGhostReasoning, type GhostReasoningStatus } from '@ghostvue/vue'

const props = defineProps<{ status: GhostReasoningStatus }>()
const content = useTemplateRef('content')
const { isOpen, toggle, triggerId, contentId } = useGhostReasoning({
  status: () => props.status,
  contentElement: content,
})
</script>

<template>
  <button
    :id="triggerId"
    type="button"
    :aria-expanded="isOpen"
    :aria-controls="contentId"
    @click="toggle"
  >
    Steps
  </button>
  <div v-show="isOpen" :id="contentId" ref="content"><slot /></div>
</template>
```

### Styling hooks

<!-- @generated docs-api:styling/ghost-reasoning begin -->

<!-- Source: styling in packages/vue/manifests/ghost-reasoning.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component        | Hook                                   | Description                                                                                                                                            |
| ---------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GhostReasoning` | `data-part="root"`                     | Block container (div, no role). Consumer class, style, attributes and listeners land here. Carries data-status and, once there is content, data-state. |
| `GhostReasoning` | `data-part="trigger"`                  | Native button named by its label, with aria-expanded and aria-controls. Rendered once the default slot has had content.                                |
| `GhostReasoning` | `data-part="label"`                    | Span with the label text in place of the button until there is content.                                                                                |
| `GhostReasoning` | `data-part="content"`                  | Panel around the default slot. Carries hidden while closed.                                                                                            |
| `GhostReasoning` | `data-state="open"`                    | data-state on the root, trigger and content while the content is shown.                                                                                |
| `GhostReasoning` | `data-state="closed"`                  | data-state on the root, trigger and content while the content is hidden.                                                                               |
| `GhostReasoning` | `data-status`: `streaming`, `complete` | Whether summaries are still arriving, on the root.                                                                                                     |

The components on this page also set `[aria-expanded]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-reasoning end -->

## API

<!-- @generated docs-api:vue/ghost-reasoning begin -->

<!-- Source: packages/vue/manifests/ghost-reasoning.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                 | Type                                               | Default      | Description                                                                                                                                          |
| -------------------- | -------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `collapseOnComplete` | `boolean`                                          | `true`       | Closes the disclosure when `status` becomes `complete`. `false` leaves it as it is.                                                                  |
| `defaultOpen`        | `boolean`                                          | —            | First state when `open` is omitted. Without it, the disclosure starts open while streaming and closed when complete.                                 |
| `messages`           | `Partial<GhostReasoningMessages>`                  | `"{}"`       | Label text, merged over the defaults.                                                                                                                |
| `open`               | `boolean`                                          | —            | Controlled open state (`v-model:open`). Every change is then a request the parent may ignore. Omit it to let the component keep the state.           |
| `status`             | `GhostReasoningStatus` `'complete' \| 'streaming'` | `"complete"` | Whether summaries are still arriving. Completing closes the disclosure and starting again opens it, until the reader toggles it. Sets `data-status`. |

| Slot      | Slot props                                      | Description                                                                                         |
| --------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `default` | `open: boolean`, `status: GhostReasoningStatus` | The summaries, as any markup. Until it renders something, the label is plain text without a button. |
| `label`   | `open: boolean`, `status: GhostReasoningStatus` | Replaces the label text. Inside the button: text and inline markup only.                            |

<!-- @generated docs-api:vue/ghost-reasoning end -->

<!-- @generated docs-api:themes/ghost-reasoning begin -->

<!-- Source: packages/themes/manifests/ghost-reasoning.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostReasoning` API, which it forwards.

<!-- @generated docs-api:themes/ghost-reasoning end -->
