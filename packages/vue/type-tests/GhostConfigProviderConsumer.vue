<script setup lang="ts">
import { createApp, ref, type Component } from 'vue'

import {
  GhostCalendar,
  GhostConfigProvider,
  GhostDialogContent,
  GhostLink,
  provideGhostConfig,
  useGhostConfig,
  type GhostConfigMessages,
  type GhostConfigOptions,
  type GhostConfigProviderProps,
  type GhostLinkResolver,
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

const messages: GhostConfigMessages = {
  select: { required: 'Choose a plan.' },
  tagsInput: { removeLabel: (value) => `Remove label ${value}` },
}
provideGhostConfig({ messages })
// @ts-expect-error a family without a `messages` prop has no key
provideGhostConfig({ messages: { pagination: {} } })
// @ts-expect-error a member the family does not have
provideGhostConfig({ messages: { select: { loading: 'Loading' } } })

declare const RouterLink: Component
const resolveLink: GhostLinkResolver = (href) =>
  href.startsWith('/') ? { as: RouterLink, to: href } : undefined
provideGhostConfig({ resolveLink })
// @ts-expect-error a resolver must say what to render
provideGhostConfig({ resolveLink: (href) => ({ to: href }) })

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
    <GhostLink :as="undefined" href="/settings">Settings</GhostLink>
  </GhostConfigProvider>
</template>
