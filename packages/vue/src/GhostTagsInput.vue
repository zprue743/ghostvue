<script setup lang="ts">
import {
  computed,
  inject,
  mergeProps,
  nextTick,
  ref,
  useAttrs,
  useTemplateRef,
  watch,
  watchPostEffect,
} from 'vue'

import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { useNativeFormReset } from './form-reset'
import { useConfigMessages } from './ghost-config-provider'
import { ghostFieldContextKey } from './ghost-field'
import type { GhostHostAttributes } from './ghost-host-attributes'
import type {
  GhostTagsInputExposed,
  GhostTagsInputMessages,
  GhostTagsInputProps,
} from './ghost-tags-input'
import { isImeComposing } from './is-ime-composing'
import { resolveTextDirection } from './text-direction'
import { useControllableState } from './use-controllable-state'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostTagsInputProps &
      /* @vue-ignore */ GhostHostAttributes<
        'input',
        'disabled' | 'name' | 'readonly' | 'required'
      >
  >(),
  {
    defaultValue: () => [],
    delimiters: () => [],
    disabled: false,
    readonly: false,
    required: false,
    invalid: false,
  },
)

const configMessages = useConfigMessages('tagsInput', () => props.messages)
const emit = defineEmits<{ 'update:modelValue': [value: string[]] }>()
defineSlots<{ tag(props: { value: string }): unknown }>()

const attrs = useAttrs()
const field = inject(ghostFieldContextKey, null)
const root = useTemplateRef<HTMLElement>('root')
const listElement = useTemplateRef<HTMLUListElement>('list')
const element = useTemplateRef<HTMLInputElement>('element')

const defaultMessages: GhostTagsInputMessages = {
  required: 'Add at least one tag.',
  removeLabel: (value) => `Remove ${value}`,
  added: (values) =>
    values.length === 1
      ? `${values[0] ?? ''} added.`
      : `${String(values.length)} tags added.`,
  removed: (value) => `${value} removed.`,
  duplicate: (value) => `${value} already exists.`,
}

function normalize(values: readonly string[] = []): string[] {
  const unique = new Set<string>()
  for (const value of values) {
    const trimmed = value.trim()
    if (trimmed) unique.add(trimmed)
  }
  return [...unique]
}

const initial = normalize(props.defaultValue)
const model = useControllableState<readonly string[]>({
  prop: () => props.modelValue,
  defaultValue: initial,
  onChange: (next) => {
    emit('update:modelValue', [...next])
  },
})
const tags = computed(() => normalize(model.value))
const editable = computed(() => !props.disabled && !props.readonly)
const draft = ref('')
const composing = ref(false)
const status = ref('')
const focusedTag = ref<string | null>(null)
let draftVersion = 0
let announcementVersion = 0
let pending = false
let resetVersion = 0

function updateDraft(value: string): void {
  draftVersion++
  draft.value = value
}

function handleInput(event: InputEvent | CompositionEvent): void {
  const entry = element.value
  if (!entry) return
  // Android's on-screen keyboards report no usable key name, so a separator
  // they append shows only in the text. `onEntryKey` prevents this input for
  // keyboards that do name the key.
  if (
    'inputType' in event &&
    event.inputType === 'insertText' &&
    !event.isComposing &&
    entry.selectionStart === entry.value.length &&
    props.delimiters.some(
      (delimiter) => entry.value === draft.value + delimiter,
    )
  ) {
    // The draft never held the separator, so Vue has nothing to patch.
    entry.value = draft.value
    commit(draft.value.trim())
  } else {
    updateDraft(entry.value)
  }
}

function onCompositionEnd(event: CompositionEvent): void {
  composing.value = false
  handleInput(event)
}

function canEdit(): boolean {
  return (
    editable.value &&
    !composing.value &&
    !!element.value &&
    !element.value.matches(':disabled')
  )
}

function message<K extends keyof GhostTagsInputMessages>(
  key: K,
): GhostTagsInputMessages[K] {
  return configMessages.value?.[key] ?? defaultMessages[key]
}

function removeLabel(value: string): string {
  return (
    message('removeLabel')(value).trim() || defaultMessages.removeLabel(value)
  )
}

async function announce(text: string): Promise<void> {
  const version = ++announcementVersion
  // A repeated duplicate needs a DOM change to be announced a second time.
  if (text && status.value === text) {
    status.value = ''
    await nextTick()
  }
  if (version === announcementVersion) status.value = text
}

watchPostEffect(() => {
  const missing = props.required && editable.value && tags.value.length === 0
  element.value?.setCustomValidity(
    missing ? message('required').trim() || defaultMessages.required : '',
  )
})

