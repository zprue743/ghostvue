<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  shallowRef,
  useAttrs,
  useTemplateRef,
} from 'vue'

import { logGhostCode } from './dev-codes'
import type {
  GhostCollapsibleContentExposed,
  GhostCollapsibleTriggerExposed,
} from './ghost-collapsible'
import { useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type {
  GhostToolCallDecision,
  GhostToolCallEmits,
  GhostToolCallExposed,
  GhostToolCallMessages,
  GhostToolCallProps,
  GhostToolCallSlots,
  GhostToolCallStatus,
} from './ghost-tool-call'
import GhostBadge from './GhostBadge.vue'
import GhostButton from './GhostButton.vue'
import GhostCollapsible from './GhostCollapsible.vue'
import GhostCollapsibleContent from './GhostCollapsibleContent.vue'
import GhostCollapsibleTrigger from './GhostCollapsibleTrigger.vue'
import { createHeldKeyGuard } from './held-key-guard'
import ToolCallFooter from './ToolCallFooter.vue'
import ToolCallPayload from './ToolCallPayload.vue'
import {
  escapeBidiControls,
  escapeInvisible,
  writePayload,
} from './tool-call-text'
import {
  containsFocus,
  getActiveElement,
  useAutoDisclosure,
} from './use-auto-disclosure'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

/*
 * One tool call: name and status, input and result in a disclosure, and one
 * decision per request for approval. The rules T1 to T10 cited below are in
 * docs/components/tool-call-spec.md.
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostToolCallProps & /* @vue-ignore */ GhostHostAttributes<'div'>
  >(),
  {
    status: 'pending',
    // Explicit `undefined` keeps Vue from casting an omitted boolean to `false`.
    open: undefined,
    defaultOpen: undefined,
    messages: () => ({}),
  },
)

const configMessages = useConfigMessages('toolCall', () => props.messages)

const emit = defineEmits<GhostToolCallEmits>()

defineSlots<GhostToolCallSlots>()

/** A result with more lines than this is folded. */
const OUTPUT_FOLD_LINES = 20

const STATUS_TEXT: Readonly<Record<GhostToolCallStatus, string>> = {
  pending: 'Pending',
  'awaiting-approval': 'Needs approval',
  running: 'Running',
  complete: 'Complete',
  failed: 'Failed',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}

/** Tones of the themed badge. Neutral ones have none. */
const STATUS_TONE: Readonly<Partial<Record<GhostToolCallStatus, string>>> = {
  'awaiting-approval': 'warning',
  running: 'accent',
  complete: 'success',
  failed: 'danger',
}

const text = computed((): GhostToolCallMessages => ({
  status: (status) => STATUS_TEXT[status],
  input: 'Input',
  noInput: 'No input',
  output: 'Result',
  error: 'Error',
  unreadable: 'This value cannot be shown.',
  approve: 'Approve',
  reject: 'Reject',
  approvalLabel: (name) => `Approval for ${name}`,
  approveLabel: (name) => `Approve ${name}`,
  rejectLabel: (name) => `Reject ${name}`,
  payloadLabel: (section, name) => `${section} of ${name}`,
  code: {},
  ...configMessages.value,
}))

const attrs = useAttrs()
const root = useTemplateRef<HTMLElement>('root')
const approval = useTemplateRef<HTMLElement>('approval')
const trigger = useTemplateRef<GhostCollapsibleTriggerExposed>('trigger')
const content = useTemplateRef<GhostCollapsibleContentExposed>('content')

const awaiting = computed(() => props.status === 'awaiting-approval')

// ------------------------------------------------------------------ approval

let requestCount = 0

/** One request for approval (T5). Its functions decide nothing but itself. */
function createRequest() {
  requestCount += 1
  const id = requestCount
  const decision = shallowRef<GhostToolCallDecision>()

  function decide(next: GhostToolCallDecision): void {
    const isCurrent = request.value.id === id && awaiting.value
    if (!isCurrent || decision.value) return
    decision.value = next
    emit('decide', { callId: props.callId, decision: next, input: props.input })
  }

  return {
    /** Key of the approval group, so each request has its own buttons (T6). */
    id,
    decision,
    approve: () => {
      decide('approve')
    },
    reject: () => {
      decide('reject')
    },
  }
}

