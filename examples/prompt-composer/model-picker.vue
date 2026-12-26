<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId } from 'vue'

import {
  GhostPromptComposer,
  GhostPromptComposerInput,
  GhostPromptComposerStop,
  GhostPromptComposerSubmit,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  type GhostPromptComposerDraft,
} from '@ghostvue/themes'

const LIMIT = 40

const models = [
  { value: 'quick', label: 'Quick' },
  { value: 'careful', label: 'Careful' },
] as const

const countId = useId()

const draft = ref('')
const model = ref<string>()
const replying = ref(false)
const sent = ref('')

/** A stand-in: a real count comes from the tokenizer of your model. */
const tokens = computed(() => Math.ceil(draft.value.length / 4))
const tooLong = computed(() => tokens.value > LIMIT)
const count = computed(() => {
  const text = `${String(tokens.value)} of ${String(LIMIT)} tokens.`
  return tooLong.value ? `${text} Shorten the prompt to send it.` : text
})

let timer: ReturnType<typeof setTimeout> | undefined

function send({ text }: GhostPromptComposerDraft): void {
  sent.value = `Sent to ${model.value ?? ''}: ${text.trim()}`
  replying.value = true
  timer = setTimeout(stop, 4000)
}

function stop(): void {
  clearTimeout(timer)
  replying.value = false
}

onBeforeUnmount(stop)
</script>

<template>
  <div class="composer-model">
    <GhostPromptComposer
      v-model="draft"
      :busy="replying"
      :submit-disabled="tooLong"
      @send="send"
      @stop="stop"
    >
      <GhostPromptComposerInput
        aria-label="Message"
        placeholder="Write a prompt"
        enterkeyhint="send"
      />
      <div class="composer-model__tools">
        <!-- `required`: the form does not send until a model is chosen. -->
        <GhostSelect
          v-model="model"
          name="model"
          required
          placeholder="Choose a model"
        >
          <GhostSelectTrigger aria-label="Model" class="composer-model__select">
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
        <span :id="countId" class="composer-model__count">
          {{ count }}
        </span>
        <GhostPromptComposerStop />
        <GhostPromptComposerSubmit :aria-describedby="countId" />
      </div>
    </GhostPromptComposer>
    <p class="composer-model__sent" role="status">{{ sent }}</p>
  </div>
</template>

<style scoped>
.composer-model {
  display: grid;
  font-size: var(--ghost-type-size-sm);
  gap: var(--ghost-space-gap-sm);
  max-inline-size: 36rem;
}

.composer-model__tools {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
}

.composer-model__select {
  inline-size: 11rem;
}

.composer-model__count {
  color: var(--ghost-text-muted);
  flex: 1 1 8rem;
}

.composer-model__sent {
  margin: 0;
  min-block-size: 1lh;
}
</style>
