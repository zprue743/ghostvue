<script setup lang="ts">
import { createApp, ref } from 'vue'

import {
  GhostCalendar,
  GhostConfigProvider,
  GhostDialogContent,
  provideGhostConfig,
  useGhostConfig,
  type GhostConfigOptions,
  type GhostConfigProviderProps,
} from '../src'

import { markUsed } from './mark-used'

const options = ref<GhostConfigOptions>({ locale: 'de-DE', portalTo: null })
const providerProps: GhostConfigProviderProps = { dir: 'rtl' }

// An object, a ref and a getter, with and without an application.
provideGhostConfig({ locale: 'de-DE', dir: undefined })
provideGhostConfig(options)
provideGhostConfig(() => ({ portalTo: '#overlays' }), createApp({}))

// @ts-expect-error an option no component reads is not part of the type
provideGhostConfig({ size: 'sm' })
// @ts-expect-error `auto` is an attribute value, not a direction
provideGhostConfig({ dir: 'auto' })

const config = useGhostConfig()
const locale: string | undefined = config.value.locale
// @ts-expect-error the merged options are read-only
config.value.locale = 'fr-FR'

markUsed(locale)
</script>

<template>
  <GhostConfigProvider v-bind="providerProps" locale="de-DE" :portal-to="null">
    <!-- Unset can be written out, for a wrapper that forwards its own prop. -->
    <GhostCalendar :locale="undefined" />
    <GhostDialogContent :portal-to="undefined" />
  </GhostConfigProvider>
</template>
