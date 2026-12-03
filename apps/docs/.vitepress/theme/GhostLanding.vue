<script setup lang="ts">
import {
  GhostBadge,
  GhostButton,
  GhostCard,
  GhostInlineAlert,
  GhostLink,
  GhostProgress,
  GhostSegmentedControl,
  GhostSegmentedControlItem,
  GhostSwitch,
  GhostTabs,
  GhostTabsContent,
  GhostTabsList,
  GhostTabsTrigger,
} from '@ghostvue/themes'
import {
  GhostTabs as HeadlessTabs,
  GhostTabsContent as HeadlessTabsContent,
  GhostTabsList as HeadlessTabsList,
  GhostTabsTrigger as HeadlessTabsTrigger,
  GhostVisuallyHidden,
} from '@ghostvue/vue'
import { withBase } from 'vitepress'
import {
  computed,
  onMounted,
  onUnmounted,
  ref,
  watch,
  type Component,
} from 'vue'

import { exampleLoader, exampleSource } from '../../../../examples/load'
import { defineDemoPreview } from './demo-preview-async'
import { catalogStatusLabel } from './catalog-status'
import LandingHeadlessPreview from './LandingHeadlessPreview.vue'
import LandingHeroMark from './LandingHeroMark.vue'
import LandingSectionNumber from './LandingSectionNumber.vue'
import LandingSectionRail from './LandingSectionRail.vue'
import { landingConsumerCss } from './landing-consumer-css'
import {
  useLandingMotion,
  useLandingSectionFades,
  type LandingSectionId,
} from './landing-motion'
import { landingProgressionStages } from './landing-progression'
import {
  landingCatalog,
  landingComponentCount,
  landingManifestExcerpt,
} from './landing-surface'
import {
  DOCS_DEFAULT_THEME,
  isDocsThemeName,
  type DocsThemeName,
} from './restore-theme'

/*
 * Docs home page. Every showcase below the hero mounts a typed example SFC
 * from `examples/` through the same lazy loader as `<GhostExample>`, so the
 * page demonstrates the library with the code the component docs already
 * publish. Two layer demos are inline instead. The hero's layer switch must
 * hold the tab selection outside both layers, which a self-contained example
 * cannot. The comparison's headless side (`LandingHeadlessPreview`) must be
 * styled only by the consumer CSS printed beside it, and the headless
 * examples bring scoped CSS of their own. The theming section's product
 * screen is inline too: it renders twice, once per flagship host.
 *
 * Motion: the hero logo's load sequence, the rail's position indicator, and
 * each section's content blocks fading in and out at the viewport edges as
 * the page scrolls (`landing-page.css`, with `useLandingSectionFades` as the
 * fallback for engines without scroll-driven animations). Content in the
 * middle of the viewport is always fully shown, and the server render, the
 * no-JavaScript page and reduced motion show every section in its final
 * state.
 */

/** Lazy live demo for an example id; an unknown id fails the docs build. */
function liveExample(id: string): Component {
  const loader = exampleLoader(id)
  if (!loader) {
    throw new Error(
      `Unknown example "${id}" on the landing page. Add ${id}.vue under examples/.`,
    )
  }
  return defineDemoPreview(loader)
}

/*
 * Hero: one Tabs instance shown in either layer. The selected tab lives here
 * rather than inside either layer, so switching layers remounts the tabs
 * without losing the reader's place. The Themed / Headless control stays
 * mounted across the swap, so keyboard focus never leaves it.
 */
const heroLayers = [
  { value: 'themed', label: 'Themed', from: '@ghostvue/themes' },
  { value: 'headless', label: 'Headless', from: '@ghostvue/vue' },
] as const

const heroLayer = ref<string>('themed')
const heroLayerEntry = computed(
  () =>
    heroLayers.find((layer) => layer.value === heroLayer.value) ??
    heroLayers[0],
)
const heroTab = ref('overview')

const heroTabs = [
  {
    value: 'overview',
    label: 'Overview',
    body: 'Workspace summary and usage snapshots.',
  },
  {
    value: 'members',
    label: 'Members',
    body: 'Invite collaborators and manage roles.',
  },
  {
    value: 'audit',
    label: 'Audit log',
    body: 'Review sign-in events from the past 30 days.',
  },
] as const