const request = shallowRef(createRequest())

// They stay in place and keep focus, so not the native `disabled`.
const settledAttrs = computed(() =>
  request.value.decision.value
    ? { 'aria-disabled': 'true' as const, 'data-state': 'disabled' }
    : {},
)

const guardHeldKey = createHeldKeyGuard()

/** The second click of a double click was meant for what was there before (T6). */
function onlyFirstClick(event: MouseEvent, decide: () => void): void {
  if (event.detail <= 1) decide()
}

// ------------------------------------------------------------------- details

// Typed: `withDefaults` drops the `undefined` it was given.
const openProp = (): boolean | undefined => props.open
const defaultOpen = (): boolean | undefined => props.defaultOpen
const initialOpen = () => defaultOpen() ?? awaiting.value

/** Whether the current request opened the details, which then close after it. */
let openedByRequest = awaiting.value && defaultOpen() === undefined

const call = computed(() => ({ id: props.callId, awaiting: awaiting.value }))

const {
  isOpen,
  chosen,
  toggle,
  request: requestOpen,
  focusInside,
} = useAutoDisclosure({
  open: openProp,
  initialOpen,
  onOpenChange: (open) => {
    emit('update:open', open)
  },
  contentElement: () => content.value?.element,
  signal: call,
  // Runs before the update is rendered, so the old call's elements are there.
  onSignal(next, previous) {
    const isNewCall = next.id !== previous.id
    if (
      containsFocus(approval.value) ||
      (isNewCall && containsFocus(content.value?.element))
    ) {
      void moveLostFocus()
    }
    if (next.awaiting) request.value = createRequest()

    if (isNewCall) {
      chosen.value = false
      openedByRequest = next.awaiting && defaultOpen() === undefined
      requestOpen(initialOpen())
    } else if (next.awaiting) {
      chosen.value = false
      openedByRequest = !isOpen.value
      requestOpen(true)
    } else if (openedByRequest && !chosen.value && !focusInside()) {
      requestOpen(false)
    }
  },
})

if (openProp() !== undefined) {
  openedByRequest = false
  onMounted(() => {
    if (!isOpen.value && initialOpen() && awaiting.value) {
      openedByRequest = true
      requestOpen(true)
    }
  })
}

/** The element with focus is about to go away (T7, T8). */
async function moveLostFocus(): Promise<void> {
  await nextTick()
  if (!root.value) return
  const active = getActiveElement(root.value)
  // The app may have moved it somewhere better by now.
  if (active === null || active === active.ownerDocument.body) {
    trigger.value?.focus()
  }
}

let hadDetails = false

/** Whether to render the button. Once there, it stays, so focus on it does too. */
function hasDetails(): boolean {
  hadDetails ||=
    awaiting.value || props.input !== undefined || props.output !== undefined
  return hadDetails
}

// ------------------------------------------------------------------- payload

const shownName = computed(() => escapeInvisible(props.name))

const writtenInput = computed(() => write('input', escapeInvisible))
const writtenOutput = computed(() => write('output', escapeBidiControls))

function write(prop: 'input' | 'output', escape: (text: string) => string) {
  const written = writePayload(props[prop])
  if (written !== undefined) return escape(written)
  if (process.env.NODE_ENV !== 'production') {
    logGhostCode('GHOST181', { name: props.name, prop })
  }
  return text.value.unreadable
}

/**
 * Reads while the details are open, and repeats the last answer while they
 * close and after. So text is made only for open details, and what is shown
 * does not change while it slides away. `undefined` until they first open.
 */
function whileOpen<Value>(read: () => Value): () => Value | undefined {
  let last: Value | undefined
  return () => {
    if (isOpen.value) last = read()
    return last
  }
}

const shownSections = whileOpen(() => ({
  input: props.input !== undefined,
  output: props.output !== undefined,
}))
const shownInput = whileOpen(() => writtenInput.value)
const shownOutput = whileOpen(() => writtenOutput.value)

const outputTitle = computed(() =>
  props.status === 'failed' ? text.value.error : text.value.output,
)

// Slots get the text through a getter, so it is made only if they read it.
const inputSlotProps = {
  get value() {
    return props.input
  },
  get text() {
    return writtenInput.value
  },
}
const outputSlotProps = {
  get value() {
    return props.output
  },
  get text() {
    return writtenOutput.value
  },
  get status() {
    return props.status
  },
}

