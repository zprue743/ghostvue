<script setup lang="ts">
/**
 * Test-only fixture for `/overlay-scrolling-body.html`: a themed dialog, side
 * drawer and bottom drawer whose form is a `data-part="body"` between a title
 * and a `data-part="footer"`, on a page that scrolls too. Query options:
 * `fields` (default 40), `start` (the field that gets focus on open) and
 * `description` (its length). Two surfaces that the layout must not touch, a
 * headless dialog and an alert dialog, use the same attributes.
 */
import { ref } from 'vue'
import {
  GhostDialogContent as GhostHeadlessDialogContent,
  GhostDialogTitle as GhostHeadlessDialogTitle,
} from '@ghostvue/vue'

import {
  GhostAlertDialog,
  GhostButton,
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogDescription,
  GhostDialogTitle,
  GhostDialogTrigger,
  GhostDrawer,
  GhostDrawerClose,
  GhostDrawerContent,
  GhostDrawerDescription,
  GhostDrawerTitle,
  GhostDrawerTrigger,
  GhostInput,
} from '@ghostvue/themes'

const query = new URLSearchParams(window.location.search)
const fields = Array.from(
  { length: Number(query.get('fields') ?? 40) },
  (_, index) => `Field ${String(index + 1)}`,
)
const description = 'More text. '
  .repeat(100)
  .slice(0, Number(query.get('description') ?? 40))

function startField(): HTMLElement | null {
  return document.querySelector<HTMLElement>(
    `[data-field="${query.get('start') ?? ''}"]`,
  )
}

const drawers = [
  { name: 'side drawer', side: 'end' },
  { name: 'bottom drawer', side: 'bottom' },
] as const

const alertOpen = ref(false)
</script>

<template>
  <div class="page">
    <h1>Scrolling body fixture</h1>

    <GhostDialog>
      <GhostDialogTrigger>Open dialog</GhostDialogTrigger>
      <GhostDialogContent :initial-focus="startField">
        <GhostDialogTitle>Edit dialog</GhostDialogTitle>
        <GhostDialogDescription>{{ description }}</GhostDialogDescription>
        <form
          id="dialog-form"
          class="fields"
          data-part="body"
          aria-label="Details"
          @submit.prevent
        >
          <label v-for="(field, index) in fields" :key="field">
            {{ field }}
            <GhostInput block :data-field="index + 1" />
          </label>
        </form>
        <div data-part="footer">
          <GhostDialogClose :as="GhostButton" variant="soft" tone="neutral">
            Cancel
          </GhostDialogClose>
          <GhostButton type="submit" form="dialog-form">
            Save changes
          </GhostButton>
        </div>
      </GhostDialogContent>
    </GhostDialog>

    <GhostDrawer v-for="{ name, side } in drawers" :key="side" :side="side">
      <GhostDrawerTrigger>Open {{ name }}</GhostDrawerTrigger>
      <GhostDrawerContent :initial-focus="startField">
        <GhostDrawerTitle>Edit {{ name }}</GhostDrawerTitle>
        <GhostDrawerDescription>{{ description }}</GhostDrawerDescription>
        <form
          :id="`${side}-form`"
          class="fields"
          data-part="body"
          aria-label="Details"
          @submit.prevent
        >
          <label v-for="(field, index) in fields" :key="field">
            {{ field }}
            <GhostInput block :data-field="index + 1" />
          </label>
        </form>
        <div data-part="footer">
          <GhostDrawerClose :as="GhostButton" variant="soft" tone="neutral">
            Cancel
          </GhostDrawerClose>
          <GhostButton type="submit" :form="`${side}-form`">
            Save changes
          </GhostButton>
        </div>
      </GhostDrawerContent>
    </GhostDrawer>

    <GhostDialog>
      <GhostDialogTrigger>Open headless dialog</GhostDialogTrigger>
      <GhostHeadlessDialogContent>
        <GhostHeadlessDialogTitle>Headless dialog</GhostHeadlessDialogTitle>
        <div data-part="body">Body</div>
        <div data-part="footer"><button type="button">Done</button></div>
      </GhostHeadlessDialogContent>
    </GhostDialog>

    <button type="button" @click="alertOpen = true">Open alert dialog</button>
    <GhostAlertDialog
      v-model:open="alertOpen"
      title="Alert dialog"
      description="Description"
      confirm-label="Delete"
      :action="() => undefined"
    >
      Body
    </GhostAlertDialog>
  </div>
</template>

<style scoped>
.page {
  padding-block: 50vh 200vh;
}

.fields {
  display: grid;
  gap: 12px;
}

.fields label {
  display: grid;
}
</style>
