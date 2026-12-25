<script setup lang="ts">
import {
  Comment,
  Fragment,
  Text,
  computed,
  isVNode,
  useAttrs,
  type FunctionalComponent,
  type VNode,
  type VNodeArrayChildren,
} from 'vue'

import type {
  GhostCodeBlockEmits,
  GhostCodeBlockExposed,
  GhostCodeBlockProps,
  GhostCodeBlockSlots,
} from './ghost-code-block'
import { useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import { useGhostCodeBlock } from './use-ghost-code-block'

/*
 * Headless code block (docs/components/code-block-spec.md): a header with a
 * title, language label, consumer actions and a copy button; a `<pre>`
 * viewport that scrolls horizontally; a `<code>` element around the
 * consumer's highlighted markup; and an optional fold toggle. The component
 * never calls `v-html` (D3): highlighter output reaches it through the
 * default slot, so the trust decision stays in the consumer's template.
 */
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<
    GhostCodeBlockProps & /* @vue-ignore */ GhostHostAttributes<'div', 'title'>
  >(),
  {
    copyText: undefined,
    title: undefined,
    language: undefined,
    copyable: true,
    foldLines: undefined,
    expanded: undefined,
    defaultExpanded: false,
    copiedDuration: 2000,
    messages: () => ({}),
  },
)

const configMessages = useConfigMessages('codeBlock', () => props.messages)

const emit = defineEmits<GhostCodeBlockEmits>()

const slots = defineSlots<GhostCodeBlockSlots>()

const attrs = useAttrs()

const block = useGhostCodeBlock({
  code: () => props.code,
  copyText: () => props.copyText,
  title: () => props.title,
  language: () => props.language,
  copyable: () => props.copyable,
  foldLines: () => props.foldLines,
  expanded: () => props.expanded,
  defaultExpanded: props.defaultExpanded,
  copiedDuration: () => props.copiedDuration,
  messages: () => configMessages.value,
  onUpdateExpanded: (expanded) => {
    emit('update:expanded', expanded)
  },
  onCopySettled: (event) => {
    emit('copySettled', event)
  },
})

const {
  announcement,
  clipboardState,
  copy,
  foldActive,
  lineCount,
  expanded: isExpanded,
  messages: resolvedMessages,
  rootRef,
  titleRef,
  viewportRef,
  codeRef,
  foldToggleRef,
  rootProps,
  headerProps,
  titleProps,
  languageProps,
  copyButtonProps,
  statusProps,
  viewportProps,
  codeProps,
  foldToggleProps,
} = block

/*
 * Consumer class and style merge with the component's; other attributes and
 * listeners (including a native `@copy`) fall through to the root. The
 * component owns data-part, data-language and data-fold.
 */
const rootBindings = computed(() => ({
  ...attrs,
  ...rootProps.value,
  class: [rootProps.value.class, attrs.class],
}))

/*
 * An empty slot is absent, or renders only comments and whitespace text (a
 * `v-if` that is still false while an async highlighter loads). Decided from
 * the rendered vnodes, so server and client agree.
 */
function isEmptyChildren(children: VNodeArrayChildren): boolean {
  return children.every((child) => {
    if (child == null || typeof child === 'boolean') return true
    if (typeof child === 'string') return child.trim() === ''
    if (typeof child === 'number') return false
    if (Array.isArray(child)) return isEmptyChildren(child)
    return isVNode(child) ? isEmptyVNode(child) : false
  })
}

function isEmptyVNode(node: VNode): boolean {
  if (node.type === Comment) return true
  if (node.type === Text) {
    return typeof node.children !== 'string' || node.children.trim() === ''
  }
  if (node.type === Fragment) {
    return Array.isArray(node.children) ? isEmptyChildren(node.children) : true
  }
  return false
}

/** Slot markup when it renders something, otherwise `null`. */
function codeContent(): VNode[] | null {
  const nodes = slots.default?.()
  return nodes && !isEmptyChildren(nodes) ? nodes : null
}

// Renders the vnodes made in this component's render, so the slot runs once
// per render and its reactive reads are tracked here. A string renders as
// escaped text.
const CodeContent: FunctionalComponent<{
  nodes: VNode[] | null
  code: string
}> = (contentProps) => contentProps.nodes ?? contentProps.code

const hasTitle = computed(() => Boolean(props.title) || Boolean(slots.title))

function showHeader(): boolean {
  return (
    hasTitle.value ||
    Boolean(props.language) ||
    Boolean(slots.actions) ||
    props.copyable
  )
}

function setRef(target: { value: HTMLElement | null }) {
  return (element: unknown) => {
    target.value = element instanceof HTMLElement ? element : null
  }
}

const setRootRef = setRef(rootRef)
const setTitleRef = setRef(titleRef)
const setViewportRef = setRef(viewportRef)
const setCodeRef = setRef(codeRef)
const setFoldToggleRef = setRef(foldToggleRef)

defineExpose<GhostCodeBlockExposed>({
  get element() {
    return rootRef.value
  },
  copy,
})
</script>

<template>
  <div :ref="setRootRef" v-bind="rootBindings">
    <div v-if="showHeader()" v-bind="headerProps">
      <span v-if="hasTitle" :ref="setTitleRef" v-bind="titleProps">
        <slot name="title">{{ title }}</slot>
      </span>
      <span v-if="language" v-bind="languageProps">{{ language }}</span>
      <slot name="actions" :copy="copy" :state="clipboardState" />
      <button v-if="copyable" v-bind="copyButtonProps">
        <slot name="copy" :state="clipboardState">{{
          resolvedMessages.copy
        }}</slot>
      </button>
      <span v-bind="statusProps"
        ><span :key="announcement.key">{{ announcement.text }}</span></span
      >
    </div>
    <pre :ref="setViewportRef" v-bind="viewportProps"><code
      :ref="setCodeRef"
      v-bind="codeProps"
    ><CodeContent :nodes="codeContent()" :code="code" /></code></pre>
    <button v-if="foldActive" :ref="setFoldToggleRef" v-bind="foldToggleProps">
      {{
        isExpanded
          ? resolvedMessages.collapse
          : resolvedMessages.expand(lineCount)
      }}
    </button>
  </div>
</template>
