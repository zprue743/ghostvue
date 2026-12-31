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
  <div
    class="composer-model"
    style="
      display: grid;
      gap: var(--ghost-space-gap-sm);
      max-inline-size: 36rem;
      grid-template-columns: minmax(0, 1fr);
      font-size: var(--ghost-type-size-sm);
    "
  >
    <GhostPromptComposer
      v-model="draft"
      :busy="replying"
      :submit-disabled="tooLong"
      @send="send"
      @stop="stop"
    >
      <GhostPromptComposerInput
        dir="auto"
        aria-label="Message"
        placeholder="Write a prompt"
        enterkeyhint="send"
      />
      <div class="composer-model__tools">
        <!-- `required`: the form does not send until a model is chosen. -->
        <div>
          <GhostSelect
            v-model="model"
            name="model"
            required
            placeholder="Choose a model"
          >
            <GhostSelectTrigger
              aria-label="Model"
              class="composer-model__select"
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
        </div>
        <span
          :id="countId"
          class="composer-model__count"
          style="
            color: var(--ghost-text-muted);
            flex: 1 1 7rem;
            min-inline-size: 0;
            overflow-wrap: anywhere;
          "
        >
          <bdi>{{ count }}</bdi>
        </span>
        <div
          style="
            display: flex;
            gap: var(--ghost-space-gap-sm);
            margin-inline-start: auto;
          "
        >
          <GhostPromptComposerStop />
          <GhostPromptComposerSubmit :aria-describedby="countId" />
        </div>
      </div>
    </GhostPromptComposer>
    <p
      class="composer-model__sent"
      style="margin: 0; min-block-size: 1lh; overflow-wrap: anywhere"
      role="status"
    >
      <bdi>{{ sent }}</bdi>
    </p>
  </div>
</template>

<style scoped>
.composer-model {
  container: composer-model / inline-size;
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

/* At narrow widths keep Send at the end of a stable second row. */
@container composer-model (inline-size < 31rem) {
  .composer-model__tools {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .composer-model__tools > div:first-child {
    grid-column: 1 / -1;
  }

  .composer-model__select {
    inline-size: 100%;
    min-inline-size: 0;
  }
}

/* When text is enlarged, leave a full line for the count and wrap actions. */
@container composer-model (inline-size < 13rem) {
  .composer-model__tools {
    grid-template-columns: minmax(0, 1fr);
  }

  .composer-model__tools > div:last-child {
    flex-wrap: wrap;
    justify-content: flex-end;
    max-inline-size: 100%;
  }
}
</style>
