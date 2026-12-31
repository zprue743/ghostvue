<script setup lang="ts">
import { ref, shallowRef } from 'vue'

import {
  GhostFileUploadItem,
  GhostFileUploadItemRemove,
  GhostFileUploadList,
  GhostFileUploadTrigger,
  GhostMention,
  GhostMentionContent,
  GhostMentionEmpty,
  GhostMentionInput,
  GhostMentionOption,
  GhostPromptComposer,
  GhostPromptComposerInput,
  GhostPromptComposerSubmit,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  useGhostComboboxAsyncSearch,
  type GhostMentionSearch,
  type GhostMentionSelection,
  type GhostMentionTrigger,
  type GhostPromptComposerDraft,
} from '@ghostvue/themes'

interface Suggestion {
  id: string
  name: string
  /** What the draft gets instead of the trigger and the name. */
  insertText?: string
}

const triggers: GhostMentionTrigger[] = [
  { char: '@' },
  { char: '/', at: 'line' },
]
const documents: Suggestion[] = [
  { id: 'doc-1', name: 'tide-table' },
  { id: 'doc-2', name: 'timetable' },
  { id: 'doc-3', name: 'ferry-fares' },
]
const commands: Suggestion[] = [
  { id: 'table', name: 'table', insertText: 'Answer as a table.' },
  { id: 'clear', name: 'clear', insertText: '' },
]
const models = [
  { value: 'quick', label: 'Quick' },
  { value: 'careful', label: 'Careful' },
] as const

const draft = ref('')
const model = ref('quick')
const mentioned = ref<GhostMentionSelection[]>([])
const suggestions = shallowRef<readonly Suggestion[]>([])
const loading = ref(false)
const latest = useGhostComboboxAsyncSearch()
const sent = ref<{ text: string; details: string }[]>([])

/** Documents stand in for a request. Commands are there at once. */
async function search(event: GhostMentionSearch): Promise<void> {
  const { trigger, query, requestId } = event
  latest.begin(requestId)
  if (trigger === '@') {
    loading.value = true
    await new Promise((resolve) => setTimeout(resolve, 500))
    if (!latest.isLatest(requestId)) return
  }
  loading.value = false
  suggestions.value = (trigger === '@' ? documents : commands).filter(
    ({ name }) => name.startsWith(query.toLowerCase()),
  )
}

function choose(selection: GhostMentionSelection): void {
  if (selection.trigger === '@') mentioned.value.push(selection)
  else if (selection.value === 'clear') draft.value = ''
}

function send({ text, files }: GhostPromptComposerDraft): void {
  // The draft holds text only. A mention may have been deleted since, so the
  // sent text decides which documents count.
  const words = new Set(text.match(/@[\w-]+/g) ?? [])
  const ids = mentioned.value
    .filter((selection) => words.has(selection.text))
    .map(({ value }) => value)
  sent.value.push({
    text: text.trim(),
    details: [
      model.value,
      ...new Set(ids),
      ...files.map(({ name }) => name),
    ].join(', '),
  })
  mentioned.value = []
}
</script>

<template>
  <div class="composer-mentions">
    <ol v-if="sent.length" class="composer-mentions__sent" aria-label="Sent">
      <li v-for="(message, index) in sent" :key="index">
        <span class="composer-mentions__text" dir="auto">{{
          message.text
        }}</span>
        <span class="composer-mentions__details"
          ><bdi>{{ message.details }}</bdi></span
        >
      </li>
    </ol>
    <GhostPromptComposer
      v-slot="{ entries }"
      v-model="draft"
      attachments
      @send="send"
    >
      <GhostFileUploadList aria-label="Attachments">
        <GhostFileUploadItem
          v-for="entry in entries"
          :key="entry.id"
          :file="entry.file"
        >
          <span dir="auto">{{ entry.file.name }}</span>
          <GhostFileUploadItemRemove>
            <span aria-hidden="true">×</span>
          </GhostFileUploadItemRemove>
        </GhostFileUploadItem>
      </GhostFileUploadList>
      <GhostMention
        v-model="draft"
        :triggers="triggers"
        :loading="loading"
        @search="search"
        @select="choose"
      >
        <GhostMentionInput
          :as="GhostPromptComposerInput"
          dir="auto"
          aria-label="Message"
          placeholder="@ for a document, / for a command"
          enterkeyhint="send"
        />
        <GhostMentionContent>
          <p v-if="loading" class="composer-mentions__loading">Searching</p>
          <GhostMentionOption
            v-for="{ id, name, insertText } in suggestions"
            :key="id"
            :value="id"
            :text-value="name"
            :insert-text="insertText"
          />
          <GhostMentionEmpty>No matches</GhostMentionEmpty>
        </GhostMentionContent>
      </GhostMention>
      <div class="composer-mentions__tools">
        <GhostFileUploadTrigger>Attach</GhostFileUploadTrigger>
        <GhostSelect v-model="model">
          <GhostSelectTrigger
            aria-label="Model"
            class="composer-mentions__model"
          >
            <GhostSelectValue />
          </GhostSelectTrigger>
          <GhostSelectContent :offset="6">
            <GhostSelectOption
              v-for="option in models"
              :key="option.value"
              :value="option.value"
            >
              {{ option.label }}
            </GhostSelectOption>
          </GhostSelectContent>
        </GhostSelect>
        <GhostPromptComposerSubmit class="composer-mentions__send" />
      </div>
    </GhostPromptComposer>
  </div>
</template>

<style scoped>
.composer-mentions {
  display: grid;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-md);
  max-inline-size: 36rem;
}

.composer-mentions__sent {
  display: grid;
  gap: var(--ghost-space-gap-sm);
  list-style: none;
  margin: 0;
  padding: 0;
}

.composer-mentions__sent > li {
  display: grid;
  margin: 0;
}

.composer-mentions__text {
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.composer-mentions__details,
.composer-mentions__loading {
  color: var(--ghost-text-muted);
  overflow-wrap: anywhere;
}

.composer-mentions__loading {
  margin: 0;
  padding: var(--ghost-space-inset-xs) var(--ghost-space-inset-sm);
}

.composer-mentions__tools {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.composer-mentions__model {
  inline-size: 6.5rem;
}

.composer-mentions__send {
  margin-inline-start: auto;
}
</style>