// -------------------------------------------------------------------- render

// The themed wrapper marks the root. The parts need the mark too: it turns on
// the animated panel.
const partAttrs = computed(() =>
  'data-themed' in attrs ? { 'data-themed': '' } : {},
)

defineExpose<GhostToolCallExposed>({
  get element() {
    return root.value
  },
  focus(options?: FocusOptions) {
    trigger.value?.focus(options)
  },
  blur() {
    trigger.value?.blur()
  },
})
</script>

<template>
  <div
    v-bind="{ ...attrs, class: ['ghost-tool-call', attrs.class] }"
    ref="root"
    data-part="root"
    :data-status="status"
    :data-state="hasDetails() ? (isOpen ? 'open' : 'closed') : undefined"
  >
    <GhostCollapsible v-if="hasDetails()" :open="isOpen" @update:open="toggle">
      <GhostCollapsibleTrigger
        ref="trigger"
        v-bind="partAttrs"
        @keydown="guardHeldKey"
      >
        <span data-part="name">
          <slot
            name="label"
            v-bind="{ name: shownName, status, open: isOpen }"
            >{{ shownName }}</slot
          >
        </span>
        <span :style="visuallyHiddenStyle">, </span>
        <GhostBadge data-part="status" :data-tone="STATUS_TONE[status]">{{
          text.status(status)
        }}</GhostBadge>
      </GhostCollapsibleTrigger>
      <GhostCollapsibleContent
        ref="content"
        data-variant="plain"
        v-bind="partAttrs"
      >
        <!-- By call id, so another call has no copied or unfolded state. -->
        <div v-if="shownSections()" :key="callId" data-part="payload">
          <div v-if="shownSections()?.input" data-part="input">
            <slot name="input" v-bind="inputSlotProps">
              <ToolCallPayload
                :code="shownInput() ?? ''"
                :title="text.input"
                :label="text.payloadLabel(text.input, shownName)"
                :messages="text.code"
              />
            </slot>
          </div>
          <div v-if="shownSections()?.output" data-part="output">
            <slot name="output" v-bind="outputSlotProps">
              <ToolCallPayload
                :code="shownOutput() ?? ''"
                :title="outputTitle"
                :label="text.payloadLabel(outputTitle, shownName)"
                :messages="text.code"
                :fold-lines="OUTPUT_FOLD_LINES"
              />
            </slot>
          </div>
          <template
            v-if="!shownSections()?.input && !shownSections()?.output"
            >{{ text.noInput }}</template
          >
        </div>
      </GhostCollapsibleContent>
    </GhostCollapsible>
    <div v-else data-part="label">
      <span data-part="name">
        <slot name="label" v-bind="{ name: shownName, status, open: false }">{{
          shownName
        }}</slot>
      </span>
      <span :style="visuallyHiddenStyle">, </span>
      <GhostBadge data-part="status" :data-tone="STATUS_TONE[status]">{{
        text.status(status)
      }}</GhostBadge>
    </div>
    <div
      v-if="awaiting"
      :key="request.id"
      ref="approval"
      data-part="approval"
      role="group"
      :aria-label="text.approvalLabel(shownName)"
      :data-decision="request.decision.value"
    >
      <slot
        name="approval"
        :approve="request.approve"
        :reject="request.reject"
        :decided="request.decision.value !== undefined"
      >
        <GhostButton
          data-part="approve"
          data-size="sm"
          :aria-label="text.approveLabel(shownName)"
          v-bind="settledAttrs"
          @click="onlyFirstClick($event, request.approve)"
          @keydown="guardHeldKey"
          >{{ text.approve }}</GhostButton
        >
        <GhostButton
          data-part="reject"
          data-size="sm"
          data-tone="neutral"
          :aria-label="text.rejectLabel(shownName)"
          v-bind="settledAttrs"
          @click="onlyFirstClick($event, request.reject)"
          @keydown="guardHeldKey"
          >{{ text.reject }}</GhostButton
        >
      </slot>
    </div>
    <ToolCallFooter>
      <slot name="footer" :status="status" />
    </ToolCallFooter>
  </div>
</template>