async function edit(
  change: { added: string[] } | { removed: string },
): Promise<void> {
  if (pending) return
  pending = true
  const previousTags = new Set(tags.value)
  const previousDraft = draftVersion
  const previousReset = resetVersion
  try {
    model.value =
      'added' in change
        ? [...tags.value, ...change.added]
        : tags.value.filter((tag) => tag !== change.removed)
    // Also without a parent value: an empty `v-model` can get one right now.
    await nextTick()
    if (resetVersion !== previousReset) return

    // The rendered model is authoritative. A parent can reject, transform, or
    // reorder a proposal, so any tag that is new in the list counts.
    if ('added' in change) {
      const added = tags.value.filter((tag) => !previousTags.has(tag))
      if (!added.length) return
      if (draftVersion === previousDraft) updateDraft('')
      void announce(message('added')(added))
    } else if (!tags.value.includes(change.removed)) {
      void announce(message('removed')(change.removed))
    }
  } finally {
    pending = false
  }
}

function commit(value: string): void {
  if (pending || !value) return
  if (tags.value.includes(value)) {
    void announce(message('duplicate')(value))
  } else {
    void edit({ added: [value] })
  }
}

function remove(value: string): void {
  if (canEdit() && tags.value.includes(value)) void edit({ removed: value })
}

function isShortcut(event: KeyboardEvent): boolean {
  return (
    event.defaultPrevented ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    isImeComposing(event)
  )
}

function keys() {
  const rtl = resolveTextDirection(element.value) === 'rtl'
  return {
    towardTags: rtl ? 'ArrowRight' : 'ArrowLeft',
    towardEntry: rtl ? 'ArrowLeft' : 'ArrowRight',
  }
}

function tagButtons(): HTMLButtonElement[] {
  return Array.from(
    listElement.value?.querySelectorAll<HTMLButtonElement>(
      ':scope > [data-part="tag"] > button[data-part="remove"]',
    ) ?? [],
  )
}

function focusTag(index: number): void {
  tagButtons()[index]?.focus()
}

function onEntryKey(event: KeyboardEvent): void {
  if (
    !canEdit() ||
    isShortcut(event) ||
    !(event.currentTarget instanceof HTMLInputElement)
  )
    return
  const { value, selectionStart, selectionEnd } = event.currentTarget
  if (event.key === 'Enter') {
    const tag = value.trim()
    if (tag) {
      event.preventDefault()
      commit(tag)
    }
  } else if (
    (event.key === ',' || event.key === ';') &&
    props.delimiters.includes(event.key) &&
    selectionStart === value.length &&
    selectionEnd === value.length
  ) {
    event.preventDefault()
    commit(value.trim())
  } else if (
    !event.shiftKey &&
    !value &&
    selectionStart === selectionEnd &&
    tags.value.length &&
    (event.key === 'Backspace' || event.key === keys().towardTags)
  ) {
    event.preventDefault()
    focusTag(tags.value.length - 1)
  }
}

function handlePaste(event: ClipboardEvent): void {
  if (
    event.defaultPrevented ||
    !canEdit() ||
    !(event.currentTarget instanceof HTMLInputElement)
  )
    return
  const text = event.clipboardData?.getData('text')
  // A native text field would turn the line breaks of a pasted list into
  // spaces. One line that only ends with a break is a copied cell.
  if (
    !text ||
    (text.split(/[\r\n]/).filter((line) => line.trim()).length < 2 &&
      !props.delimiters.some((delimiter) => text.includes(delimiter)))
  )
    return
  event.preventDefault()
  if (pending) return

  const { value, selectionStart, selectionEnd } = event.currentTarget
  const replacement =
    value.slice(0, selectionStart ?? value.length) +
    text +
    value.slice(selectionEnd ?? value.length)
  // Besides line breaks, this character class holds only the two literal
  // public delimiters.
  const tokens = normalize(
    replacement.split(new RegExp(`[\\r\\n${props.delimiters.join('')}]`)),
  )
  const existing = new Set(tags.value)
  const added = tokens.filter((token) => !existing.has(token))
  if (added.length) {
    void edit({ added })
  } else {
    const duplicate = tokens.find((token) => existing.has(token))
    if (duplicate !== undefined) void announce(message('duplicate')(duplicate))
  }
}

function onRemoveKey(event: KeyboardEvent, value: string, index: number): void {
  if (!canEdit() || isShortcut(event) || event.shiftKey) return
  const { towardTags, towardEntry } = keys()
  if (event.key === 'Backspace' || event.key === 'Delete') {
    event.preventDefault()
    remove(value)
  } else if (event.key === 'Home' || event.key === towardTags) {
    event.preventDefault()
    focusTag(event.key === 'Home' ? 0 : index - 1)
  } else if (event.key === 'End' || event.key === towardEntry) {
    event.preventDefault()
    if (event.key === 'End' || index === tags.value.length - 1) {
      element.value?.focus()
    } else {
      focusTag(index + 1)
    }
  }
}

