<script setup lang="ts" generic="TItem extends GhostAvatarGroupItem">
import { computed, onMounted, useAttrs, useTemplateRef, watch } from 'vue'

import { logGhostCode } from './dev-codes'
import type {
  GhostAvatarGroupExposed,
  GhostAvatarGroupItem,
  GhostAvatarGroupProps,
  GhostAvatarGroupSlots,
} from './ghost-avatar-group'
import { useConfigMessages } from './ghost-config-provider'
import type { GhostHostAttributes } from './ghost-host-attributes'
import GhostAvatar from './GhostAvatar.vue'
import GhostVisuallyHidden from './GhostVisuallyHidden.vue'

/*
 * In the template, `role="list"` is written out because Safari drops the role
 * of a list without markers. Each name is text of its own beside a hidden
 * avatar, so it is read whether the image loaded, failed or was never there.
 */
const props = withDefaults(
  defineProps<
    GhostAvatarGroupProps<TItem> & /* @vue-ignore */ GhostHostAttributes<'ul'>
  >(),
  {
    max: undefined,
    total: undefined,
    messages: () => ({}),
  },
)

defineSlots<GhostAvatarGroupSlots<TItem>>()

const attrs = useAttrs()
const element = useTemplateRef<HTMLUListElement>('element')

const configMessages = useConfigMessages('avatarGroup', () => props.messages)

const shownItems = computed(() => {
  const { items, max } = props
  // `NaN >= 0` is false too, so every unusable `max` shows everyone.
  return max !== undefined && max >= 0 && Number.isFinite(max)
    ? items.slice(0, Math.floor(max))
    : items
})

const hidden = computed(() => {
  const { items, total } = props
  const size =
    total !== undefined && Number.isFinite(total)
      ? Math.max(Math.floor(total), items.length)
      : items.length
  const hiddenCount = size - shownItems.value.length
  return {
    hiddenItems: items.slice(shownItems.value.length),
    hiddenCount,
    label:
      configMessages.value?.overflow?.(hiddenCount) ??
      `${String(hiddenCount)} more`,
  }
})

const isEmpty = computed(
  () => shownItems.value.length === 0 && hidden.value.hiddenCount === 0,
)

if (process.env.NODE_ENV !== 'production') {
  watch(
    () => props.max,
    (max) => {
      if (max !== undefined && !(max >= 0 && Number.isFinite(max))) {
        logGhostCode('GHOST213', { max: String(max) })
      }
    },
    { immediate: true },
  )
  watch(
    () => {
      const seen = new Set<string>()
      return props.items.find(({ id }) => seen.size === seen.add(id).size)?.id
    },
    (id) => {
      if (id !== undefined) logGhostCode('GHOST214', { id })
    },
    { immediate: true },
  )
  onMounted(() => {
    watch(
      isEmpty,
      (empty) => {
        if (!empty && !attrs['aria-label'] && !attrs['aria-labelledby']) {
          logGhostCode('GHOST212')
        }
      },
      { immediate: true, flush: 'post' },
    )
  })
}

defineExpose<GhostAvatarGroupExposed>({
  get element() {
    return element.value
  },
})
</script>

<template>
  <ul
    v-if="!isEmpty"
    ref="element"
    class="ghost-avatar-group"
    data-part="root"
    role="list"
  >
    <li v-for="(item, index) in shownItems" :key="item.id" data-part="item">
      <slot name="item" :item="item" :index="index">
        <GhostAvatar :name="item.name" :src="item.src" aria-hidden="true" />
        <GhostVisuallyHidden>{{ item.name }}</GhostVisuallyHidden>
      </slot>
    </li>
    <li v-if="hidden.hiddenCount > 0" data-part="overflow">
      <slot name="overflow" v-bind="hidden">
        <span aria-hidden="true">+{{ hidden.hiddenCount }}</span>
        <GhostVisuallyHidden>{{ hidden.label }}</GhostVisuallyHidden>
      </slot>
    </li>
  </ul>
</template>
