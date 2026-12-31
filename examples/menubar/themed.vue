<script setup lang="ts">
import { computed, ref, useId } from 'vue'

import {
  GhostButton,
  GhostCard,
  GhostMenubar,
  GhostMenubarCheckboxItem,
  GhostMenubarContent,
  GhostMenubarGroup,
  GhostMenubarItem,
  GhostMenubarLabel,
  GhostMenubarMenu,
  GhostMenubarRadioGroup,
  GhostMenubarRadioItem,
  GhostMenubarSeparator,
  GhostMenubarTrigger,
  GhostSubmenu,
  GhostSubmenuContent,
  GhostSubmenuTrigger,
} from '@ghostvue/themes'

type LayoutMode = 'comfortable' | 'compact'

// Each label in the View menu names the group of items below it.
const editorId = useId()
const densityId = useId()

const wordWrap = ref(true)
const lineNumbers = ref(true)
const layout = ref<LayoutMode>('comfortable')
const documentName = ref('release-notes.md')
const lastAction = ref('Ready')

const statusSummary = computed(() => {
  const flags = [
    wordWrap.value ? 'Word wrap on' : 'Word wrap off',
    lineNumbers.value ? 'Line numbers on' : 'Line numbers off',
    layout.value === 'comfortable' ? 'Comfortable layout' : 'Compact layout',
  ].join(' · ')
  return `${lastAction.value} — ${flags}`
})

function runAction(label: string): void {
  lastAction.value = label
}

// File commands change the open document, so the result shows in the editor
// body as well as in the status line. Focus returns to the File trigger.
function newDraft(): void {
  documentName.value = 'Untitled draft.md'
  runAction('Created new draft')
}

function duplicateDocument(): void {
  const source = documentName.value
  documentName.value = source.replace(/(\.md)?$/, ' copy.md')
  runAction(`Duplicated ${source}`)
}

function setLayout(value: string): void {
  if (value === 'comfortable' || value === 'compact') {
    layout.value = value
    lastAction.value = `Layout: ${value}`
  }
}
</script>

<template>
  <GhostCard class="editor-shell">
    <template #header>
      <div class="editor-shell__bar">
        <GhostMenubar class="editor-menubar" aria-label="Document actions">
          <GhostMenubarMenu>
            <GhostMenubarTrigger :as="GhostButton" variant="ghost" size="sm">
              File
            </GhostMenubarTrigger>
            <GhostMenubarContent aria-label="File" :offset="6">
              <GhostMenubarItem @select="newDraft">
                New draft
              </GhostMenubarItem>
              <GhostMenubarItem @select="duplicateDocument">
                Duplicate
              </GhostMenubarItem>
              <GhostMenubarSeparator decorative />
              <GhostSubmenu>
                <GhostSubmenuTrigger>Export</GhostSubmenuTrigger>
                <GhostSubmenuContent>
                  <GhostMenubarItem @select="runAction('Exported PDF')">
                    PDF
                  </GhostMenubarItem>
                  <GhostSubmenu>
                    <GhostSubmenuTrigger>Text formats</GhostSubmenuTrigger>
                    <GhostSubmenuContent portal>
                      <GhostMenubarItem
                        @select="runAction('Exported Markdown')"
                      >
                        Markdown
                      </GhostMenubarItem>
                      <GhostMenubarItem
                        @select="runAction('Exported plain text')"
                      >
                        Plain text
                      </GhostMenubarItem>
                    </GhostSubmenuContent>
                  </GhostSubmenu>
                </GhostSubmenuContent>
              </GhostSubmenu>
              <GhostMenubarItem disabled>
                Publish (read-only)
              </GhostMenubarItem>
            </GhostMenubarContent>
          </GhostMenubarMenu>

          <GhostMenubarMenu>
            <GhostMenubarTrigger :as="GhostButton" variant="ghost" size="sm">
              Edit
            </GhostMenubarTrigger>
            <GhostMenubarContent aria-label="Edit" :offset="6">
              <GhostMenubarItem @select="runAction('Undid last change')">
                Undo
              </GhostMenubarItem>
              <GhostMenubarItem @select="runAction('Redid change')">
                Redo
              </GhostMenubarItem>
              <GhostMenubarSeparator decorative />
              <GhostMenubarItem @select="runAction('Opened find & replace')">
                Find &amp; replace
              </GhostMenubarItem>
            </GhostMenubarContent>
          </GhostMenubarMenu>

          <GhostMenubarMenu>
            <GhostMenubarTrigger :as="GhostButton" variant="ghost" size="sm">
              View
            </GhostMenubarTrigger>
            <GhostMenubarContent aria-label="View" :offset="6">
              <GhostMenubarGroup :aria-labelledby="editorId">
                <GhostMenubarLabel :id="editorId">Editor</GhostMenubarLabel>
                <GhostMenubarCheckboxItem v-model:checked="wordWrap">
                  Word wrap
                </GhostMenubarCheckboxItem>
                <GhostMenubarCheckboxItem v-model:checked="lineNumbers">
                  Line numbers
                </GhostMenubarCheckboxItem>
              </GhostMenubarGroup>
              <GhostMenubarSeparator decorative />
              <GhostMenubarLabel :id="densityId">Density</GhostMenubarLabel>
              <GhostMenubarRadioGroup
                :aria-labelledby="densityId"
                :model-value="layout"
                @update:model-value="setLayout"
              >
                <GhostMenubarRadioItem value="comfortable">
                  Comfortable
                </GhostMenubarRadioItem>
                <GhostMenubarRadioItem value="compact">
                  Compact
                </GhostMenubarRadioItem>
              </GhostMenubarRadioGroup>
            </GhostMenubarContent>
          </GhostMenubarMenu>
        </GhostMenubar>
      </div>
    </template>

    <div class="editor-shell__body">
      <span class="editor-shell__doc">{{ documentName }}</span>
      <span class="editor-shell__hint">
        Use ArrowLeft / ArrowRight across menus, ArrowDown to open.
      </span>
    </div>

    <template #footer>
      <div class="editor-shell__status" role="status" aria-live="polite">
        {{ statusSummary }}
      </div>
    </template>
  </GhostCard>
</template>

<style scoped>
.editor-shell {
  inline-size: 100%;
  max-inline-size: 32rem;
}

.editor-shell__bar {
  display: flex;
  flex-wrap: wrap;
}

.editor-menubar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-xs);
}

.editor-shell__body {
  display: grid;
  gap: var(--ghost-space-gap-xs);
}

.editor-shell__doc {
  color: var(--ghost-surface-fg);
  font-size: var(--ghost-type-size-sm);
  font-weight: var(--ghost-type-weight-semibold);
}

.editor-shell__hint,
.editor-shell__status {
  color: var(--ghost-text-muted);
  font-size: var(--ghost-type-size-xs);
}
</style>
