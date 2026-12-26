import {
  computed,
  inject,
  onMounted,
  onUnmounted,
  useAttrs,
  watch,
  type ComputedRef,
  type Ref,
} from 'vue'

import { disabledClickGuard } from './disabled-click-guard'
import { ghostFieldContextKey } from './ghost-field'
import { resolvePopoverHtmlElement } from './ghost-popover'
import { invokeAttrHandler } from './invoke-attr-handler'
import { createRegistrationOwner } from './registration-owner'

/** What a field that opens a small dialog shares with its trigger. */
export interface ComboboxDialogContext {
  isOpen: Readonly<Ref<boolean>>
  open: () => void
  close: () => void
  disabled: ComputedRef<boolean>
  required: ComputedRef<boolean>
  invalid: ComputedRef<boolean>
  defaultTriggerId: ComputedRef<string>
  defaultContentId: ComputedRef<string>
  /** Custom id of the open content. */
  contentId: Ref<string | null>
  triggerElement: Ref<HTMLElement | null>
  /** Names from the trigger that also name the dialog. */
  triggerLabel: Ref<ComboboxDialogLabel>
  /** Moves focus to where opening puts it. */
  focusContent: Ref<(() => void) | null>
}

export interface ComboboxDialogLabel {
  'aria-label'?: string | undefined
  'aria-labelledby'?: string | undefined
}

// Booleans arrive as `true` from GhostFieldControl or as strings from
// templates (`aria-invalid="true"`); `false`/`"false"` mean unset.
function isAriaTrue(value: unknown): boolean {
  return value === true || value === 'true' || value === ''
}

const filled = (value: unknown): string | undefined =>
  typeof value === 'string' && value ? value : undefined

const OWN_ATTRS = new Set([
  'id',
  'type',
  'role',
  'onClick',
  'onKeydown',
  'invalid',
  'required',
  'aria-invalid',
  'aria-required',
])

/**
 * The closed field of a value that is chosen in a dialog: a `combobox`, so
 * assistive technology reads the current value apart from the field's name.
 */
export function useComboboxDialogTrigger(
  context: ComboboxDialogContext,
  options: {
    host: Readonly<Ref<unknown>>
    as: () => unknown
    disabled: () => boolean
  },
) {
  const attrs = useAttrs()
  const element = computed(() => resolvePopoverHtmlElement(options.host.value))
  const isDisabled = computed(
    () => options.disabled() || context.disabled.value,
  )

  const owner = createRegistrationOwner(context)
  owner.claim('trigger')
  // The mount hook makes the element available as soon as the field is mounted;
  // the watcher alone would run one flush later.
  onMounted(() => {
    context.triggerElement.value = element.value
  })
  watch(
    element,
    (el) => {
      context.triggerElement.value = el
    },
    { flush: 'post' },
  )
  watch(
    () => [filled(attrs['aria-label']), filled(attrs['aria-labelledby'])],
    ([label, labelledby]) => {
      context.triggerLabel.value = {
        'aria-label': label,
        'aria-labelledby': labelledby,
      }
    },
    { immediate: true },
  )
  onUnmounted(() => {
    // A replacement trigger may already have registered.
    if (owner.release('trigger')) {
      context.triggerElement.value = null
      context.triggerLabel.value = {}
    }
  })

  // Called during render, because attributes are not reactive in a computed.
  function triggerAttrs(): Record<string, unknown> {
    const as = options.as()
    const isButton = as === 'button'
    const isTag = typeof as === 'string'
    const rest = Object.fromEntries(
      Object.entries(attrs).filter(([key]) => !OWN_ATTRS.has(key)),
    )
    // The field's state is combined with the root's own flags, so neither side
    // can clear the other.
    const invalid =
      context.invalid.value ||
      isAriaTrue(attrs['invalid']) ||
      isAriaTrue(attrs['aria-invalid'])
    const required =
      context.required.value ||
      isAriaTrue(attrs['required']) ||
      isAriaTrue(attrs['aria-required'])
    return {
      ...rest,
      ...disabledClickGuard(isDisabled.value),
      id: filled(attrs['id']) ?? context.defaultTriggerId.value,
      role: 'combobox',
      type: attrs['type'] ?? (isButton ? 'button' : undefined),
      disabled: isTag && !isButton ? undefined : isDisabled.value,
      tabindex:
        attrs['tabindex'] ??
        (isTag && !isButton && !isDisabled.value ? 0 : undefined),
      'aria-disabled':
        isTag && !isButton && isDisabled.value ? 'true' : undefined,
      'aria-haspopup': 'dialog',
      'aria-expanded': String(context.isOpen.value),
      'aria-controls':
        context.contentId.value ?? context.defaultContentId.value,
      'aria-invalid': invalid ? 'true' : undefined,
      'aria-required': required ? 'true' : undefined,
      'data-part': 'trigger',
      'data-state': context.isOpen.value ? 'open' : 'closed',
      'data-disabled': isDisabled.value ? '' : undefined,
    }
  }

  function handleClick(event: MouseEvent): void {
    if (isDisabled.value) {
      event.preventDefault()
      event.stopImmediatePropagation()
      return
    }
    invokeAttrHandler(attrs['onClick'], event)
    if (event.defaultPrevented) {
      return
    }
    if (context.isOpen.value) {
      context.close()
      return
    }
    // Safari does not focus a pressed button, and closing returns focus to
    // what had it before.
    element.value?.focus({ preventScroll: true })
    context.open()
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (isDisabled.value) {
      return
    }
    invokeAttrHandler(attrs['onKeydown'], event)
    if (event.defaultPrevented) {
      return
    }
    const isArrow = event.key === 'ArrowDown' || event.key === 'ArrowUp'
    if (!isArrow && event.key !== 'Enter' && event.key !== ' ') {
      return
    }
    if (!context.isOpen.value) {
      // Also stops the click that Enter causes on a native button, which would
      // close the content again.
      event.preventDefault()
      context.open()
    } else if (isArrow) {
      event.preventDefault()
      context.focusContent.value?.()
    } else if (!(element.value instanceof HTMLButtonElement)) {
      event.preventDefault()
      context.close()
    }
  }

  return { element, triggerAttrs, handleClick, handleKeydown }
}

/**
 * Names the dialog after its field, unless the consumer names it. Returns a
 * getter for the template, because attributes are not reactive in a computed.
 */
export function useComboboxDialogLabel(
  context: ComboboxDialogContext,
): () => ComboboxDialogLabel {
  const attrs = useAttrs()
  const field = inject(ghostFieldContextKey, null)

  return () => {
    if (attrs['aria-label'] || attrs['aria-labelledby']) return {}
    const label = context.triggerLabel.value
    // Not the trigger itself: its text is the choice.
    return label['aria-label'] || label['aria-labelledby']
      ? label
      : { 'aria-labelledby': field?.labelId.value }
  }
}