/*
 * Themed example and consumer-styled headless primitive of the same
 * component. `css` is the snippet the headless preview injects; the card
 * prints the same string so the two cannot drift.
 */
const layerPairs = (
  [
    { id: 'tabs', label: 'Tabs', component: 'GhostTabs' },
    { id: 'switch', label: 'Switch', component: 'GhostSwitch' },
    { id: 'checkbox', label: 'Checkbox', component: 'GhostCheckbox' },
    { id: 'button', label: 'Button', component: 'GhostButton' },
  ] as const
).map((pair) => ({
  ...pair,
  css: landingConsumerCss[pair.id],
  themed: liveExample(`${pair.id}/themed`),
}))

const layerId = ref('tabs')
const activeLayer = computed(
  () => layerPairs.find((pair) => pair.id === layerId.value) ?? layerPairs[0],
)

/* Progressive escape hatches: one example source per stage. */
const stages = landingProgressionStages

const progressionStage = ref<(typeof stages)[number]['id']>('props')

/*
 * Theming: one small Tideline screen (docs/contributing/demo-world.md),
 * rendered once per flagship at the same time. Each pane is a nested
 * `.ghost-theme` host that sets `data-ghost-theme` only. Its mode is left
 * unset on purpose, so it inherits the page's `data-ghost-mode` and both
 * panes follow the docs appearance toggle. Pinning `data-ghost-mode` on a
 * nested host (as `ThemePreviewPair` does) can let the page flagship's
 * palette win over the pane's, depending on stylesheet order.
 *
 * The section deliberately has no theme picker or appearance switch: the
 * site header already owns both. The two flagships are fixed, so the panes
 * show two different palettes whichever theme the reader picks there.
 */
const retheme = [
  { theme: 'calm', intent: 'Refined enterprise' },
  { theme: 'vibrant', intent: 'Striking expressive' },
] as const

/* Tideline deployments for one project. Keep stable: visual baselines. */
const rethemeDeployments = [
  { channel: 'production', region: 'us-east', status: 'Live', tone: 'success' },
  {
    channel: 'staging',
    region: 'eu-west',
    status: 'Building',
    tone: 'accent',
  },
  { channel: 'preview', region: 'eu-west', status: 'Failed', tone: 'danger' },
] as const

/*
 * The page's flagship, for the themed layer's badge in section 2. The nav
 * switcher writes `data-ghost-theme` on `<html>`; this mirrors it.
 */
const themeName = ref<DocsThemeName>(DOCS_DEFAULT_THEME)
let themeObserver: MutationObserver | undefined

function readDocsTheme(): void {
  const value = document.documentElement.getAttribute('data-ghost-theme')
  themeName.value = value && isDocsThemeName(value) ? value : DOCS_DEFAULT_THEME
}

/* Component surface: the published catalog, one tab per category. */
const catalog = landingCatalog().map((group) => ({
  ...group,
  demo: liveExample(group.featuredExample),
}))
const componentCount = landingComponentCount()
const catalogGroup = ref(catalog[0]?.key ?? '')

/* Agents and tooling. */
const manifestExcerpt = landingManifestExcerpt()

const tooling = [
  {
    title: 'Component manifests',
    body: 'Every component ships a JSON manifest of its props, models, events, slots, parts, and accessibility contract. Docs, lint rules, and agents read the same file.',
    href: '/architecture/component-manifest',
    link: 'Manifest schema',
  },
  {
    title: 'MCP server',
    body: 'A local, read-only Model Context Protocol server lets coding agents list components and fetch manifests, example source, docs, and tokens without guessing.',
    href: '/tooling/mcp-server',
    link: 'Set up @ghostvue/mcp',
  },
  {
    title: 'ESLint plugin',
    body: 'Template rules check props, slots, and v-model bindings against the manifests, so a wrong usage is reported in the editor instead of at runtime.',
    href: '/tooling/eslint-plugin',
    link: 'Configure the rules',
  },
  {
    title: 'Nuxt auto-imports',
    body: 'The Nuxt module auto-imports headless components and composables. Themed components and their CSS reach your app only when you opt in.',
    href: '/auto-imports',
    link: 'Nuxt and auto-imports',
  },
] as const

