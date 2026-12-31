<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

import {
  GhostCard,
  GhostTree,
  GhostTreeGroup,
  GhostTreeItem,
  GhostTreeTrigger,
} from '@ghostvue/themes'

interface Permission {
  value: string
  label: string
  disabled?: boolean
  /** Missing on a permission without children, and until a branch has loaded. */
  children?: Permission[]
  loads?: boolean
}

const permissions = ref<Permission[]>([
  {
    value: 'billing',
    label: 'Billing',
    children: [
      { value: 'billing/view', label: 'View invoices' },
      { value: 'billing/pay', label: 'Pay invoices' },
      { value: 'billing/close', label: 'Close the account', disabled: true },
    ],
  },
  {
    value: 'members',
    label: 'Members',
    children: [
      { value: 'members/invite', label: 'Invite people' },
      { value: 'members/remove', label: 'Remove people' },
    ],
  },
  { value: 'reports', label: 'Reports', loads: true },
])

const open = ref(['billing'])
const isLoading = (node: Permission) =>
  open.value.includes(node.value) && node.loads === true && !node.children

// Only the ends of the tree are stored. A parent is what its children say, so
// the two can never disagree. A branch that has not loaded is an end for now.
const granted = ref(['billing/view', 'members/invite', 'members/remove'])

function ends(node: Permission): Permission[] {
  return node.children ? node.children.flatMap(ends) : [node]
}

function find(value: string, nodes: Permission[]): Permission | undefined {
  for (const node of nodes) {
    const found = node.value === value ? node : find(value, node.children ?? [])
    if (found) {
      return found
    }
  }
  return undefined
}

function stateOf(node: Permission): 'all' | 'some' | 'none' {
  const all = ends(node)
  const count = all.filter(({ value }) => granted.value.includes(value)).length
  return count === 0 ? 'none' : count === all.length ? 'all' : 'some'
}

/** What is granted after a check on one row, which covers all rows below it. */
function cascade(value: string, selected: boolean): string[] {
  const node = find(value, permissions.value)
  // A disabled permission keeps its state.
  const own = (node ? ends(node) : [])
    .filter(({ disabled }) => !disabled)
    .map((end) => end.value)
  // With a disabled permission off, its parent stays partly checked and always
  // asks to be checked. Once nothing is left to check, clear the rest instead.
  const check = selected && own.some((end) => !granted.value.includes(end))
  const others = granted.value.filter((end) => !own.includes(end))
  return check ? [...others, ...own] : others
}

const checked = computed(() => {
  const list = (nodes: Permission[]): string[] =>
    nodes.flatMap((node) => [
      ...(stateOf(node) === 'all' ? [node.value] : []),
      ...list(node.children ?? []),
    ])
  return list(permissions.value)
})

let timer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => {
  clearTimeout(timer)
})

/** Stands in for a request that starts when the branch is first opened. */
function load(value: string) {
  const node = find(value, permissions.value)
  if (!node?.loads || node.children || timer !== undefined) {
    return
  }
  timer = setTimeout(() => {
    node.children = [
      { value: 'reports/view', label: 'View reports' },
      { value: 'reports/export', label: 'Export reports' },
    ]
    // Children that load under a checked parent start checked.
    if (granted.value.includes(value)) {
      granted.value = [
        ...granted.value.filter((end) => end !== value),
        ...ends(node).map((end) => end.value),
      ]
    }
  }, 600)
}
</script>

<template>
  <GhostCard class="role-permissions">
    <template #header>
      <h2 class="role-permissions__title">Accountant role</h2>
    </template>

    <GhostTree
      v-model:expanded="open"
      :model-value="checked"
      selection-mode="multiple"
      checkable
      :expand-on-click="false"
      aria-label="Permissions"
      class="role-permissions__tree"
      @select="({ value, selected }) => (granted = cascade(value, selected))"
      @toggle="({ value }) => load(value)"
    >
      <GhostTreeItem
        v-for="group in permissions"
        :key="group.value"
        v-slot="{ expanded }"
        :value="group.value"
        :indeterminate="stateOf(group) === 'some'"
        :aria-busy="isLoading(group) ? 'true' : undefined"
      >
        <GhostTreeTrigger action="select">
          <GhostTreeTrigger
            action="toggle"
            aria-hidden="true"
            class="role-permissions__chevron"
            @click.stop
          >
            <span class="role-permissions__mark" :data-open="expanded"></span>
          </GhostTreeTrigger>
          {{ group.label }}
          <template v-if="isLoading(group)">(loading)</template>
        </GhostTreeTrigger>
        <GhostTreeGroup>
          <GhostTreeItem
            v-for="permission in group.children"
            :key="permission.value"
            :value="permission.value"
            :disabled="permission.disabled ?? false"
          >
            <GhostTreeTrigger class="role-permissions__leaf">
              {{ permission.label }}
            </GhostTreeTrigger>
          </GhostTreeItem>
        </GhostTreeGroup>
      </GhostTreeItem>
    </GhostTree>

    <template #footer>
      <p class="role-permissions__summary" role="status">
        {{ granted.length }} granted
      </p>
    </template>
  </GhostCard>
</template>

<style scoped>
.role-permissions {
  inline-size: 100%;
  max-inline-size: 22rem;
}

/* Reset the docs prose heading so the card title keeps the card's type scale. */
.role-permissions__title {
  border: 0;
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-md);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
  padding: 0;
}

/* The negative margin keeps the larger target from making the row taller. */
.role-permissions__chevron {
  flex: none;
  inline-size: 1.5rem;
  justify-content: center;
  margin-block: calc(var(--ghost-space-inset-xs) * -1);
  min-block-size: 1.5rem;
  padding: 0;
}

.role-permissions__mark {
  block-size: var(--ghost-action-icon-size);
  flex: none;
  inline-size: var(--ghost-action-icon-size);
}

/* The chevron of the themed selects, turned to the inline end while closed. */
.role-permissions__mark[data-open] {
  background: currentcolor;
  clip-path: polygon(50% 78%, 12% 39%, 21% 30%, 50% 59%, 79% 30%, 88% 39%);
  /* Forced colors replace backgrounds, and this one is the mark. */
  forced-color-adjust: none;
  rotate: -90deg;
}

[data-dir='rtl'] .role-permissions__mark[data-open='false'] {
  rotate: 90deg;
}

.role-permissions__mark[data-open='true'] {
  rotate: 0deg;
}

/* Lines the box up under the parent's label, past its chevron and box. */
.role-permissions__leaf {
  padding-inline-start: calc(
    var(--ghost-space-inset-sm) + 1.5rem + var(--ghost-action-icon-size) +
      var(--ghost-space-gap-xs) * 2
  );
}

.role-permissions__summary {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
  margin: 0;
}
</style>