function handleFocusout(event: FocusEvent): void {
  if (
    !(event.relatedTarget instanceof Node) ||
    !root.value?.contains(event.relatedTarget)
  ) {
    focusedTag.value = null
  }
}

watch([tags, editable], async ([, canRemove], [previousTags]) => {
  const entry = element.value
  if (!entry) return

  // Capture real focus before Vue removes or moves a keyed button. Wait for
  // the entire flush, including the focusout a browser may fire during removal.
  const doc = entry.ownerDocument
  const active = doc.activeElement
  const index = tagButtons().findIndex((button) => button === active)
  const value = previousTags[index]
  if (value === undefined) return

  await nextTick()
  if (element.value !== entry || doc.activeElement !== doc.body) return
  if (entry.matches(':disabled')) {
    focusedTag.value = null
    return
  }
  if (!canRemove || tags.value.length === 0) {
    entry.focus()
    return
  }
  const nextIndex = tags.value.indexOf(value)
  focusTag(
    nextIndex === -1 ? Math.min(index, tags.value.length - 1) : nextIndex,
  )
})

useNativeFormReset(
  () => element.value,
  (owner) => {
    if (element.value?.form !== owner) return
    resetVersion++
    updateDraft('')
    composing.value = false
    void announce('')
    if (
      tags.value.length !== initial.length ||
      tags.value.some((value, index) => value !== initial[index])
    ) {
      model.value = [...initial]
    }
  },
)

function inputAttrs() {
  const rest = { ...attrs }
  delete rest.class
  delete rest.style
  delete rest['dir']
  // Styling hooks of the themed wrapper belong on the root.
  delete rest['data-themed']
  delete rest['data-size']
  const describedBy =
    typeof rest['aria-describedby'] === 'string' ? rest['aria-describedby'] : ''
  const ids = [describedBy, field?.ariaDescribedBy.value]
    .filter(Boolean)
    .join(' ')
    .trim()
  return mergeProps(rest, {
    'aria-describedby': ids
      ? [...new Set(ids.split(/\s+/))].join(' ')
      : undefined,
    'aria-invalid': props.invalid ? true : rest['aria-invalid'],
    'aria-required': props.required && editable.value ? true : undefined,
    onInput: handleInput,
    onKeydown: onEntryKey,
    onPaste: handlePaste,
    onCompositionstart: () => {
      composing.value = true
    },
    onCompositionend: onCompositionEnd,
  })
}

function formId(): string | undefined {
  return typeof attrs['form'] === 'string' ? attrs['form'] : undefined
}

defineExpose<GhostTagsInputExposed>({
  get element() {
    return element.value
  },
  focus() {
    element.value?.focus()
  },
  blur() {
    element.value?.blur()
  },
})
</script>

<template>
  <div
    ref="root"
    class="ghost-tags-input"
    :class="attrs.class"
    :style="attrs.style"
    :dir="typeof attrs['dir'] === 'string' ? attrs['dir'] : undefined"
    :data-themed="attrs['data-themed']"
    :data-size="attrs['data-size']"
    data-part="root"
    :data-disabled="disabled ? '' : undefined"
    :data-readonly="readonly ? '' : undefined"
    :data-invalid="invalid ? '' : undefined"
    @focusout="handleFocusout"
  >
    <ul v-if="tags.length" ref="list" data-part="list" role="list">
      <li v-for="(tag, index) in tags" :key="tag" data-part="tag">
        <span
          ><slot name="tag" :value="tag">{{ tag }}</slot></span
        >
        <button
          v-if="!readonly"
          type="button"
          data-part="remove"
          :disabled="disabled"
          :aria-label="removeLabel(tag)"
          :tabindex="focusedTag === tag && editable ? 0 : -1"
          @focus="focusedTag = tag"
          @click="remove(tag)"
          @keydown="onRemoveKey($event, tag, index)"
        >
          <span aria-hidden="true">×</span>
        </button>
      </li>
    </ul>
    <input
      ref="element"
      v-bind="inputAttrs()"
      data-part="input"
      type="text"
      :value="draft"
      :disabled="disabled"
      :readonly="readonly"
      :tabindex="!editable || focusedTag === null ? 0 : -1"
      @focus="focusedTag = null"
    />
    <template v-if="name">
      <input
        v-for="tag in tags"
        :key="tag"
        type="hidden"
        :name="name"
        :form="formId()"
        :value="tag"
        :disabled="disabled"
      />
    </template>
    <GhostVisuallyHidden data-part="status" role="status" aria-atomic="true">{{
      status
    }}</GhostVisuallyHidden>
  </div>
</template>