const root = ref<HTMLElement | null>(null)
const { motionMode } = useLandingMotion()
useLandingSectionFades(root, motionMode)
const activeId = ref<LandingSectionId>('hero')
const heroReplay = ref(0)
let cancelPendingReplay: (() => void) | undefined

/*
 * The hero logo twirls and winks again every time Overview becomes the
 * current section: scrolling back to the top, or activating Overview in the
 * rail (including when it is already current). Moving around inside the
 * hero does not replay it, and leaving the hero cancels a replay that has
 * not started.
 */
function replayHeroMark(): void {
  cancelPendingReplay?.()
  const hero = root.value?.querySelector<HTMLElement>('#hero')
  const mark = hero?.querySelector('.ghost-landing-mark')
  if (!hero || !mark || motionMode.value !== 'hero') return

  // Overview becomes current while part of the mark can still be under the
  // fixed nav, and a smooth trip from the last section can outlast the
  // twirl. Wait until the whole mark clears the nav, so the reader sees the
  // sequence from its start.
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (entry?.intersectionRatio === 1) {
        cancel()
        heroReplay.value += 1
      }
    },
    {
      rootMargin: `-${getComputedStyle(hero).scrollMarginBlockStart} 0px 0px`,
      threshold: 1,
    },
  )

  function cancel(): void {
    observer.disconnect()
    cancelPendingReplay = undefined
  }

  cancelPendingReplay = cancel
  observer.observe(mark)
}

watch(activeId, (section, previous) => {
  if (section !== 'hero') cancelPendingReplay?.()
  else if (previous !== 'hero') replayHeroMark()
})

watch(motionMode, (mode) => {
  if (mode === 'static') cancelPendingReplay?.()
})

onMounted(() => {
  readDocsTheme()
  // The nav theme switcher writes the same attribute; stay in step with it.
  themeObserver = new MutationObserver(readDocsTheme)
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-ghost-theme'],
  })
})

onUnmounted(() => {
  themeObserver?.disconnect()
  cancelPendingReplay?.()
})
</script>

