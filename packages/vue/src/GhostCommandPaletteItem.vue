<script
  setup
  lang="ts"
  generic="TTarget extends GhostCommandPaletteItemElement = 'div'"
>
import {
  computed,
  inject,
  nextTick,
  onMounted,
  onUnmounted,
  useAttrs,
  useTemplateRef,
  watch,
} from 'vue'

import { disabledClickGuard } from './disabled-click-guard'
import {
  commandPaletteHighlightFirstKey,
  injectCommandPaletteContext,
} from './command-palette-context'
import { logGhostCode } from './dev-codes'
import {
  createDialogPartExposed,
  resolveDialogHtmlElement,
} from './dialog-shared'
import type {
  GhostCommandPaletteItemElement,
  GhostCommandPaletteItemExposed,
} from './ghost-command-palette'
import type { GhostAsAttributes } from './ghost-host-attributes'
import { movedPointer } from './moved-pointer'
import { createRegistrationOwner } from './registration-owner'
import { useGhostId } from './use-ghost-id'

defineOptions({ inheritAttrs: false })

const {
  id,
  // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- keeps the default in the manifest
  disabled = false,
  // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- satisfies vue/require-default-prop
  textValue = undefined,
  // eslint-disable-next-line @typescript-eslint/no-useless-default-assignment -- satisfies vue/require-default-prop
  as = undefined,
} = defineProps<
  {
    /** Stable command identity, unique within the palette; emitted on `command`. */
    id: string
    /** Excluded from highlight and activation. */
    disabled?: boolean
    /** Plain-text label for assistive technology; falls back to the item's text. */
    textValue?: string | undefined
    /** Tag name or component rendered for the option. */
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents -- keeps `h()` working, see docs/standards/typescript.md#polymorphic-as
    as?: TTarget | GhostCommandPaletteItemElement | undefined
  } & /* @vue-ignore */ GhostAsAttributes<
    TTarget,
    'div',
    'id' | 'disabled' | 'textValue' | 'as'
  >
>()

const context = injectCommandPaletteContext('GhostCommandPaletteItem')
const highlightFirst = inject(commandPaletteHighlightFirstKey, () => false)

const attrs = useAttrs()
const hostRef = useTemplateRef('host')
// The `id` prop is the command identity, not the DOM id: the element gets a
// generated id so `aria-activedescendant` stays valid for any command string.
const optionId = useGhostId('ghost-command-palette-item')

const element = computed(() => resolveDialogHtmlElement(hostRef.value))

const resolvedTextValue = computed(() => {
  if (textValue) {
    return textValue
  }
  return element.value?.textContent.trim() ?? id
})

function getElement(): HTMLElement | null {
  return element.value
}

const owner = createRegistrationOwner(context.registerItem)
let registeredId: string | null = null
let mounted = false
// A parent can remove this item before the tick after its mount. Registering then
// would leave an item that nothing removes and the keyboard can run.
let unmounted = false

function register(id: string): void {
  if (process.env.NODE_ENV !== 'production' && context.isItemRegistered(id)) {
    logGhostCode('GHOST012', { id })
  }
  context.registerItem(
    id,
    resolvedTextValue.value,
    disabled,
    optionId.value,
    getElement,
  )
  owner.claim(id)
  registeredId = id
}

function unregister(): void {
  if (registeredId !== null && owner.release(registeredId)) {
    context.unregisterItem(registeredId)
  }
  registeredId = null
}

function syncRegistration(): void {
  if (!mounted) {
    return
  }
  if (registeredId !== id) {
    unregister()
    register(id)
    return
  }
  context.setItemTextValue(id, resolvedTextValue.value)
  context.setItemDisabled(id, disabled)
}

watch(
  () => [id, disabled] as const,
  () => {
    syncRegistration()
  },
)

watch(
  resolvedTextValue,
  () => {
    syncRegistration()
  },
  { flush: 'post' },
)

// Registration waits a tick after mount, like GhostComboboxOption, so slot
// text is rendered before the fallback text value is read.
onMounted(() => {
  void nextTick(() => {
    if (!unmounted) {
      mounted = true
      syncRegistration()
    }
  })
})

onUnmounted(() => {
  mounted = false
  unmounted = true
  unregister()
})

const isHighlighted = computed(() => context.activeItemId.value === id)

const itemAttrs = computed(() => {
  const itemDisabled = context.isItemDisabled(id)
  return {
    ...attrs,
    ...disabledClickGuard(itemDisabled),
    id: optionId.value,
    role: 'option',
    // There is no committed selection (no `modelValue`). Following the APG
    // list-autocomplete example, only the highlighted option reports
    // `aria-selected="true"`; it never persists across highlight changes.
    'aria-selected': isHighlighted.value ? 'true' : 'false',
    'aria-disabled': itemDisabled ? 'true' : undefined,
    'data-part': 'item',
    'data-state': itemDisabled
      ? 'disabled'
      : isHighlighted.value
        ? 'active'
        : undefined,
    'data-highlighted': isHighlighted.value ? '' : undefined,
    'data-value': id,
    class: ['ghost-command-palette-item', attrs.class],
  }
})

// Prevents the press from moving focus off the input (APG combobox).
function handleMouseDown(event: MouseEvent): void {
  event.preventDefault()
}

function handleClick(event: MouseEvent): void {
  if (event.button !== 0 || context.isItemDisabled(id)) {
    return
  }
  context.activateCommand(id)
}

// Whether the list moved this item under a pointer that rests.
let cameToPointer = false

function handlePointerEnter(event: PointerEvent): void {
  cameToPointer = !movedPointer(event)
}

function handlePointerMove(event: PointerEvent): void {
  // WebKit also reports a move when the list scrolls under the pointer. That is
  // no choice, and must not take the highlight from the first item.
  cameToPointer = !movedPointer(event) && cameToPointer
  if (context.isItemDisabled(id) || (cameToPointer && highlightFirst())) {
    return
  }
  context.setActiveItem(id)
}

defineExpose<GhostCommandPaletteItemExposed>(
  createDialogPartExposed(() => element.value),
)
</script>

<template>
  <component
    :is="as ?? 'div'"
    ref="host"
    v-bind="itemAttrs"
    @mousedown="handleMouseDown"
    @click="handleClick"
    @pointerenter="handlePointerEnter"
    @pointermove="handlePointerMove"
  >
    <slot />
  </component>
</template>
