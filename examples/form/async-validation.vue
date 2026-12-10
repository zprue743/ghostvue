<script setup lang="ts">
import { reactive, ref } from 'vue'

import {
  GhostForm,
  type GhostFormSubmitPayload,
  type StandardSchemaV1,
} from '@ghostvue/vue'
import {
  GhostButton,
  GhostCard,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostInput,
} from '@ghostvue/themes'

interface HandleInput {
  slug: string
}

interface HandleOutput {
  slug: string
}

const reservedSlugs = new Set(['admin', 'billing', 'system'])

const handleSchema: StandardSchemaV1<HandleInput, HandleOutput> = {
  '~standard': {
    version: 1,
    vendor: 'example',
    async validate(raw) {
      const data = raw as HandleInput
      const slug = data.slug.trim().toLowerCase()
      await new Promise((resolve) => setTimeout(resolve, 60))
      if (!/^[a-z0-9-]{3,}$/.test(slug)) {
        return {
          issues: [
            {
              message: 'Use at least 3 lowercase letters, numbers, or hyphens.',
              path: ['slug'],
            },
          ],
        }
      }
      if (reservedSlugs.has(slug)) {
        return {
          issues: [
            {
              message: `"${slug}" is reserved by the platform.`,
              path: ['slug'],
            },
          ],
        }
      }
      return { value: { slug } }
    },
  },
}

const values = reactive<HandleInput>({ slug: 'northstar-studio' })
const savedSlug = ref('')

function handleSave({
  output,
  setFieldErrors,
  waitUntil,
}: GhostFormSubmitPayload<HandleOutput, HandleInput>): void {
  waitUntil(
    new Promise<void>((resolve) => {
      setTimeout(() => {
        if (output.slug === 'taken-org') {
          setFieldErrors('slug', ['This workspace handle was just claimed.'])
        } else {
          savedSlug.value = output.slug
        }
        resolve()
      }, 80)
    }),
  )
}

function handleReset(): void {
  values.slug = 'northstar-studio'
  savedSlug.value = ''
}
</script>

<template>
  <GhostForm
    v-slot="{ isValidating, isSubmitting }"
    class="async-form"
    :schema="handleSchema"
    :values="values"
    validate-on="blur"
    @submit="handleSave"
    @reset="handleReset"
  >
    <GhostCard as="section" aria-labelledby="async-form-title">
      <template #header>
        <h2 id="async-form-title" class="async-form__title">
          Claim workspace URL
        </h2>
      </template>

      <div class="async-form__body">
        <GhostField name="slug" required>
          <GhostFieldLabel>Workspace handle</GhostFieldLabel>
          <GhostFieldDescription>
            Checked asynchronously on blur and submit. Try "admin" or
            "taken-org".
          </GhostFieldDescription>
          <GhostFieldControl v-slot="field">
            <GhostInput
              v-bind="field"
              v-model="values.slug"
              name="slug"
              block
            />
          </GhostFieldControl>
          <GhostFieldError />
        </GhostField>
      </div>

      <template #footer>
        <div class="async-form__actions">
          <p class="async-form__status" role="status">
            <template v-if="isValidating">Checking availability…</template>
            <template v-else-if="savedSlug">
              Claimed https://ghostvue.dev/{{ savedSlug }}
            </template>
          </p>
          <GhostButton type="reset" variant="ghost" tone="neutral">
            Reset
          </GhostButton>
          <GhostButton type="submit" :loading="isSubmitting">
            Claim handle
          </GhostButton>
        </div>
      </template>
    </GhostCard>
  </GhostForm>
</template>

<style scoped>
.async-form {
  max-inline-size: 30rem;
}

.async-form__title {
  color: var(--ghost-text-default);
  font-size: var(--ghost-type-size-lg);
  font-weight: var(--ghost-type-weight-semibold);
  line-height: var(--ghost-type-line-tight);
  margin: 0;
}

.async-form__body {
  display: grid;
  gap: var(--ghost-space-stack-md);
}

.async-form__status {
  color: var(--ghost-text-muted);
  flex: 1 1 auto;
  font-size: var(--ghost-type-size-sm);
  margin: 0;
  overflow-wrap: anywhere;
}

.async-form__actions {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: var(--ghost-space-gap-sm);
  justify-content: flex-end;
}
</style>
