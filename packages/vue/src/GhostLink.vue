<script setup lang="ts" generic="TTarget extends GhostLinkElement = 'a'">
import { computed, mergeProps, useAttrs, useTemplateRef } from 'vue'

import GhostVisuallyHidden from './GhostVisuallyHidden.vue'
import { useConfigField } from './ghost-config-provider'
import type { GhostAsAttributes } from './ghost-host-attributes'
import type { GhostLinkElement, GhostLinkExposed } from './ghost-link'
import { resolveGhostLinkHtmlElement } from './ghost-link'
import { useGhostLink } from './use-ghost-link'

defineOptions({
  inheritAttrs: false,
})

// Defaults are destructure defaults rather than `withDefaults`: with a type
// parameter in the `@vue-ignore` attributes, `withDefaults` cannot resolve the
// declared keys inside this component. See
// docs/standards/typescript.md#polymorphic-as.
const {
  // No default on purpose: a config provider may decide.
  as,
  // Vue already casts an absent Boolean prop to `false`, so the lint rule
  // sees these defaults as redundant; they keep the default in the manifest
  // and docs API table.
  /* eslint-disable @typescript-eslint/no-useless-default-assignment */
  disabled = false,
  external = false,
  /* eslint-enable @typescript-eslint/no-useless-default-assignment */
  newTabLabel = 'Opens in new tab',
} = defineProps<
  {
    // `| GhostLinkElement` keeps `h(Component, props)` and `mount()` working:
    // relating this generic SFC to a non-generic function type can infer a
    // single member of the constraint, which then rejects the props.
    // eslint-disable-next-line @typescript-eslint/no-duplicate-type-constituents, vue/require-default-prop -- see above
    as?: TTarget | GhostLinkElement | undefined
    disabled?: boolean
    external?: boolean
    newTabLabel?: string
  } & /* @vue-ignore */ GhostAsAttributes<
    TTarget,
    'a',
    'as' | 'disabled' | 'external' | 'newTabLabel',
    // `hostAttrs` drops the link's `href` and `useGhostLink` restores it only
    // on a native anchor, so a component target never receives it.
    'href'
  >
>()

// Optional, as in the other generic SFCs: a generic SFC is typed as a
// function whose context requires every declared slot, so required slots
// would make `h(GhostLink, props, () => 'Read')` a type error.
defineSlots<{
  default?(): unknown
  externalIndicator?(): unknown
}>()

const attrs = useAttrs()
const hostRef = useTemplateRef('host')

const element = computed(() => resolveGhostLinkHtmlElement(hostRef.value))

const hrefAttr = computed(() => {
  const value = attrs['href']
  return typeof value === 'string' && value.length > 0 ? value : undefined
})

const targetAttr = computed(() => {
  const value = attrs['target']
  return typeof value === 'string' ? value : undefined
})

const relAttr = computed(() => {
  const value = attrs['rel']
  return typeof value === 'string' ? value : undefined
})

const resolveLink = useConfigField('resolveLink')

// Only a plain same-tab link to somewhere is the router's business. Anything
// that asks the browser for more keeps its native anchor.
const resolved = computed(() => {
  const download = attrs['download']
  if (
    as !== undefined ||
    disabled ||
    external ||
    hrefAttr.value === undefined ||
    (download !== undefined && download !== null && download !== false) ||
    (targetAttr.value !== undefined &&
      targetAttr.value !== '' &&
      targetAttr.value.toLowerCase() !== '_self')
  ) {
    return undefined
  }
  return resolveLink.value?.(hrefAttr.value)
})

const hostElement = computed(() => as ?? resolved.value?.as ?? 'a')

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

const newTabHintText = computed(() => ` (${newTabLabel})`)

const {
  isDisabled,
  isComponentHost,
  showExternalIndicator,
  showNewTabHint,
  rootProps,
} = useGhostLink({
  as: hostElement,
  disabled: () => disabled,
  external: () => external,
  href: () => text(resolved.value?.['href']) ?? hrefAttr.value,
  target: () => targetAttr.value ?? text(resolved.value?.['target']),
  rel: () => relAttr.value ?? text(resolved.value?.['rel']),
})

const hostAttrs = computed(() => {
  let rest: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(attrs)) {
    // An unset attribute must not hide a value the resolver returned.
    if (key === 'href' || key === 'rel' || value === undefined) {
      continue
    }
    rest[key] = value
  }
  if (resolved.value) {
    const returned: Record<string, unknown> = { ...resolved.value }
    delete returned['as']
    rest = mergeProps(returned, rest)
  }

  const merged: Record<string, unknown> = {
    ...rest,
    ...rootProps.value,
    class: [rest['class'], rootProps.value.class],
  }

  if (isDisabled.value && isComponentHost.value) {
    merged['disabled'] = true
  }

  return merged
})

function handleActivationCapture(event: MouseEvent) {
  if (!isDisabled.value) {
    return
  }
  event.preventDefault()
  event.stopImmediatePropagation()
}

defineExpose<GhostLinkExposed>({
  get element() {
    return element.value
  },
  focus(options?: FocusOptions) {
    if (isDisabled.value) {
      return
    }
    element.value?.focus(options)
  },
  blur() {
    element.value?.blur()
  },
})
</script>

<template>
  <component
    :is="hostElement"
    ref="host"
    v-bind="hostAttrs"
    @click.capture="handleActivationCapture"
    @auxclick.capture="handleActivationCapture"
  >
    <slot />
    <span
      v-if="showExternalIndicator"
      data-part="external-icon"
      aria-hidden="true"
    >
      <slot name="externalIndicator">
        <svg
          width="1em"
          height="1em"
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          focusable="false"
        >
          <path
            d="M5.75 3.5H4a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-1.75M10 2.5h3.5V6M9 7 13.5 2.5"
            stroke="currentColor"
            stroke-width="1.25"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </slot>
    </span>
    <GhostVisuallyHidden v-if="showNewTabHint">
      {{ newTabHintText }}
    </GhostVisuallyHidden>
  </component>
</template>
