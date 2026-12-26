<script setup>
import { ref } from 'vue'

import {
  GhostButton,
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogDescription,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostDialogTrigger,
  GhostDrawer,
  GhostDrawerContent,
  GhostDrawerDescription,
  GhostDrawerOverlay,
  GhostDrawerTitle,
  GhostDrawerTrigger,
  GhostField,
  GhostFieldControl,
  GhostFieldLabel,
  GhostInput,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostToastProvider,
  GhostToastViewport,
  semanticTokens,
} from '@ghostvue/themes'

import AssistantRecipes from './AssistantRecipes.vue'
import BoardRecipes from './BoardRecipes.vue'
import ComponentRecipes from './ComponentRecipes.vue'
import DataRecipes from './DataRecipes.vue'
import FocusRecipes from './FocusRecipes.vue'
import FormRecipes from './FormRecipes.vue'
import GanttRecipes from './GanttRecipes.vue'
import QueryRecipes from './QueryRecipes.vue'
import ShellRecipes from './ShellRecipes.vue'
import ToastButton from './ToastButton.vue'
import VirtualRecipes from './VirtualRecipes.vue'

const workspace = ref('Ada')
const region = ref('eu')

// A token inspector reads each public custom property from the semantic-only
// export. The production build fails if the packed entry does not export it.
const semanticCssVars = Object.values(semanticTokens).map(
  (token) => token.cssVar,
)
</script>

<template>
  <GhostToastProvider>
    <main>
      <GhostField>
        <GhostFieldLabel>Workspace name</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostInput
            v-bind="field"
            v-model="workspace"
            name="workspace"
            data-smoke="input"
          />
        </GhostFieldControl>
      </GhostField>

      <GhostSelect v-model="region" placeholder="Region">
        <GhostSelectTrigger aria-label="Region" data-smoke="select-trigger">
          <GhostSelectValue />
        </GhostSelectTrigger>
        <GhostSelectContent>
          <GhostSelectOption value="eu">Europe</GhostSelectOption>
          <GhostSelectOption value="us">United States</GhostSelectOption>
        </GhostSelectContent>
      </GhostSelect>

      <GhostDialog>
        <GhostDialogTrigger :as="GhostButton" data-smoke="dialog-trigger"
          >Open dialog</GhostDialogTrigger
        >
        <GhostDialogOverlay />
        <GhostDialogContent>
          <GhostDialogTitle>Smoke dialog</GhostDialogTitle>
          <GhostDialogDescription
            >Mounted from packed tarballs.</GhostDialogDescription
          >
          <GhostDialogClose :as="GhostButton" data-smoke="dialog-close"
            >Close</GhostDialogClose
          >
        </GhostDialogContent>
      </GhostDialog>

      <GhostDrawer>
        <GhostDrawerTrigger :as="GhostButton" data-smoke="drawer-trigger"
          >Open drawer</GhostDrawerTrigger
        >
        <GhostDrawerOverlay />
        <GhostDrawerContent>
          <GhostDrawerTitle>Smoke drawer</GhostDrawerTitle>
          <GhostDrawerDescription
            >Also mounted from packed tarballs.</GhostDrawerDescription
          >
        </GhostDrawerContent>
      </GhostDrawer>

      <ToastButton />

      <FormRecipes />

      <DataRecipes />

      <ComponentRecipes />

      <QueryRecipes />

      <VirtualRecipes />

      <GanttRecipes />

      <BoardRecipes />

      <FocusRecipes />

      <ShellRecipes />

      <AssistantRecipes />

      <ul data-smoke="semantic-tokens" hidden>
        <li v-for="cssVar in semanticCssVars" :key="cssVar">{{ cssVar }}</li>
      </ul>
    </main>
    <GhostToastViewport />
  </GhostToastProvider>
</template>