<template>
  <!--
    Density is pinned for the whole page. `calm`, the docs default, is the
    only flagship whose unset density is compact, so without the pin every
    themed component on the page changed size when the reader switched theme
    from the header, and the page moved under them. Compact keeps the
    first view (calm) exactly as it was.
  -->
  <div
    ref="root"
    class="ghost-landing"
    data-ghost-density="compact"
    :data-landing-motion="motionMode"
  >
    <LandingSectionRail v-model="activeId" @overview="replayHeroMark()" />
    <main class="ghost-landing__main">
      <!-- 1. Hero -->
      <section
        id="hero"
        class="ghost-landing__section ghost-landing__section--hero"
        aria-labelledby="ghost-landing-title"
        tabindex="-1"
      >
        <div class="ghost-landing__inner ghost-landing__hero-layout">
          <div class="ghost-landing__hero-copy">
            <LandingHeroMark :key="heroReplay" :motion-mode="motionMode" />
            <GhostBadge variant="outline" tone="accent" size="md">
              Pre-1.0 · on npm
            </GhostBadge>
            <h1 id="ghost-landing-title" class="ghost-landing__title">
              Vue-first, headless-first UI.
            </h1>
            <p class="ghost-landing__tagline">
              Unstyled, accessible Vue primitives in <code>@ghostvue/vue</code>.
              Optional, contrast-tested OKLCH stylesheets in
              <code>@ghostvue/themes</code>.
            </p>
            <div class="ghost-landing__actions">
              <GhostLink
                :href="withBase('/getting-started')"
                appearance="button"
                size="lg"
              >
                Get started
              </GhostLink>
              <GhostLink
                :href="withBase('/components/')"
                appearance="button"
                variant="outline"
                size="lg"
              >
                Browse components
              </GhostLink>
            </div>
          </div>

          <!--
            The layer switch. One Tabs instance renders from either package;
            only the styling and the import line change. The import line is a
            polite live region, so a screen reader hears which package now
            renders the tabs after the segmented control's pressed state.
          -->
          <GhostCard
            class="ghost-landing__hero-demo"
            role="region"
            aria-labelledby="landing-hero-demo-title"
            :data-landing-hero-layer="heroLayerEntry.value"
          >
            <template #header>
              <div class="ghost-landing__layer-header">
                <span
                  id="landing-hero-demo-title"
                  class="ghost-landing__layer-title"
                >
                  One component, two layers
                </span>
                <GhostSegmentedControl
                  v-model="heroLayer"
                  aria-label="Component layer"
                  class="ghost-landing__hero-switch"
                >
                  <GhostSegmentedControlItem
                    v-for="layer in heroLayers"
                    :key="layer.value"
                    :value="layer.value"
                  >
                    {{ layer.label }}
                  </GhostSegmentedControlItem>
                </GhostSegmentedControl>
              </div>
            </template>
            <div
              class="ghost-landing__stage ghost-landing__stage--fill ghost-example__preview"
            >
              <GhostTabs
                v-if="heroLayerEntry.value === 'themed'"
                v-model="heroTab"
              >
                <div class="ghost-landing__hero-tabs">
                  <GhostTabsList aria-label="Project">
                    <GhostTabsTrigger
                      v-for="tab in heroTabs"
                      :key="tab.value"
                      :value="tab.value"
                    >
                      {{ tab.label }}
                    </GhostTabsTrigger>
                  </GhostTabsList>
                  <GhostTabsContent
                    v-for="tab in heroTabs"
                    :key="tab.value"
                    :value="tab.value"
                  >
                    {{ tab.body }}
                  </GhostTabsContent>
                </div>
              </GhostTabs>
              <!-- Deliberately unstyled: the browser's own buttons and text. -->
              <HeadlessTabs v-else v-model="heroTab">
                <div class="ghost-landing__hero-tabs">
                  <HeadlessTabsList aria-label="Project">
                    <HeadlessTabsTrigger
                      v-for="tab in heroTabs"
                      :key="tab.value"
                      :value="tab.value"
                    >
                      {{ tab.label }}
                    </HeadlessTabsTrigger>
                  </HeadlessTabsList>
                  <HeadlessTabsContent
                    v-for="tab in heroTabs"
                    :key="tab.value"
                    :value="tab.value"
                  >
                    {{ tab.body }}
                  </HeadlessTabsContent>
                </div>
              </HeadlessTabs>
            </div>
            <template #footer>
              <p class="ghost-landing__hero-import" aria-live="polite">
                <code class="ghost-landing__import">
                  import { GhostTabs } from '{{ heroLayerEntry.from }}'
                </code>
              </p>
            </template>
          </GhostCard>
        </div>
      </section>

      <!-- 2. Themed and headless -->
      <section
        id="layers"
        class="ghost-landing__section ghost-landing__section--layers"
        aria-labelledby="landing-layers-title"
        tabindex="-1"
      >
        <div class="ghost-landing__inner">
          <header class="ghost-landing__header">
            <h2 id="landing-layers-title">
              Compare themed and headless components
            </h2>
            <p>
              Start styled with <code>@ghostvue/themes</code> or bring your own
              design system with <code>@ghostvue/vue</code>. Both packages share
              component names and accessibility behavior, so you can switch
              layers one component at a time.
            </p>
            <GhostSegmentedControl
              v-model="layerId"
              aria-label="Component to compare"
              class="ghost-landing__layer-picker"
            >
              <GhostSegmentedControlItem
                v-for="pair in layerPairs"
                :key="pair.id"
                :value="pair.id"
              >
                {{ pair.label }}
              </GhostSegmentedControlItem>
            </GhostSegmentedControl>
          </header>

          <div v-if="activeLayer" class="ghost-landing__layers">
            <GhostCard class="ghost-landing__layer" data-landing-layer="themed">
              <template #header>
                <div class="ghost-landing__layer-header">
                  <span class="ghost-landing__layer-title">Themed wrapper</span>
                  <GhostBadge variant="soft" tone="accent">
                    @ghostvue/themes · {{ themeName }}
                  </GhostBadge>
                </div>
              </template>
              <div class="ghost-landing__stage ghost-example__preview">
                <component :is="activeLayer.themed" :key="activeLayer.id" />
              </div>
              <template #footer>
                <code class="ghost-landing__import">
                  import { {{ activeLayer.component }} } from '@ghostvue/themes'
                </code>
              </template>
            </GhostCard>

            <GhostCard
              class="ghost-landing__layer"
              data-landing-layer="headless"
            >
              <template #header>
                <div class="ghost-landing__layer-header">
                  <span class="ghost-landing__layer-title">
                    Headless, styled by you
                  </span>
                  <GhostBadge variant="outline" tone="neutral">
                    @ghostvue/vue
                  </GhostBadge>
                </div>
              </template>
              <!--
                A fixed light canvas stands in for the consumer's own app, so
                its palette reads the same in light and dark docs.
              -->
              <div
                class="ghost-landing__stage ghost-landing__stage--consumer ghost-example__preview"
              >
                <LandingHeadlessPreview
                  :id="activeLayer.id"
                  :key="activeLayer.id"
                />
              </div>
              <figure class="ghost-landing__consumer-figure">
                <figcaption class="ghost-landing__consumer-label">
                  Your CSS
                </figcaption>
                <pre
                  class="ghost-landing__consumer-css"
                ><code data-landing-consumer-source v-text="activeLayer.css" /></pre>
              </figure>
              <template #footer>
                <code class="ghost-landing__import">
                  import { {{ activeLayer.component }} } from '@ghostvue/vue'
                </code>
              </template>
            </GhostCard>
          </div>
        </div>
      </section>

      <!-- 3. Progressive escape hatches -->
      <section
        id="progression"
        class="ghost-landing__section ghost-landing__section--progression"
        aria-labelledby="landing-progression-title"
        tabindex="-1"
      >
        <div class="ghost-landing__inner">
          <header class="ghost-landing__header">
            <h2 id="landing-progression-title">Progressive escape hatches</h2>
            <p>
              Simple use should look simple; consumers meet complexity only when
              their interface requires it. Configuration describes intent, not
              the library's nested DOM.
            </p>
          </header>

          <GhostTabs v-model="progressionStage" orientation="vertical">
            <div class="ghost-landing__progression-layout">
              <div>
                <GhostTabsList aria-label="Progressive escape hatch examples">
                  <GhostTabsTrigger
                    v-for="(stage, index) in stages"
                    :key="stage.id"
                    :value="stage.id"
                  >
                    <span>{{ index + 1 }}. {{ stage.title }}</span>
                    <code>{{ stage.code }}</code>
                  </GhostTabsTrigger>
                </GhostTabsList>
              </div>
              <div>
                <GhostTabsContent
                  v-for="stage in stages"
                  :key="stage.id"
                  :value="stage.id"
                >
                  <GhostCard class="ghost-landing__code-window">
                    <template #header>
                      <div class="ghost-landing__code-window-bar">
                        <span class="ghost-landing__code-window-file">{{
                          stage.file
                        }}</span>
                        <span>{{ stage.note }}</span>
                      </div>
                    </template>
                    <pre
                      tabindex="0"
                    ><code>{{ exampleSource(stage.sourceId) }}</code></pre>
                  </GhostCard>
                </GhostTabsContent>
              </div>
            </div>
          </GhostTabs>
        </div>
      </section>

      <!-- 4. Theming -->
      <section
        id="theming"
        class="ghost-landing__section ghost-landing__section--theming"
        aria-labelledby="landing-theming-title"
        tabindex="-1"
      >
        <div class="ghost-landing__inner ghost-landing__split">
          <div class="ghost-landing__theming-copy">
            <header class="ghost-landing__header">
              <h2 id="landing-theming-title">Retheme without rewrites</h2>
              <p>
                <code>defineTheme</code> compiles a brand colour into
                independently tuned light and dark OKLCH ramps and fails the
                build if a text pair misses WCAG 2 AA. Recipes sit in
                <code class="ghost-landing__code-nowrap"
                  >@layer ghostvue-theme</code
                >
                behind zero-specificity selectors, so your CSS always wins.
              </p>
              <p>
                The same Tideline screen appears twice here. Only the
                <code>data-ghost-theme</code> value on each wrapper differs, and
                both follow the light or dark appearance set in the site header.
              </p>
            </header>
            <GhostLink href="/themes/define-theme">
              Flagships and defineTheme
            </GhostLink>
          </div>

          <div class="ghost-landing__retheme" data-testid="landing-retheme">
            <figure
              v-for="flagship in retheme"
              :key="flagship.theme"
              class="ghost-landing__retheme-pair"
            >
              <figcaption class="ghost-landing__retheme-caption">
                <code>{{ flagship.theme }}</code>
                <span>{{ flagship.intent }}</span>
              </figcaption>
              <!--
                Theme only, no mode: see the note on `retheme` in the script.
                `ghost-example__preview` opts the pane into the docs demo
                reset so VitePress prose styles stay out of the components.
              -->
              <div
                class="ghost-theme ghost-example__preview ghost-landing__retheme-pane"
                role="group"
                :aria-label="`Tideline deployments, ${flagship.theme} theme`"
                :data-ghost-theme="flagship.theme"
                data-testid="landing-retheme-pane"
              >
                <div>
                  <p class="ghost-landing__retheme-title">checkout-api</p>
                  <p class="ghost-landing__retheme-meta">Northstar Studio</p>
                </div>
                <ul
                  class="ghost-landing__retheme-list"
                  aria-label="Recent deployments"
                >
                  <li
                    v-for="deployment in rethemeDeployments"
                    :key="deployment.channel"
                  >
                    <span>
                      <span class="ghost-landing__retheme-channel">{{
                        deployment.channel
                      }}</span>
                      {{ deployment.region }}
                    </span>
                    <GhostBadge :tone="deployment.tone" variant="soft">
                      {{ deployment.status }}
                    </GhostBadge>
                  </li>
                </ul>
                <GhostProgress label="staging rollout" size="sm" :value="60" />
                <div class="ghost-landing__retheme-option">
                  <label :for="`landing-retheme-${flagship.theme}-rollback`">
                    Roll back on failed health check
                  </label>
                  <GhostSwitch
                    :id="`landing-retheme-${flagship.theme}-rollback`"
                    size="sm"
                    default-value
                  />
                </div>
                <div class="ghost-landing__retheme-actions">
                  <GhostButton variant="ghost" tone="neutral" size="sm">
                    View logs
                  </GhostButton>
                  <GhostButton size="sm">Promote to production</GhostButton>
                </div>
              </div>
            </figure>
          </div>
        </div>
      </section>

      <!-- 5. Component surface -->
      <section
        id="components"
        class="ghost-landing__section ghost-landing__section--components"
        aria-labelledby="landing-components-title"
        tabindex="-1"
      >
        <div class="ghost-landing__inner">
          <header class="ghost-landing__header">
            <h2 id="landing-components-title">One catalogue, every layer</h2>
            <p>
              Each page documents headless behavior, themed recipes, keyboard
              support, and runnable examples. Upcoming primitives are tracked in
              the <GhostLink href="/roadmap">component roadmap</GhostLink>.
            </p>
          </header>

          <GhostTabs v-model="catalogGroup">
            <div class="ghost-landing__catalog">
              <div>
                <GhostTabsList aria-label="Component categories">
                  <GhostTabsTrigger
                    v-for="group in catalog"
                    :key="group.key"
                    :value="group.key"
                  >
                    {{ group.label }}
                  </GhostTabsTrigger>
                </GhostTabsList>
              </div>
              <GhostTabsContent
                v-for="group in catalog"
                :key="group.key"
                :value="group.key"
              >
                <div class="ghost-landing__catalog-panel">
                  <div
                    class="ghost-landing__stage ghost-landing__stage--fill ghost-example__preview"
                    :data-landing-example="group.featuredExample"
                  >
                    <component :is="group.demo" />
                  </div>
                  <ul class="ghost-landing__tiles">
                    <li v-for="item in group.items" :key="item.link">
                      <GhostCard
                        as="a"
                        :href="item.link"
                        interactive="spotlight"
                        class="ghost-landing__tile"
                      >
                        <span class="ghost-landing__tile-header">
                          <span class="ghost-landing__tile-title">{{
                            item.label
                          }}</span>
                          <GhostBadge
                            v-if="item.status"
                            variant="outline"
                            :tone="
                              item.status === 'deprecated'
                                ? 'danger'
                                : 'neutral'
                            "
                            :data-status="item.status"
                            ><GhostVisuallyHidden>, </GhostVisuallyHidden
                            >{{ catalogStatusLabel(item.status)
                            }}<GhostVisuallyHidden
                              >.
                            </GhostVisuallyHidden></GhostBadge
                          >
                        </span>
                        <span class="ghost-landing__tile-summary">{{
                          item.summary
                        }}</span>
                      </GhostCard>
                    </li>
                  </ul>
                </div>
              </GhostTabsContent>
            </div>
          </GhostTabs>

          <div class="ghost-landing__section-actions">
            <GhostLink
              :href="withBase('/components/')"
              appearance="button"
              variant="outline"
            >
              Browse all {{ componentCount }} components
            </GhostLink>
          </div>
        </div>
      </section>

      <!-- 6. Agents and tooling -->
      <section
        id="tooling"
        class="ghost-landing__section ghost-landing__section--tooling"
        aria-labelledby="landing-tooling-title"
        tabindex="-1"
      >
        <div class="ghost-landing__inner ghost-landing__split">
          <div>
            <header class="ghost-landing__header">
              <h2 id="landing-tooling-title">Built for agents and tooling</h2>
              <p>
                The contract people read in the docs is the same one your
                editor, your linter, and your coding agent read. Nothing is
                inferred from rendered markup.
              </p>
            </header>
            <GhostCard class="ghost-landing__code-window">
              <template #header>
                <div class="ghost-landing__code-window-bar">
                  <span class="ghost-landing__code-window-file">
                    ghost-button.manifest.json
                  </span>
                  <span>Excerpt of the generated manifest</span>
                </div>
              </template>
              <pre tabindex="0"><code>{{ manifestExcerpt }}</code></pre>
            </GhostCard>
          </div>

          <ul class="ghost-landing__tooling">
            <li v-for="tool in tooling" :key="tool.href">
              <GhostCard class="ghost-landing__tool">
                <h3>{{ tool.title }}</h3>
                <p>{{ tool.body }}</p>
                <template #footer>
                  <GhostLink :href="tool.href" variant="subtle">
                    {{ tool.link }}
                  </GhostLink>
                </template>
              </GhostCard>
            </li>
          </ul>
        </div>
      </section>

      <!-- 7. Closing call to action -->
      <section
        id="get-started"
        class="ghost-landing__section ghost-landing__section--closing"
        aria-labelledby="landing-closing-title"
        tabindex="-1"
      >
        <div class="ghost-landing__inner ghost-landing__closing">
          <header class="ghost-landing__header">
            <h2 id="landing-closing-title">Start with one component.</h2>
            <p>
              Install GhostVue from npm and try a button, dialog, or table in
              your Vue app.
            </p>
            <div class="ghost-landing__closing-actions">
              <GhostLink
                :href="withBase('/getting-started')"
                appearance="button"
                size="lg"
              >
                Read the guide
              </GhostLink>
              <GhostLink
                :href="withBase('/philosophy')"
                appearance="button"
                variant="outline"
                size="lg"
              >
                Why GhostVue
              </GhostLink>
            </div>
          </header>

          <div class="ghost-landing__closing-notice">
            <GhostInlineAlert tone="accent" variant="soft" :heading-level="3">
              <template #title>Pre-1.0 development</template>
              <template #message>
                GhostVue is published on npm. Minor releases may include
                breaking API changes.
              </template>
              <template #actions>
                <div class="ghost-landing__notice-actions">
                  <GhostLink href="/getting-started"
                    >Install GhostVue</GhostLink
                  >
                  <GhostLink href="/contributing/workflow">
                    Contribute
                  </GhostLink>
                </div>
              </template>
            </GhostInlineAlert>
          </div>

          <p class="ghost-landing__footnote">
            <GhostLink href="/llms.txt" variant="subtle">/llms.txt</GhostLink>
            <GhostLink href="/llms-full.txt" variant="subtle">
              /llms-full.txt
            </GhostLink>
            <GhostLink
              href="https://github.com/zprue743/ghostvue"
              variant="subtle"
            >
              GitHub
            </GhostLink>
          </p>
        </div>
      </section>
    </main>
    <LandingSectionNumber :active-id="activeId" :motion-mode="motionMode" />
  </div>
</template>

<style src="./landing-page.css"></style>
