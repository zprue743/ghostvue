<script
  setup
  lang="ts"
  generic="TTarget extends GhostCommandPaletteInputElement = 'input'"
>
import {
  computed,
  inject,
  onUnmounted,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import {
  commandPaletteHighlightFirstKey,
  injectCommandPaletteContext,
} from './command-palette-context'
import { resolveDialogHtmlElement } from './dialog-shared'
import type {
  GhostCommandPaletteInputElement,
  GhostCommandPaletteInputExposed,
} from './ghost-command-palette'
import type { GhostAsAttributes } from './ghost-host-attributes'
import { invokeAttrHandler } from './invoke-attr-handler'
import { isImeComposing } from './is-ime-composing'

defineOptions({ inheritAttrs: false })

// eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
const { as = 'input', disabled = false } = defineProps<
  {
    /** Tag name or component rendered for the query field. */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- keeps `h()` working, see docs/standards/typescript.md#polymorphic-as
    as?: TTarget | GhostCommandPaletteInputElement
    /** Disables typing and activation from this input. */
    disabled?: boolean
  } & /* @vue-ignore */ GhostAsAttributes<TTarget, 'input', 'as' | 'disabled'>
>()

const context = injectCommandPaletteContext('GhostCommandPaletteInput')
const highlightFirst = inject(commandPaletteHighlightFirstKey, () => false)

/*
 * Typed text that the parent has not applied: it is late, or it keeps another
 * query. With `highlightFirst` every keystroke renders the input, and the query
 * in its place would delete what the person types.
 */
let typedText: string | undefined
watch(
  [context.searchValue, context.isOpen],
  () => {
    typedText = undefined
  },
  { flush: 'sync' },
)

const attrs = useAttrs()
const hostRef = useTemplateRef('host')

const element = computed(() => resolveDialogHtmlElement(hostRef.value))
const isNativeInput = computed(() => as === 'input' || attrs['type'] === 'text')
const isComponentHost = computed(() => typeof as !== 'string')
const isEffectivelyDisabled = computed(() => disabled || context.disabled.value)

const inputId = computed(() => {
  const custom = attrs['id']
  return typeof custom === 'string' && custom.length > 0
    ? custom
    : context.inputId.value
})

watch(
  () => attrs['id'],
  (id) => {
    context.setInputId(typeof id === 'string' && id.length > 0 ? id : null)
  },
  { immediate: true },
)

watch(
  element,
  (el) => {
    context.setInputElement(el)
  },
  { immediate: true, flush: 'post' },
)

onUnmounted(() => {
  context.setInputElement(null)
  context.setInputId(null)
})

function hasName(): boolean {
  return (
    attrs['aria-label'] !== undefined || attrs['aria-labelledby'] !== undefined
  )
}

const inputAttrs = computed(() => {
  const rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    if (
      key !== 'id' &&
      key !== 'type' &&
      key !== 'role' &&
      key !== 'value' &&
      key !== 'class' &&
      key !== 'onInput' &&
      key !== 'onKeydown'
    ) {
      rest[key] = value
    }
  }

  const dialog = context.dialog
  const base: Record<string, unknown> = {
    ...rest,
    id: inputId.value,
    role: 'combobox',
    'aria-autocomplete': 'list',
    'aria-haspopup': 'listbox',
    // The listbox is held open for as long as the palette (and therefore
    // this input) is mounted.
    'aria-expanded': String(context.isOpen.value),
    'aria-controls': context.listId.value,
    'aria-activedescendant': context.activeDescendantId.value,
    // Without its own name the input reuses the palette title, so the
    // combobox and the listbox labelled by it are never anonymous.
    'aria-labelledby':
      !hasName() && dialog.titleRegistered.value
        ? dialog.titleId.value
        : attrs['aria-labelledby'],
    'data-part': 'input',
    'data-state': context.isOpen.value ? 'open' : 'closed',
    autocomplete: attrs['autocomplete'] ?? 'off',
    class: ['ghost-command-palette-input', attrs.class],
  }

  if (isNativeInput.value || isComponentHost.value) {
    if (isNativeInput.value) {
      base['type'] = attrs['type'] ?? 'text'
    }
    // Read first, so that a new query always renders.
    const query = context.searchValue.value
    base['value'] = typedText ?? query
    base['disabled'] = isEffectivelyDisabled.value
  } else {
    base['tabindex'] =
      attrs['tabindex'] ?? (isEffectivelyDisabled.value ? undefined : 0)
    base['aria-disabled'] = isEffectivelyDisabled.value ? 'true' : undefined
  }

  return base
})

function handleInput(event: Event): void {
  if (isEffectivelyDisabled.value) {
    return
  }
  invokeAttrHandler(attrs['onInput'], event)
  if (event.defaultPrevented) {
    return
  }
  const target = event.target
  const value =
    target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
      ? target.value
      : ''
  if (highlightFirst()) {
    typedText = value
  }
  context.setSearchFromInput(value)
}

/*
 * Copied from GhostComboboxInput's `handleKeydown` (spec: Keyboard
 * interaction) rather than importing that part, so the palette mounts no
 * combobox chrome. Differences are deliberate:
 *
 * - The list is always open while the input exists, so arrows never open it.
 * - Enter activates the highlighted command through `activateCommand`, never
 *   the combobox `select()`, so the query and selection stay untouched.
 * - Escape only clears the highlight and leaves the event un-prevented, so
 *   the content's dismissable layer closes the palette (or the topmost nested
 *   layer) according to `closeOnEscape`.
 *
 * The IME guard matches the combobox: while composing, arrows, Home/End,
 * Enter, and Escape belong to the input method.
 *
 * Arrows, Home and End with Alt, Control or Command edit text or belong to the
 * browser, and Shift+Home / Shift+End select text. The combobox keeps
 * Alt+Arrow because it opens a closed list.
 */
function handleKeydown(event: KeyboardEvent): void {
  if (isEffectivelyDisabled.value) {
    return
  }
  invokeAttrHandler(attrs['onKeydown'], event)
  if (event.defaultPrevented || isImeComposing(event)) {
    return
  }

  if (
    (event.altKey || event.ctrlKey || event.metaKey) &&
    event.key !== 'Enter' &&
    event.key !== 'Escape'
  ) {
    return
  }

  if (event.shiftKey && (event.key === 'Home' || event.key === 'End')) {
    return
  }

  switch (event.key) {
    case 'Escape':
      context.setActiveItem(undefined)
      return
    case 'ArrowDown':
      event.preventDefault()
      context.moveActive(1)
      return
    case 'ArrowUp':
      event.preventDefault()
      context.moveActive(-1)
      return
    case 'Home':
      event.preventDefault()
      context.moveActiveFirst()
      return
    case 'End':
      event.preventDefault()
      context.moveActiveLast()
      return
    case 'Enter': {
      const active = context.activeItemId.value
      if (active) {
        event.preventDefault()
        context.activateCommand(active)
      }
      return
    }
    default:
      return
  }
}

defineExpose<GhostCommandPaletteInputExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    element.value?.focus(options)
  },
  blur() {
    element.value?.blur()
  },
})
</script>

<template>
  <component
    :is="as"
    ref="host"
    v-bind="inputAttrs"
    @input="handleInput"
    @keydown="handleKeydown"
  />
</template>
