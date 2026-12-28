<script setup lang="ts">
import { computed, inject } from 'vue'

import GhostCheckbox from './GhostCheckbox.vue'
import GhostRadioGroup from './GhostRadioGroup.vue'
import GhostRadioGroupItem from './GhostRadioGroupItem.vue'
import type {
  GhostQueryDeepReadonly,
  GhostQueryDraftGroup,
} from './ghost-query-builder'
import QueryBuilderRule from './QueryBuilderRule.vue'
import {
  queryBuilderContextKey,
  queryChildPath,
  queryNodeDomIds,
} from './query-builder-context'

/*
 * One group of GhostQueryBuilder: header (name, Match, NOT, Remove group),
 * the list of conditions and nested groups, and the Add actions. Private:
 * groups are not public components in the first slice (spec §Parts and
 * exports). Renders itself recursively for nested groups.
 *
 * The Add and Remove buttons are native buttons with the standalone
 * `ghost-button` recipe class and the `data-tone` the button recipe reads, so
 * they pick up a theme scope like a themed GhostButton (neutral, as secondary
 * actions beside the app's own Apply). They stay plain `<button>` elements
 * rather than the headless GhostButton: they have no loading state, and its
 * `data-part="root"` would compete with the documented part names.
 */

const props = defineProps<{
  group: GhostQueryDeepReadonly<GhostQueryDraftGroup>
  /** Nesting level, counting the root as 1. */
  depth: number
  /** Dotted 1-based position from the root (`''` for the root). */
  path: string
}>()

const injected = inject(queryBuilderContextKey)
if (!injected)
  throw new Error('QueryBuilderGroup must be used inside GhostQueryBuilder')
const ctx = injected

const isRoot = computed(() => props.depth === 1)
const ids = computed(() => queryNodeDomIds(ctx.baseId.value, props.group.id))
const issue = computed(
  () => ctx.shownIssuesByNode.value.get(props.group.id)?.group,
)
const empty = computed(() => props.group.children.length === 0)

const combinatorText = computed(() =>
  props.group.combinator === 'and'
    ? ctx.message('combinatorAnd')
    : ctx.message('combinatorOr'),
)
const heading = computed(() => ctx.groupNames.value.get(props.group.id))
const connector = computed(() =>
  ctx.message('connector')(props.group.combinator),
)
/*
 * NOT is disabled while the group is empty (NOT on an empty group would match
 * nothing). A restored empty negated group keeps it enabled so the user can
 * turn NOT off, as its `group-empty` message asks.
 */
const notDisabled = computed(
  () => ctx.disabled.value || (empty.value && !props.group.not),
)
const canAddGroup = computed(() => props.depth < ctx.maxDepth.value)

function onCombinator(value: string | undefined): void {
  if (value === 'and' || value === 'or')
    ctx.setCombinator(props.group.id, value)
}

function onNot(value: boolean): void {
  ctx.setNot(props.group.id, value)
}
</script>

<template>
  <div
    data-part="group"
    :role="isRoot ? undefined : 'group'"
    :aria-labelledby="isRoot ? undefined : ids.name"
    :aria-describedby="!isRoot && issue ? ids.groupIssue : undefined"
    :data-combinator="group.combinator"
    :data-negated="group.not ? '' : undefined"
    :data-depth="depth"
    :data-invalid="issue ? '' : undefined"
  >
    <div data-part="group-header">
      <span v-if="!isRoot" :id="ids.name" data-part="group-name">{{
        heading
      }}</span>
      <template v-if="ctx.readonly.value">
        <span v-if="isRoot" data-part="combinator">{{ combinatorText }}</span>
        <span v-if="isRoot && group.not" data-part="not">{{
          ctx.message('notLabel')
        }}</span>
      </template>
      <template v-else>
        <div data-part="combinator">
          <span :id="ids.combinatorLabel">{{
            ctx.message('combinatorLabel')
          }}</span>
          <GhostRadioGroup
            as="div"
            orientation="horizontal"
            :name="`${ids.combinatorLabel}-input`"
            :model-value="group.combinator"
            :disabled="ctx.disabled.value"
            :aria-labelledby="ids.combinatorLabel"
            @update:model-value="onCombinator"
          >
            <label>
              <GhostRadioGroupItem value="and" />
              {{ ctx.message('combinatorAnd') }}
            </label>
            <label>
              <GhostRadioGroupItem value="or" />
              {{ ctx.message('combinatorOr') }}
            </label>
          </GhostRadioGroup>
        </div>
        <label data-part="not">
          <GhostCheckbox
            :model-value="group.not"
            :disabled="notDisabled"
            @update:model-value="onNot"
          />
          {{ ctx.message('notLabel') }}
        </label>
        <div
          v-if="!isRoot && ctx.itemActions()"
          :id="ids.actions"
          data-part="item-actions"
        >
          <component
            :is="ctx.itemActions()"
            :node="group"
            :name="ctx.message('groupName')(path)"
            :summary="combinatorText"
          />
        </div>
        <button
          v-if="!isRoot"
          :id="ids.remove"
          type="button"
          class="ghost-button"
          data-part="remove"
          data-tone="neutral"
          :disabled="ctx.disabled.value"
          @click="ctx.removeNode(group.id)"
        >
          {{ ctx.message('removeGroup')(path) }}
        </button>
      </template>
    </div>
    <ul v-if="!empty" data-part="children">
      <li
        v-for="(child, index) in group.children"
        :id="queryNodeDomIds(ctx.baseId.value, child.id).item"
        :key="child.id"
      >
        <span v-if="index > 0" data-part="connector" aria-hidden="true">{{
          connector
        }}</span>
        <QueryBuilderGroup
          v-if="child.kind === 'group'"
          :group="child"
          :depth="depth + 1"
          :path="queryChildPath(path, index)"
        />
        <QueryBuilderRule
          v-else
          :rule="child"
          :depth="depth + 1"
          :index="index + 1"
        />
      </li>
    </ul>
    <template v-if="isRoot && empty">
      <component :is="ctx.emptySlot()" v-if="ctx.emptySlot()" />
      <p v-else data-part="empty">{{ ctx.message('emptyRoot') }}</p>
    </template>
    <p v-if="issue" :id="ids.groupIssue" data-part="issue">
      {{ ctx.issueText(issue) }}
    </p>
    <template v-if="!ctx.readonly.value">
      <button
        :id="ids.addRule"
        type="button"
        class="ghost-button"
        data-part="add-rule"
        data-tone="neutral"
        :disabled="ctx.disabled.value"
        :aria-describedby="issue ? ids.groupIssue : undefined"
        @click="ctx.addRule(group.id)"
      >
        {{ ctx.message('addRule') }}
      </button>
      <button
        v-if="canAddGroup"
        :id="ids.addGroup"
        type="button"
        class="ghost-button"
        data-part="add-group"
        data-tone="neutral"
        :disabled="ctx.disabled.value"
        @click="ctx.addGroup(group.id)"
      >
        {{ ctx.message('addGroup') }}
      </button>
    </template>
  </div>
</template>
