<script setup lang="ts">
import { shallowRef } from 'vue'

import { GhostConfigProvider } from '@ghostvue/vue'
import {
  GhostButton,
  GhostCard,
  GhostDropdownMenu,
  GhostDropdownMenuContent,
  GhostDropdownMenuItem,
  GhostDropdownMenuTrigger,
  GhostNumberInput,
  GhostSubmenu,
  GhostSubmenuContent,
  GhostSubmenuTrigger,
} from '@ghostvue/themes'

const message = shallowRef('No change yet.')
</script>

<template>
  <GhostConfigProvider locale="en-GB">
    <div class="storefronts">
      <GhostCard>
        <h2 class="storefronts__title">Left to right</h2>
        <GhostNumberInput
          :default-value="1250.5"
          aria-label="Price, left to right"
        />
      </GhostCard>

      <!--
        `dir` on the element lays the region out. `dir` on the provider lets
        the menu keep that direction in <body>, outside the element. The locale
        still comes from the outer provider.
      -->
      <GhostConfigProvider dir="rtl">
        <GhostCard dir="rtl">
          <h2 class="storefronts__title">Right to left</h2>
          <div class="storefronts__row">
            <GhostNumberInput
              :default-value="1250.5"
              aria-label="Price, right to left"
            />
            <GhostDropdownMenu>
              <GhostDropdownMenuTrigger :as="GhostButton" variant="outline">
                Page actions
              </GhostDropdownMenuTrigger>
              <GhostDropdownMenuContent placement="bottom-start" :offset="4">
                <GhostDropdownMenuItem @select="message = 'Preview opened.'">
                  Preview
                </GhostDropdownMenuItem>
                <GhostSubmenu>
                  <GhostSubmenuTrigger>Publish to</GhostSubmenuTrigger>
                  <GhostSubmenuContent>
                    <GhostDropdownMenuItem
                      @select="message = 'Published to staging.'"
                    >
                      Staging
                    </GhostDropdownMenuItem>
                    <GhostDropdownMenuItem
                      @select="message = 'Published to the live site.'"
                    >
                      Live site
                    </GhostDropdownMenuItem>
                  </GhostSubmenuContent>
                </GhostSubmenu>
              </GhostDropdownMenuContent>
            </GhostDropdownMenu>
          </div>
        </GhostCard>
      </GhostConfigProvider>

      <p role="status" class="storefronts__status">{{ message }}</p>
    </div>
  </GhostConfigProvider>
</template>

<style scoped>
.storefronts {
  display: grid;
  gap: 1rem;
  grid-template-columns: minmax(0, 1fr);
  inline-size: 100%;
  max-inline-size: 28rem;
}

.storefronts__title {
  font-size: 1rem;
  margin: 0 0 0.75rem;
}

.storefronts__row {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.storefronts__status {
  margin: 0;
}
</style>
