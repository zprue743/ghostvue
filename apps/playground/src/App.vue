<script setup lang="ts">
import {
  computed,
  defineComponent,
  h,
  reactive,
  ref,
  useTemplateRef,
} from 'vue'

import {
  GhostBadge as GhostBadgeThemed,
  GhostButton as GhostButtonThemed,
  GhostCheckbox as GhostCheckboxThemed,
  GhostField as GhostFieldThemed,
  GhostInput as GhostInputThemed,
  GhostNumberInput as GhostNumberInputThemed,
  GhostKbd as GhostKbdThemed,
  GhostPagination as GhostPaginationThemed,
  GhostProgress as GhostProgressThemed,
  GhostSlider as GhostSliderThemed,
  GhostSeparator as GhostSeparatorThemed,
  GhostScrollArea as GhostScrollAreaThemed,
  GhostScrollSpy as GhostScrollSpyThemed,
  GhostEmptyState as GhostEmptyStateThemed,
  GhostInlineAlert as GhostInlineAlertThemed,
  GhostSkeleton as GhostSkeletonThemed,
  GhostRadioGroup as GhostRadioGroupThemed,
  GhostRadioGroupItem as GhostRadioGroupItemThemed,
  GhostSwitch as GhostSwitchThemed,
  GhostTextarea as GhostTextareaThemed,
  GhostToolbar as GhostToolbarThemed,
} from '@ghostvue/themes'

import AmbientReference from './AmbientReference.vue'
import BarChartReference from './BarChartReference.vue'
import BoardReference from './BoardReference.vue'
import ButtonStateMatrix from './ButtonStateMatrix.vue'
import CheckboxGroupReference from './CheckboxGroupReference.vue'
import ChoiceCardReference from './ChoiceCardReference.vue'
import DataGridReference from './DataGridReference.vue'
import GanttReference from './GanttReference.vue'
import LineChartReference from './LineChartReference.vue'
import QueryBuilderReference from './QueryBuilderReference.vue'
import StepperReference from './StepperReference.vue'
import StickToBottomReference from './StickToBottomReference.vue'
import CodeBlockReference from './CodeBlockReference.vue'
import DiffReference from './DiffReference.vue'
import IconReference from './IconReference.vue'
import DataTableMultiSortReference from './DataTableMultiSortReference.vue'
import DataTableReference from './DataTableReference.vue'
import DensityReference from './DensityReference.vue'
import DialogReference from './DialogReference.vue'
import DrawerReference from './DrawerReference.vue'
import TreeReference from './TreeReference.vue'
import ModalPrimitivesReference from './ModalPrimitivesReference.vue'
import MotionReference from './MotionReference.vue'
import OverlayReference from './OverlayReference.vue'
import CollapsibleReference from './CollapsibleReference.vue'
import AccordionReference from './AccordionReference.vue'
import PopoverReference from './PopoverReference.vue'
import PresenceReference from './PresenceReference.vue'
import DropdownMenuReference from './DropdownMenuReference.vue'
import ComboboxReference from './ComboboxReference.vue'
import CommandPaletteReference from './CommandPaletteReference.vue'
import MenubarReference from './MenubarReference.vue'
import SelectReference from './SelectReference.vue'
import TabsReference from './TabsReference.vue'
import SegmentedControlReference from './SegmentedControlReference.vue'
import ToggleGroupReference from './ToggleGroupReference.vue'
import TooltipLayersReference from './TooltipLayersReference.vue'
import TooltipReference from './TooltipReference.vue'
import HoverCardReference from './HoverCardReference.vue'
import FormReference from './FormReference.vue'
import SchedulerReference from './SchedulerReference.vue'
import VisualReference from './VisualReference.vue'
import {
  GhostBadge,
  GhostButton,
  GhostCheckbox,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostInput,
  GhostNumberInput,
  GhostKbd,
  GhostPagination,
  GhostProgress,
  GhostRadioCard,
  GhostRadioGroup,
  GhostRadioGroupItem,
  GhostSlider,
  GhostSeparator,
  GhostScrollArea,
  GhostScrollSpy,
  GhostScrollSpyItem,
  GhostScrollSpyLink,
  GhostScrollSpyList,
  GhostTable,
  GhostTableBody,
  GhostTableCaption,
  GhostTableCell,
  GhostTableFoot,
  GhostTableHead,
  GhostTableHeaderCell,
  GhostTableRow,
  GhostEmptyState,
  GhostInlineAlert,
  GhostSkeleton,
  GhostSwitch,
  GhostTextarea,
  GhostToolbar,
  GhostVisuallyHidden,
  useFocusScope,
  useRovingFocus,
} from '@ghostvue/vue'

const flagships = ['calm', 'vibrant', 'mono'] as const
const flagshipDensities = ['comfortable'] as const

const ScrollSpyAnchor = defineComponent({
  props: { href: { type: String, default: undefined } },
  setup(props, { slots }) {
    return () => h('a', { href: props.href }, slots['default']?.())
  },
})

interface Report {
  name: string
  owner: string
}

const reports = ref<Report[]>([
  { name: 'Q3 revenue', owner: 'Priya' },
  { name: 'Q4 forecast', owner: 'Sam' },
])

const status = ref('')
const activations = ref(0)
const submissions = ref(0)
const pendingActivations = ref(0)
const isPending = ref(false)
const searchQuery = ref('')
const submitName = ref('')
const submittedName = ref('')
const opsEmail = ref('')
const distributionOptIn = ref(false)
const playgroundPaginationPage = ref(4)
const playgroundPaginationFocusPage = ref(1)
const playgroundPaginationLoadingPage = ref(1)
const playgroundPaginationLoadingCount = ref(5)
const playgroundPaginationLoading = ref(false)
const playgroundNotes = ref('Headless notes.')
const playgroundBio = ref('Themed bio.')
const playgroundDraft = ref('Auto-resize this draft.\nAdd more lines to grow.')
const playgroundComment = ref('')
const playgroundCommentSent = ref('')
const playgroundBatchSize = ref(25)
const playgroundNumericFilter = ref<number | null>(100)
const acceptedTerms = ref(false)
const checkboxSubmissions = ref(0)
const notifications = reactive([
  { id: 'product', label: 'Product updates', selected: true },
  { id: 'digest', label: 'Weekly digest', selected: false },
])

const allNotifications = computed(() =>
  notifications.every((item) => item.selected),
)
const someNotifications = computed(
  () => notifications.some((item) => item.selected) && !allNotifications.value,
)

function toggleAllNotifications(checked: boolean): void {
  for (const item of notifications) {
    item.selected = checked
  }
}

function submitCheckboxForm(event: Event): void {
  const form = event.target
  if (!(form instanceof HTMLFormElement)) return
  // Count only when the named checkbox is checked and therefore in FormData.
  if (new FormData(form).has('subscribe')) {
    checkboxSubmissions.value += 1
  }
}

const airplane = ref(false)
const digestSubmitted = ref('')
const digestCadence = ref('daily')
const digestCadenceSubmissions = ref(0)
const digestCadenceFormValue = ref('')

const priceFilter = ref(40)
const priceInterval = ref<readonly [number, number]>([20, 80])
const volumeLevel = ref(55)
const sliderBoundSubmitted = ref('')
const sliderLabInheritedDir = ref<'ltr' | 'rtl'>('rtl')
const sliderLabReactiveDir = ref<'ltr' | 'rtl'>('ltr')
const sliderSingleSm = ref(0)
const sliderSingleMd = ref(50)
const sliderSingleLg = ref(100)
const sliderRangeMd = ref<readonly [number, number]>([0, 100])
const sliderVerticalSm = ref(50)
const sliderVerticalRangeLg = ref<readonly [number, number]>([20, 80])
const sliderReactiveVal = ref(25)

function onSliderFilterSubmit(event: Event): void {
  event.preventDefault()
  const data = new FormData(event.target as HTMLFormElement)
  const low = data.get('price-min')
  const high = data.get('price-max')
  const lowText = typeof low === 'string' ? low : ''
  const highText = typeof high === 'string' ? high : ''
  sliderBoundSubmitted.value = `${lowText}–${highText}`
}

function onDigestSubmit(event: Event): void {
  event.preventDefault()
  const data = new FormData(event.target as HTMLFormElement)
  const digest = data.get('digest')
  digestSubmitted.value = typeof digest === 'string' ? digest : 'off'
}

function submitDigestCadenceForm(event: Event): void {
  event.preventDefault()
  const data = new FormData(event.target as HTMLFormElement)
  const cadence = data.get('digest-cadence')
  if (typeof cadence === 'string') {
    digestCadenceSubmissions.value += 1
    digestCadenceFormValue.value = cadence
  }
}

function remove(name: string) {
  reports.value = reports.value.filter((report) => report.name !== name)
  status.value = `Deleted ${name}`
}

function startPending() {
  pendingActivations.value += 1
  isPending.value = true
}

const trapOpen = ref(false)
const trap = useTemplateRef<HTMLElement>('trap')
useFocusScope(trap, {
  trapped: true,
  loop: true,
  autoFocus: true,
  restoreFocus: true,
})

const trapHiddenOpen = ref(false)
const trapHidden = useTemplateRef<HTMLElement>('trap-hidden')
useFocusScope(trapHidden, {
  trapped: true,
  loop: true,
  autoFocus: true,
  restoreFocus: true,
})

const trapRadioOpen = ref(false)
const trapRadio = useTemplateRef<HTMLElement>('trap-radio')
useFocusScope(trapRadio, {
  trapped: true,
  loop: true,
  autoFocus: true,
  restoreFocus: true,
})

const trapRadioUncheckedOpen = ref(false)
const trapRadioUnchecked = useTemplateRef<HTMLElement>('trap-radio-unchecked')
useFocusScope(trapRadioUnchecked, {
  trapped: true,
  loop: true,
  autoFocus: true,
  restoreFocus: true,
})

const nestedOpen = ref(false)
const nestedInnerOpen = ref(false)
const nestedOuter = useTemplateRef<HTMLElement>('nested-outer')
const nestedInner = useTemplateRef<HTMLElement>('nested-inner')
useFocusScope(nestedOuter, {
  trapped: true,
  loop: true,
  autoFocus: true,
  restoreFocus: true,
})
useFocusScope(nestedInner, {
  trapped: true,
  loop: true,
  autoFocus: true,
  restoreFocus: true,
})

const horizontal = useTemplateRef<HTMLElement>('roving-horizontal')
useRovingFocus(horizontal, { orientation: 'horizontal', loop: true })

const vertical = useTemplateRef<HTMLElement>('roving-vertical')
useRovingFocus(vertical, { orientation: 'vertical', loop: true })

const rtl = useTemplateRef<HTMLElement>('roving-rtl')
useRovingFocus(rtl, { orientation: 'horizontal', dir: 'rtl', loop: true })

const badgeToneModes = ['light', 'dark'] as const
const badgeToneVariants = ['soft', 'solid', 'outline', 'ghost'] as const
const badgeStatusTones = [
  { tone: 'neutral', label: 'Draft' },
  { tone: 'success', label: 'Paid' },
  { tone: 'warning', label: 'Refunded' },
  { tone: 'danger', label: 'Past due' },
] as const

function closeNested(): void {
  nestedInnerOpen.value = false
  nestedOpen.value = false
}

function submitPlaygroundComment(event: Event): void {
  event.preventDefault()
  const value = new FormData(event.target as HTMLFormElement).get('comment')
  playgroundCommentSent.value = typeof value === 'string' ? value : ''
}
</script>

<template>
  <header>
    <!-- Skip link must reveal on focus; without `focusable` it stays invisible. -->
    <GhostVisuallyHidden focusable>
      <a class="skip-link" href="#main">Skip to content</a>
    </GhostVisuallyHidden>
  </header>

  <main id="main" tabindex="-1">
    <h1>GhostVue playground</h1>
    <p>
      Pre-release host for components that have passed the component gate. Focus
      primitives below are fixtures for keyboard tests, not library components.
    </p>

    <section aria-labelledby="visually-hidden-heading">
      <h2 id="visually-hidden-heading">GhostVisuallyHidden</h2>

      <table>
        <caption>
          Saved reports
        </caption>
        <thead>
          <tr>
            <th scope="col">Report</th>
            <th scope="col">Owner</th>
            <!-- Real `th` for AT; sighted users infer the column from context. -->
            <GhostVisuallyHidden as="th" scope="col">
              Actions
            </GhostVisuallyHidden>
          </tr>
        </thead>
        <tbody>
          <tr v-for="report in reports" :key="report.name">
            <td>{{ report.name }}</td>
            <td>{{ report.owner }}</td>
            <td>
              <GhostButton @click="remove(report.name)">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  width="16"
                  height="16"
                >
                  <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" />
                </svg>
                <GhostVisuallyHidden>
                  Delete {{ report.name }}
                </GhostVisuallyHidden>
              </GhostButton>
            </td>
          </tr>
        </tbody>
      </table>

      <p v-if="reports.length === 0">Every report was deleted.</p>

      <!-- Live region must exist before its text changes. -->
      <GhostVisuallyHidden role="status" aria-live="polite">
        {{ status }}
      </GhostVisuallyHidden>
    </section>

    <VisualReference />
    <MotionReference />
    <DensityReference />
    <ButtonStateMatrix />
    <ButtonStateMatrix
      v-for="flagship in flagships"
      :key="flagship"
      :theme="flagship"
      :density-filter="flagshipDensities"
    />
    <AmbientReference />
    <OverlayReference />
    <PopoverReference />
    <DropdownMenuReference />
    <MenubarReference />
    <SelectReference />
    <ComboboxReference />
    <CollapsibleReference />
    <AccordionReference />
    <TooltipReference />
    <TooltipLayersReference />
    <HoverCardReference />
    <DialogReference />
    <DrawerReference />
    <PresenceReference />
    <TreeReference />
    <TabsReference />
    <SegmentedControlReference />
    <ToggleGroupReference />
    <ModalPrimitivesReference />

    <section aria-labelledby="button-heading">
      <h2 id="button-heading">GhostButton</h2>
      <p>Activations: {{ activations }}</p>
      <div class="comparison">
        <fieldset>
          <legend>Headless</legend>
          <p>No theme styles are applied to these buttons.</p>
          <div class="examples">
            <GhostButton @click="activations += 1"> Run action </GhostButton>
            <GhostButton disabled @click="activations += 1">
              Disabled action
            </GhostButton>
          </div>
          <form class="form-example" @submit.prevent="submissions += 1">
            <span>Form submissions: {{ submissions }}</span>
            <div class="examples">
              <GhostButton>Default form action</GhostButton>
              <GhostButton type="submit">Submit form</GhostButton>
            </div>
          </form>
        </fieldset>

        <fieldset class="ghost-theme">
          <legend>System mode</legend>
          <p>
            Unset data-ghost-mode follows prefers-color-scheme from CSS, with no
            script required.
          </p>
          <div class="examples">
            <div class="example">
              <span>System action</span>
              <GhostButtonThemed>System action</GhostButtonThemed>
            </div>
          </div>
        </fieldset>

        <fieldset class="ghost-theme" data-ghost-mode="light">
          <legend>Default theme</legend>
          <p>The same actions with the themed wrapper enabled.</p>
          <div class="examples">
            <div class="example">
              <span>Icon with text</span>
              <GhostButtonThemed @click="activations += 1">
                <span data-part="icon">
                  <svg aria-hidden="true" viewBox="0 0 16 16">
                    <path d="M8 3v10M3 8h10" stroke="currentColor" />
                  </svg>
                </span>
                Add item
              </GhostButtonThemed>
            </div>
            <div class="example">
              <span>Neutral soft</span>
              <GhostButtonThemed
                variant="soft"
                tone="neutral"
                size="sm"
                @click="activations += 1"
              >
                Neutral action
              </GhostButtonThemed>
            </div>
            <div class="example">
              <span>Outline</span>
              <GhostButtonThemed variant="outline" @click="activations += 1">
                Outline action
              </GhostButtonThemed>
            </div>
            <div class="example">
              <span>Danger solid</span>
              <GhostButtonThemed
                tone="danger"
                size="lg"
                @click="activations += 1"
              >
                Delete item
              </GhostButtonThemed>
            </div>
            <div class="example">
              <span>Loading (activations: {{ pendingActivations }})</span>
              <div class="examples">
                <GhostButtonThemed :loading="isPending" @click="startPending">
                  Save changes
                </GhostButtonThemed>
                <GhostButtonThemed
                  variant="ghost"
                  tone="neutral"
                  @click="isPending = false"
                >
                  Reset
                </GhostButtonThemed>
              </div>
            </div>
            <div class="example">
              <span>Custom loading indicator</span>
              <GhostButtonThemed loading>
                <svg
                  data-part="loading-indicator"
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                >
                  <circle
                    cx="8"
                    cy="8"
                    r="5"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                  />
                </svg>
                Publishing
              </GhostButtonThemed>
            </div>
            <div class="example">
              <span>Icon only</span>
              <GhostButtonThemed
                icon-only
                aria-label="Close playground"
                @click="activations += 1"
              >
                <svg data-part="icon" aria-hidden="true" viewBox="0 0 16 16">
                  <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" />
                </svg>
              </GhostButtonThemed>
            </div>
            <div class="example block-example">
              <span>Consumer override</span>
              <GhostButtonThemed
                class="product-button"
                block
                @click="activations += 1"
              >
                Product action
              </GhostButtonThemed>
            </div>
          </div>
        </fieldset>
      </div>
    </section>

    <section aria-labelledby="badge-heading">
      <h2 id="badge-heading">GhostBadge</h2>
      <div class="comparison">
        <fieldset>
          <legend>Headless</legend>
          <p>No theme styles are applied to these badges.</p>
          <div class="examples">
            <GhostBadge>Active</GhostBadge>
            <GhostBadge>12</GhostBadge>
            <GhostBadge>Status: Open</GhostBadge>
          </div>
        </fieldset>

        <fieldset class="ghost-theme" data-ghost-mode="light">
          <legend>Themed badges</legend>
          <p>The same metadata with the themed wrapper enabled.</p>
          <div class="examples">
            <div class="example">
              <span>Soft neutral default</span>
              <GhostBadgeThemed data-testid="themed-badge">
                Active
              </GhostBadgeThemed>
            </div>
            <div class="example">
              <span>Accent with icon</span>
              <GhostBadgeThemed tone="accent">
                <svg data-part="icon" aria-hidden="true" viewBox="0 0 16 16">
                  <circle cx="8" cy="8" r="5" fill="currentColor" />
                </svg>
                Live
              </GhostBadgeThemed>
            </div>
            <div class="example">
              <span>Danger outline</span>
              <GhostBadgeThemed variant="outline" tone="danger">
                Overdue
              </GhostBadgeThemed>
            </div>
            <div class="example">
              <span>Success soft</span>
              <GhostBadgeThemed tone="success">Paid</GhostBadgeThemed>
            </div>
            <div class="example">
              <span>Warning solid</span>
              <GhostBadgeThemed variant="solid" tone="warning">
                Due soon
              </GhostBadgeThemed>
            </div>
            <div class="example">
              <span>Solid md count</span>
              <GhostBadgeThemed variant="solid" size="md">24</GhostBadgeThemed>
            </div>
            <div class="example">
              <span>Icon with hidden name</span>
              <GhostBadgeThemed>
                <svg data-part="icon" aria-hidden="true" viewBox="0 0 16 16">
                  <circle cx="8" cy="8" r="3" fill="currentColor" />
                </svg>
                <GhostVisuallyHidden>New</GhostVisuallyHidden>
              </GhostBadgeThemed>
            </div>
          </div>
          <table>
            <caption>
              Cell statuses
            </caption>
            <thead>
              <tr>
                <th scope="col">Report</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Q3 revenue</td>
                <td><GhostBadgeThemed>Draft</GhostBadgeThemed></td>
              </tr>
            </tbody>
          </table>
        </fieldset>
      </div>
      <div class="comparison">
        <!--
          Mono has a grey accent, so status badges must stay apart by tone.
          The browser suite compares these colors and snapshots each block.
        -->
        <fieldset
          v-for="mode in badgeToneModes"
          :key="mode"
          class="ghost-theme badge-tone-block"
          data-ghost-theme="mono"
          :data-ghost-mode="mode"
          :data-testid="`badge-tones-mono-${mode}`"
        >
          <legend>Mono status tones, {{ mode }}</legend>
          <div
            v-for="variant in badgeToneVariants"
            :key="variant"
            class="examples"
            :data-variant-row="variant"
          >
            <GhostBadgeThemed
              v-for="tone in badgeStatusTones"
              :key="tone.tone"
              :tone="tone.tone"
              :variant="variant"
              :data-tone-sample="tone.tone"
            >
              {{ tone.label }}
            </GhostBadgeThemed>
          </div>
        </fieldset>
      </div>
    </section>

    <section aria-labelledby="checkbox-heading">
      <h2 id="checkbox-heading">GhostCheckbox</h2>
      <div class="comparison">
        <fieldset>
          <legend>Headless</legend>
          <div class="checkbox-list">
            <label>
              <GhostCheckbox
                v-model="acceptedTerms"
                data-testid="checkbox-terms"
              />
              Accept terms
            </label>
            <label>
              <GhostCheckbox
                :model-value="allNotifications"
                :indeterminate="someNotifications"
                data-testid="checkbox-select-all"
                @update:model-value="toggleAllNotifications"
              />
              All notifications
            </label>
            <label v-for="item in notifications" :key="item.id">
              <GhostCheckbox
                v-model="item.selected"
                :data-testid="`checkbox-${item.id}`"
              />
              {{ item.label }}
            </label>
            <label>
              <GhostCheckbox disabled data-testid="checkbox-disabled" />
              Disabled option
            </label>
            <label>
              <GhostCheckbox
                :model-value="false"
                :indeterminate="true"
                data-testid="checkbox-mixed-reject"
              />
              Mixed, controlled false (ignores update)
            </label>
          </div>
          <form class="form-example" @submit.prevent="submitCheckboxForm">
            <span>Subscribe submissions: {{ checkboxSubmissions }}</span>
            <label>
              <GhostCheckbox name="subscribe" data-testid="checkbox-form" />
              Subscribe
            </label>
            <GhostButton type="submit">Submit checkbox form</GhostButton>
          </form>
        </fieldset>

        <fieldset class="ghost-theme" data-ghost-mode="light">
          <legend>Themed checkboxes</legend>
          <div class="checkbox-list">
            <label>
              <GhostCheckboxThemed data-testid="checkbox-themed" />
              Accent
            </label>
            <label>
              <GhostCheckboxThemed
                size="sm"
                tone="neutral"
                data-testid="checkbox-themed-neutral"
              />
              Neutral small
            </label>
            <label>
              <GhostCheckboxThemed
                size="lg"
                tone="danger"
                data-testid="checkbox-themed-danger"
              />
              Danger large
            </label>
            <label>
              <GhostCheckboxThemed
                :model-value="false"
                :indeterminate="true"
                data-testid="checkbox-mixed-reject-themed"
              />
              Mixed reject (themed)
            </label>
          </div>
        </fieldset>
      </div>
    </section>

    <section aria-labelledby="trap-heading">
      <h2 id="trap-heading">Focus scope</h2>
      <button type="button" data-testid="open-trap" @click="trapOpen = true">
        Open trap
      </button>
      <button
        type="button"
        data-testid="open-trap-hidden"
        @click="trapHiddenOpen = true"
      >
        Open trap with hidden first stop
      </button>
      <button
        type="button"
        data-testid="open-trap-radio"
        @click="trapRadioOpen = true"
      >
        Open trap with trailing radio group
      </button>
      <button
        type="button"
        data-testid="open-trap-radio-unchecked"
        @click="trapRadioUncheckedOpen = true"
      >
        Open trap with unchecked radio group
      </button>
      <div
        v-if="trapOpen"
        ref="trap"
        tabindex="-1"
        role="dialog"
        aria-labelledby="trap-title"
        data-testid="trap"
      >
        <h3 id="trap-title">Trapped dialog</h3>
        <button type="button" data-testid="trap-first">Trap first</button>
        <button type="button" data-testid="trap-last">Trap last</button>
        <button
          type="button"
          data-testid="close-trap"
          @click="trapOpen = false"
        >
          Close trap
        </button>
      </div>
      <div
        v-if="trapHiddenOpen"
        ref="trap-hidden"
        tabindex="-1"
        role="dialog"
        aria-labelledby="trap-hidden-title"
        data-testid="trap-hidden"
      >
        <h3 id="trap-hidden-title">Trap with v-show-like hidden item</h3>
        <div style="display: none">
          <button type="button" data-testid="trap-hidden-first">
            Hidden first
          </button>
        </div>
        <button type="button" data-testid="trap-hidden-visible">
          Visible first
        </button>
        <button type="button" data-testid="trap-hidden-last">Trap last</button>
        <button
          type="button"
          data-testid="close-trap-hidden"
          @click="trapHiddenOpen = false"
        >
          Close trap hidden
        </button>
      </div>
      <div
        v-if="trapRadioOpen"
        ref="trap-radio"
        tabindex="-1"
        role="dialog"
        aria-labelledby="trap-radio-title"
        data-testid="trap-radio"
      >
        <h3 id="trap-radio-title">Trap with trailing radio group</h3>
        <button
          type="button"
          data-testid="close-trap-radio"
          @click="trapRadioOpen = false"
        >
          Close trap radio
        </button>
        <label>
          <input
            type="radio"
            name="trap-radio-group"
            value="a"
            checked
            data-testid="trap-radio-checked"
          />
          Checked option
        </label>
        <label>
          <input
            type="radio"
            name="trap-radio-group"
            value="b"
            data-testid="trap-radio-trailing-unchecked"
          />
          Trailing unchecked option
        </label>
      </div>
      <div
        v-if="trapRadioUncheckedOpen"
        ref="trap-radio-unchecked"
        tabindex="-1"
        role="dialog"
        aria-labelledby="trap-radio-unchecked-title"
        data-testid="trap-radio-unchecked"
      >
        <h3 id="trap-radio-unchecked-title">Trap with unchecked radio group</h3>
        <label>
          <input
            type="radio"
            name="trap-radio-unchecked-group"
            value="a"
            data-testid="trap-radio-unchecked-1"
          />
          Option 1
        </label>
        <label>
          <input
            type="radio"
            name="trap-radio-unchecked-group"
            value="b"
            data-testid="trap-radio-unchecked-2"
          />
          Option 2
        </label>
        <button
          type="button"
          data-testid="close-trap-radio-unchecked"
          @click="trapRadioUncheckedOpen = false"
        >
          Close trap unchecked radio
        </button>
      </div>

      <button
        type="button"
        data-testid="open-nested"
        @click="nestedOpen = true"
      >
        Open nested outer
      </button>
      <div
        v-if="nestedOpen"
        ref="nested-outer"
        tabindex="-1"
        role="dialog"
        aria-labelledby="nested-outer-title"
        data-testid="nested-outer"
      >
        <h3 id="nested-outer-title">Outer trap</h3>
        <button type="button" data-testid="nested-outer-first">
          Outer first
        </button>
        <button
          type="button"
          data-testid="open-nested-inner"
          @click="nestedInnerOpen = true"
        >
          Open nested inner
        </button>
        <div
          v-if="nestedInnerOpen"
          ref="nested-inner"
          tabindex="-1"
          role="dialog"
          aria-labelledby="nested-inner-title"
          data-testid="nested-inner"
        >
          <h3 id="nested-inner-title">Inner trap</h3>
          <button type="button" data-testid="nested-inner-first">
            Inner first
          </button>
          <button type="button" data-testid="nested-inner-last">
            Inner last
          </button>
          <button
            type="button"
            data-testid="close-nested-inner"
            @click="nestedInnerOpen = false"
          >
            Close nested inner
          </button>
        </div>
        <button type="button" data-testid="nested-outer-last">
          Outer last
        </button>
        <button type="button" data-testid="close-nested" @click="closeNested">
          Close nested outer
        </button>
      </div>
    </section>

    <section aria-labelledby="pagination-heading">
      <h2 id="pagination-heading">GhostPagination</h2>
      <fieldset>
        <legend>Headless pages</legend>
        <GhostPagination
          v-model="playgroundPaginationPage"
          :page-count="15"
          aria-label="Playground result pages"
          data-testid="pagination-headless"
          class="playground-pagination"
        />
        <p data-testid="pagination-page-status">
          Paged results: page {{ playgroundPaginationPage }} of 15
        </p>
      </fieldset>
      <fieldset>
        <legend>Focus retention</legend>
        <GhostPagination
          v-model="playgroundPaginationFocusPage"
          :page-count="3"
          aria-label="Playground focus pages"
          data-testid="pagination-focus-edge"
          class="playground-pagination"
        />
      </fieldset>
      <fieldset>
        <legend>Disabled while a page loads</legend>
        <GhostPagination
          v-model="playgroundPaginationLoadingPage"
          :page-count="playgroundPaginationLoadingCount"
          :disabled="playgroundPaginationLoading"
          aria-label="Pages that load"
          data-testid="pagination-loading"
          class="playground-pagination"
          @update:model-value="playgroundPaginationLoading = true"
        />
        <button type="button" @click="playgroundPaginationLoading = false">
          Finish loading the page
        </button>
        <button type="button" @click="playgroundPaginationLoadingCount = 3">
          Shrink to 3 pages
        </button>
      </fieldset>
      <fieldset>
        <legend>Compact themed</legend>
        <div class="ghost-theme">
          <GhostPaginationThemed
            :page-count="6"
            :default-page="2"
            size="sm"
            aria-label="Playground compact pages"
            data-testid="pagination-themed"
          />
        </div>
      </fieldset>
    </section>

    <section aria-labelledby="progress-heading">
      <h2 id="progress-heading">GhostProgress</h2>
      <GhostProgress
        class="playground-progress"
        label="Uploading report"
        :value="40"
        data-testid="progress-determinate"
      />
      <GhostProgress
        class="playground-progress"
        label="Uploading files"
        :value="3"
        :max="10"
        value-text="3 of 10 files"
        data-testid="progress-value-text"
      />
      <GhostProgress
        class="playground-progress"
        label="Preparing export"
        data-testid="progress-indeterminate"
      />
      <div
        class="progress-themed ghost-theme"
        data-testid="progress-themed-stack"
      >
        <GhostProgressThemed
          label="Compact export"
          size="sm"
          tone="neutral"
          :value="70"
          data-testid="progress-themed"
        />
        <GhostProgressThemed
          label="Deleting rows"
          tone="danger"
          data-testid="progress-themed-indeterminate"
        />
      </div>
    </section>

    <section aria-labelledby="slider-heading">
      <h2 id="slider-heading">GhostSlider</h2>
      <p>Price ceiling: {{ priceFilter }}</p>
      <GhostSlider
        v-model="priceFilter"
        aria-label="Price ceiling"
        :min="0"
        :max="200"
        :step="10"
        data-testid="slider-single"
      />
      <p>
        Interval:
        {{ priceInterval[0] }}–{{ priceInterval[1] }}
      </p>
      <GhostSlider
        v-model="priceInterval"
        range
        aria-label="Price band"
        :min="0"
        :max="200"
        :step="10"
        data-testid="slider-range"
      />
      <form
        class="form-example"
        data-testid="slider-filter-form"
        @submit.prevent="onSliderFilterSubmit"
      >
        <GhostSlider
          v-model="priceInterval"
          range
          aria-label="Filter bounds"
          name="price-min"
          name-max="price-max"
          :min="0"
          :max="200"
          :step="10"
        />
        <GhostButtonThemed type="submit">Apply filter</GhostButtonThemed>
      </form>
      <p data-testid="slider-filter-result">
        Filter applied: {{ sliderBoundSubmitted || 'none' }}
      </p>
      <div
        class="slider-themed ghost-theme"
        data-testid="slider-themed-stack"
        style="display: flex; gap: 1.5rem; align-items: flex-end"
      >
        <GhostSliderThemed
          v-model="volumeLevel"
          aria-label="Master volume"
          tone="neutral"
          data-testid="slider-themed"
        />
        <GhostSliderThemed
          :model-value="30"
          orientation="vertical"
          aria-label="Vertical fader"
          size="lg"
          disabled
          data-testid="slider-themed-vertical"
        />
      </div>
      <div class="ghost-theme" data-testid="slider-geometry-lab">
        <div style="display: flex; gap: 0.75rem; margin-block: 0.75rem">
          <button
            type="button"
            data-testid="slider-toggle-inherited-dir"
            @click="
              sliderLabInheritedDir =
                sliderLabInheritedDir === 'rtl' ? 'ltr' : 'rtl'
            "
          >
            Toggle inherited dir ({{ sliderLabInheritedDir }})
          </button>
          <button
            type="button"
            data-testid="slider-toggle-reactive-dir"
            @click="
              sliderLabReactiveDir =
                sliderLabReactiveDir === 'rtl' ? 'ltr' : 'rtl'
            "
          >
            Toggle reactive dir ({{ sliderLabReactiveDir }})
          </button>
        </div>
        <div
          :dir="sliderLabInheritedDir"
          data-testid="slider-inherited-dir-host"
          style="
            display: flex;
            flex-wrap: wrap;
            gap: 1.5rem;
            align-items: center;
          "
        >
          <GhostSliderThemed
            v-model="sliderSingleSm"
            size="sm"
            aria-label="Horizontal single sm"
            data-testid="slider-lab-h-single-sm"
          />
          <GhostSliderThemed
            v-model="sliderSingleMd"
            size="md"
            aria-label="Horizontal single md"
            data-testid="slider-lab-h-single-md"
          />
          <GhostSliderThemed
            v-model="sliderSingleLg"
            size="lg"
            aria-label="Horizontal single lg"
            data-testid="slider-lab-h-single-lg"
          />
          <GhostSliderThemed
            v-model="sliderRangeMd"
            range
            size="md"
            aria-label="Horizontal range md"
            data-testid="slider-lab-h-range-md"
          />
          <GhostSliderThemed
            v-model="sliderVerticalSm"
            orientation="vertical"
            size="sm"
            aria-label="Vertical single sm"
            data-testid="slider-lab-v-single-sm"
          />
          <GhostSliderThemed
            v-model="sliderVerticalRangeLg"
            range
            orientation="vertical"
            size="lg"
            aria-label="Vertical range lg"
            data-testid="slider-lab-v-range-lg"
          />
        </div>
        <div style="margin-block-start: 0.75rem">
          <GhostSliderThemed
            v-model="sliderReactiveVal"
            :dir="sliderLabReactiveDir"
            size="lg"
            aria-label="Reactive dir slider"
            data-testid="slider-lab-reactive-dir"
          />
        </div>
      </div>
    </section>

    <section aria-labelledby="input-heading">
      <h2 id="input-heading">GhostInput</h2>
      <div class="field">
        <label for="playground-search">Search reports</label>
        <GhostInput
          id="playground-search"
          v-model="searchQuery"
          type="search"
          name="q"
          placeholder="Forecast"
          data-testid="input-search"
        />
        <p data-testid="input-search-value">{{ searchQuery }}</p>
      </div>
      <div class="field">
        <label for="playground-disabled">Disabled filter</label>
        <GhostInput
          id="playground-disabled"
          disabled
          default-value="cannot edit"
        />
      </div>
      <div class="field">
        <label for="playground-readonly">Readonly owner</label>
        <GhostInput id="playground-readonly" readonly default-value="Priya" />
      </div>
      <div class="field">
        <label for="playground-invalid">Invalid query</label>
        <GhostInput id="playground-invalid" invalid default-value="???" />
      </div>
      <div class="field">
        <label for="playground-required">Required name</label>
        <GhostInput id="playground-required" required />
      </div>
      <form class="form-example" @submit.prevent="submittedName = submitName">
        <div class="field">
          <label for="playground-submit-name">Submit name</label>
          <GhostInput
            id="playground-submit-name"
            v-model="submitName"
            name="name"
          />
        </div>
        <GhostButtonThemed data-testid="input-submit" type="submit">
          Save name
        </GhostButtonThemed>
        <p data-testid="input-submitted">{{ submittedName }}</p>
      </form>
      <div class="field ghost-theme">
        <label for="playground-themed">Themed filter</label>
        <GhostInputThemed id="playground-themed" placeholder="Themed" block />
      </div>
    </section>

    <section aria-labelledby="field-heading">
      <h2 id="field-heading">GhostField</h2>
      <GhostField data-testid="field-headless">
        <GhostFieldLabel>Ops contact email</GhostFieldLabel>
        <GhostFieldDescription>
          Escalation address for on-call rotations.
        </GhostFieldDescription>
        <GhostFieldControl v-slot="field">
          <GhostInput
            v-bind="field"
            v-model="opsEmail"
            name="ops-email"
            data-testid="field-input"
          />
        </GhostFieldControl>
      </GhostField>
      <p data-testid="field-input-value">{{ opsEmail }}</p>
      <GhostField invalid data-testid="field-invalid">
        <GhostFieldLabel required>Distribution list</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostInput
            v-bind="field"
            default-value="incomplete"
            name="distribution"
            data-testid="field-invalid-input"
          />
        </GhostFieldControl>
        <GhostFieldError>Provide a complete mailing list id.</GhostFieldError>
      </GhostField>
      <GhostField>
        <GhostFieldLabel associate="wrap">
          <GhostFieldControl v-slot="field">
            <GhostCheckbox
              v-bind="field"
              v-model="distributionOptIn"
              name="distribution-opt-in"
              data-testid="field-checkbox"
            />
          </GhostFieldControl>
          Include me on distribution digests
        </GhostFieldLabel>
      </GhostField>
      <GhostFieldThemed class="ghost-theme" data-testid="field-themed">
        <GhostFieldLabel>Billing contact</GhostFieldLabel>
        <GhostFieldDescription>
          Receives renewal paperwork only.
        </GhostFieldDescription>
        <GhostFieldControl v-slot="field">
          <GhostInputThemed
            v-bind="field"
            name="billing-contact"
            data-testid="field-themed-input"
          />
        </GhostFieldControl>
      </GhostFieldThemed>
    </section>

    <section aria-labelledby="number-input-heading">
      <h2 id="number-input-heading">GhostNumberInput</h2>
      <label for="pg-batch-size">Batch size</label>
      <GhostNumberInput
        id="pg-batch-size"
        v-model="playgroundBatchSize"
        :min="5"
        :max="50"
        :step="5"
        name="batch-size"
        data-testid="number-input-headless"
      />
      <p data-testid="number-input-batch-readout">
        Batch commits: {{ playgroundBatchSize }}
      </p>
      <GhostNumberInputThemed
        v-model="playgroundNumericFilter"
        :min="0"
        :step="10"
        :format-options="{ style: 'decimal' }"
        locale="en-US"
        block
        name="numeric-filter"
        aria-label="Numeric filter threshold"
        data-testid="number-input-themed"
      />
    </section>

    <section
      aria-labelledby="radio-group-heading"
      data-testid="radio-group-section"
    >
      <h2 id="radio-group-heading">GhostRadioGroup</h2>
      <GhostRadioGroup v-model="digestCadence" name="digest-cadence-demo">
        <label>
          <GhostRadioGroupItem value="daily" data-testid="radio-group-daily" />
          Daily summary
        </label>
        <label>
          <GhostRadioGroupItem
            value="weekly"
            data-testid="radio-group-weekly"
          />
          Weekly rollup
        </label>
        <label>
          <GhostRadioGroupItem
            value="quiet"
            disabled
            data-testid="radio-group-quiet"
          />
          Quiet mode (disabled)
        </label>
      </GhostRadioGroup>
      <p>Cadence model: {{ digestCadence }}</p>
      <GhostRadioGroup>
        <label>
          <GhostRadioGroupItem
            value="alpha"
            data-testid="radio-group-implicit-a"
          />
          Implicit alpha
        </label>
        <label>
          <GhostRadioGroupItem
            value="beta"
            data-testid="radio-group-implicit-b"
          />
          Implicit beta
        </label>
      </GhostRadioGroup>
      <div dir="rtl" data-testid="radio-group-rtl">
        <GhostRadioGroup
          orientation="horizontal"
          name="rtl-cadence"
          default-value="first"
        >
          <label>
            <GhostRadioGroupItem
              value="first"
              data-testid="radio-group-rtl-first"
            />
            RTL first
          </label>
          <label>
            <GhostRadioGroupItem
              value="second"
              data-testid="radio-group-rtl-second"
            />
            RTL second
          </label>
        </GhostRadioGroup>
        <GhostRadioGroup
          orientation="horizontal"
          name="rtl-card-cadence"
          default-value="first"
        >
          <GhostRadioCard value="first" data-testid="radio-card-rtl-first">
            RTL card first
          </GhostRadioCard>
          <GhostRadioCard value="second" data-testid="radio-card-rtl-second">
            RTL card second
          </GhostRadioCard>
        </GhostRadioGroup>
      </div>
      <form class="form-example" @submit="submitDigestCadenceForm">
        <span>Digest cadence submissions: {{ digestCadenceSubmissions }}</span>
        <GhostRadioGroup
          v-model="digestCadence"
          name="digest-cadence"
          default-value="daily"
        >
          <label>
            <GhostRadioGroupItem
              value="daily"
              data-testid="radio-group-form-daily"
            />
            Daily
          </label>
          <label>
            <GhostRadioGroupItem
              value="weekly"
              data-testid="radio-group-form-weekly"
            />
            Weekly
          </label>
        </GhostRadioGroup>
        <GhostButton type="submit">Submit digest cadence</GhostButton>
        <p v-if="digestCadenceFormValue">
          Digest cadence value: {{ digestCadenceFormValue }}
        </p>
      </form>
      <fieldset class="ghost-theme">
        <legend>Themed cadence</legend>
        <GhostRadioGroupThemed
          v-model="digestCadence"
          orientation="horizontal"
          name="digest-cadence-themed"
        >
          <label>
            <GhostRadioGroupItemThemed value="daily" />
            Daily
          </label>
          <label>
            <GhostRadioGroupItemThemed value="weekly" />
            Weekly
          </label>
        </GhostRadioGroupThemed>
      </fieldset>
    </section>

    <section aria-labelledby="textarea-heading">
      <h2 id="textarea-heading">GhostTextarea</h2>
      <div class="textarea-stack">
        <label for="pg-notes">Notes</label>
        <GhostTextarea
          id="pg-notes"
          v-model="playgroundNotes"
          name="notes"
          data-testid="textarea-headless"
        />

        <label for="pg-bio">Bio</label>
        <GhostTextareaThemed
          id="pg-bio"
          v-model="playgroundBio"
          data-testid="textarea-themed"
        />

        <label for="pg-disabled">Disabled</label>
        <GhostTextareaThemed
          id="pg-disabled"
          default-value="Cannot edit"
          disabled
          data-testid="textarea-disabled"
        />

        <label for="pg-readonly">Readonly</label>
        <GhostTextareaThemed
          id="pg-readonly"
          default-value="Visible, not editable"
          readonly
          data-testid="textarea-readonly"
        />

        <label for="pg-invalid">Invalid</label>
        <GhostTextareaThemed
          id="pg-invalid"
          default-value="Needs more detail"
          invalid
          required
          data-testid="textarea-invalid"
        />

        <label for="pg-draft">Draft</label>
        <GhostTextareaThemed
          id="pg-draft"
          v-model="playgroundDraft"
          :rows="3"
          :max-rows="6"
          auto-resize
          data-testid="textarea-auto-resize"
        />
      </div>

      <form
        class="form-example"
        data-testid="textarea-form"
        @submit="submitPlaygroundComment"
      >
        <label for="pg-comment">Comment</label>
        <GhostTextareaThemed
          id="pg-comment"
          v-model="playgroundComment"
          name="comment"
          required
          data-testid="textarea-comment"
        />
        <GhostButtonThemed type="submit">Send comment</GhostButtonThemed>
        <p v-if="playgroundCommentSent" data-testid="textarea-comment-sent">
          Sent: {{ playgroundCommentSent }}
        </p>
      </form>
    </section>

    <section aria-labelledby="switch-heading">
      <h2 id="switch-heading">GhostSwitch</h2>
      <p>Airplane: {{ airplane ? 'on' : 'off' }}</p>
      <div class="switch-row">
        <label for="playground-airplane">Airplane mode</label>
        <GhostSwitch id="playground-airplane" v-model="airplane" />
      </div>
      <div class="switch-row">
        <label for="playground-switch-disabled">Disabled alerts</label>
        <GhostSwitch id="playground-switch-disabled" disabled default-value />
      </div>
      <div class="switch-row">
        <label for="playground-switch-readonly">Read-only policy</label>
        <GhostSwitch id="playground-switch-readonly" readonly default-value />
      </div>
      <form class="form-example" @submit="onDigestSubmit">
        <div class="switch-row">
          <label for="playground-digest">Daily digest</label>
          <GhostSwitch
            id="playground-digest"
            name="digest"
            value="daily"
            default-value
          />
        </div>
        <div class="examples">
          <GhostButton type="submit">Save digest</GhostButton>
          <GhostButton type="reset">Reset digest</GhostButton>
        </div>
        <p>Digest submitted: {{ digestSubmitted || 'none' }}</p>
      </form>
      <fieldset class="ghost-theme">
        <legend>Themed switch</legend>
        <div class="switch-row">
          <label for="playground-dark">Dark mode</label>
          <GhostSwitchThemed id="playground-dark" />
        </div>
      </fieldset>
    </section>

    <section aria-labelledby="table-heading">
      <h2 id="table-heading">GhostTable</h2>
      <GhostTable data-testid="table-invoices">
        <GhostTableCaption>Open invoices</GhostTableCaption>
        <GhostTableHead>
          <GhostTableRow>
            <GhostTableHeaderCell scope="col">Invoice</GhostTableHeaderCell>
            <GhostTableHeaderCell scope="col">Status</GhostTableHeaderCell>
          </GhostTableRow>
        </GhostTableHead>
        <GhostTableBody>
          <GhostTableRow>
            <GhostTableCell>INV-9</GhostTableCell>
            <GhostTableCell>Open</GhostTableCell>
          </GhostTableRow>
        </GhostTableBody>
      </GhostTable>
      <GhostTable data-testid="table-metrics">
        <GhostTableHead>
          <GhostTableRow>
            <GhostTableHeaderCell scope="col">Metric</GhostTableHeaderCell>
            <GhostTableHeaderCell scope="col">Value</GhostTableHeaderCell>
          </GhostTableRow>
        </GhostTableHead>
        <GhostTableBody>
          <GhostTableRow>
            <GhostTableHeaderCell scope="row">Errors</GhostTableHeaderCell>
            <GhostTableCell>0</GhostTableCell>
          </GhostTableRow>
        </GhostTableBody>
        <GhostTableFoot>
          <GhostTableRow>
            <GhostTableCell colspan="2">Last 24h</GhostTableCell>
          </GhostTableRow>
        </GhostTableFoot>
      </GhostTable>
      <GhostTable contain-horizontal data-testid="table-contained">
        <GhostTableCaption>Wide columns</GhostTableCaption>
        <GhostTableHead>
          <GhostTableRow>
            <GhostTableHeaderCell scope="col">Alpha</GhostTableHeaderCell>
            <GhostTableHeaderCell scope="col">Beta</GhostTableHeaderCell>
            <GhostTableHeaderCell scope="col">Gamma</GhostTableHeaderCell>
            <GhostTableHeaderCell scope="col">Delta</GhostTableHeaderCell>
          </GhostTableRow>
        </GhostTableHead>
        <GhostTableBody>
          <GhostTableRow>
            <GhostTableCell>1</GhostTableCell>
            <GhostTableCell>2</GhostTableCell>
            <GhostTableCell>3</GhostTableCell>
            <GhostTableCell>4</GhostTableCell>
          </GhostTableRow>
        </GhostTableBody>
      </GhostTable>
    </section>

    <section
      aria-labelledby="scroll-area-heading"
      data-testid="scroll-area-playground"
    >
      <h2 id="scroll-area-heading">GhostScrollArea</h2>
      <GhostScrollArea
        label="Playground log"
        data-testid="scroll-area-vertical"
        style="max-block-size: 6rem; max-inline-size: 18rem"
      >
        <p v-for="line in 10" :key="line">Log line {{ line }}</p>
      </GhostScrollArea>
      <GhostScrollArea
        label="Horizontal column scroll"
        orientation="horizontal"
        data-testid="scroll-area-horizontal"
        style="max-inline-size: 12rem; margin-block-start: 1rem"
      >
        <div style="display: flex; gap: 1rem; width: max-content">
          <span v-for="col in 8" :key="col">Col {{ col }}</span>
        </div>
      </GhostScrollArea>
      <div class="ghost-theme" style="margin-block-start: 1rem">
        <GhostScrollAreaThemed
          label="Themed inbox"
          data-testid="scroll-area-themed"
          style="max-block-size: 5rem; max-inline-size: 14rem"
        >
          <p v-for="item in 6" :key="item">Item {{ item }}</p>
        </GhostScrollAreaThemed>
      </div>
      <GhostScrollArea
        data-testid="scroll-area-with-focusable"
        style="
          max-block-size: 5rem;
          max-inline-size: 14rem;
          margin-block-start: 1rem;
        "
      >
        <button type="button">Inside control</button>
        <p v-for="row in 6" :key="row">Row {{ row }}</p>
      </GhostScrollArea>
    </section>

    <section
      aria-labelledby="scroll-spy-heading"
      data-testid="scroll-spy-playground"
    >
      <h2 id="scroll-spy-heading">GhostScrollSpy</h2>
      <GhostScrollSpy
        label="Playground sections"
        data-testid="scroll-spy-playground-nav"
        style="position: sticky; inset-block-start: 0; margin-block-end: 1rem"
      >
        <GhostScrollSpyList>
          <GhostScrollSpyItem>
            <GhostScrollSpyLink
              :as="ScrollSpyAnchor"
              target="scroll-spy-play-intro"
              data-testid="scroll-spy-link-intro"
            >
              Intro
            </GhostScrollSpyLink>
          </GhostScrollSpyItem>
          <GhostScrollSpyItem>
            <GhostScrollSpyLink
              target="scroll-spy-play-details"
              data-testid="scroll-spy-link-details"
            >
              Details
            </GhostScrollSpyLink>
          </GhostScrollSpyItem>
        </GhostScrollSpyList>
      </GhostScrollSpy>
      <section
        id="scroll-spy-play-intro"
        tabindex="-1"
        style="min-block-size: 70vh"
      >
        <h3>Intro</h3>
        <p v-for="line in 8" :key="line">Intro copy {{ line }}</p>
      </section>
      <section
        id="scroll-spy-play-details"
        tabindex="-1"
        style="min-block-size: 70vh"
      >
        <h3>Details</h3>
        <p v-for="line in 8" :key="line">Details copy {{ line }}</p>
      </section>
      <div class="ghost-theme" style="margin-block-start: 1rem">
        <GhostScrollSpyThemed label="Themed" data-testid="scroll-spy-themed">
          <GhostScrollSpyList>
            <GhostScrollSpyItem>
              <GhostScrollSpyLink target="scroll-spy-play-intro">
                Intro
              </GhostScrollSpyLink>
            </GhostScrollSpyItem>
          </GhostScrollSpyList>
        </GhostScrollSpyThemed>
      </div>
    </section>

    <section aria-labelledby="separator-heading">
      <h2 id="separator-heading">GhostSeparator</h2>
      <div data-testid="separator-stack">
        <p>Above the rule</p>
        <GhostSeparator data-testid="separator-horizontal" />
        <p>Below the rule</p>
      </div>
      <GhostSeparator decorative data-testid="separator-decorative" />
      <div
        class="separator-toolbar ghost-theme"
        data-testid="separator-toolbar"
      >
        <GhostButtonThemed size="sm">Cut</GhostButtonThemed>
        <GhostSeparatorThemed
          orientation="vertical"
          data-testid="separator-vertical"
        />
        <GhostButtonThemed size="sm">Copy</GhostButtonThemed>
      </div>
    </section>

    <section aria-labelledby="toolbar-heading">
      <h2 id="toolbar-heading">GhostToolbar</h2>
      <p>
        Table and chart action bars use one tab stop with arrow keys among
        controls.
      </p>
      <fieldset>
        <legend>Headless</legend>
        <GhostToolbar
          label="Selection tools"
          data-testid="toolbar-horizontal"
          class="toolbar-demo"
        >
          <GhostButton type="button">Edit row</GhostButton>
          <GhostButton type="button" disabled>Lock row</GhostButton>
          <GhostButton type="button">Duplicate row</GhostButton>
          <GhostSeparator orientation="vertical" />
          <GhostButton type="button">Archive row</GhostButton>
        </GhostToolbar>
      </fieldset>
      <fieldset class="ghost-theme" data-ghost-mode="light">
        <legend>Themed action bar</legend>
        <GhostToolbarThemed
          label="Bulk operations"
          data-testid="toolbar-themed"
        >
          <GhostButtonThemed size="sm">Assign</GhostButtonThemed>
          <GhostSeparatorThemed orientation="vertical" />
          <GhostButtonThemed size="sm" tone="danger">Remove</GhostButtonThemed>
        </GhostToolbarThemed>
      </fieldset>
    </section>

    <section aria-labelledby="roving-heading">
      <h2 id="roving-heading">Roving focus</h2>
      <button type="button" data-testid="before-roving">Before roving</button>
      <div
        ref="roving-horizontal"
        role="toolbar"
        aria-label="Horizontal roving demo"
        data-testid="roving-horizontal"
      >
        <button type="button">One</button>
        <button type="button" disabled>Two</button>
        <button type="button">Three</button>
        <button type="button">Four</button>
      </div>
      <div
        ref="roving-vertical"
        role="toolbar"
        aria-label="Vertical roving demo"
        aria-orientation="vertical"
        data-testid="roving-vertical"
      >
        <button type="button">Alpha</button>
        <button type="button">Beta</button>
        <button type="button">Gamma</button>
      </div>
      <div
        ref="roving-rtl"
        role="toolbar"
        aria-label="RTL roving demo"
        dir="rtl"
        data-testid="roving-rtl"
      >
        <button type="button">Rightmost</button>
        <button type="button">Middle</button>
        <button type="button">Leftmost</button>
      </div>
    </section>

    <section aria-labelledby="inline-alert-heading">
      <h2 id="inline-alert-heading">GhostInlineAlert</h2>
      <div class="comparison">
        <fieldset>
          <legend>Headless static alert</legend>
          <GhostInlineAlert as="section" data-testid="headless-inline-alert">
            <template #title>Filters are active</template>
            <template #message>
              Showing rows that match your current search.
            </template>
          </GhostInlineAlert>
        </fieldset>

        <fieldset class="ghost-theme" data-ghost-mode="light">
          <legend>Themed load failure</legend>
          <GhostInlineAlertThemed
            tone="danger"
            variant="outline"
            data-testid="themed-inline-alert"
          >
            <template #title>Unable to load table</template>
            <template #message>
              A network error prevented rows from loading.
            </template>
            <template #actions>
              <GhostButtonThemed type="button">Retry load</GhostButtonThemed>
            </template>
          </GhostInlineAlertThemed>
        </fieldset>
      </div>
    </section>

    <section aria-labelledby="empty-state-heading">
      <h2 id="empty-state-heading">GhostEmptyState</h2>
      <div class="comparison">
        <fieldset>
          <legend>Headless empty panels</legend>
          <p>Unstyled structure only; spacing comes from the playground.</p>
          <GhostEmptyState data-testid="headless-empty-state">
            <template #title>No invoices on file</template>
            <template #description>
              Upload a CSV or connect billing to see rows here.
            </template>
            <template #actions>
              <GhostButton type="button">Import CSV</GhostButton>
            </template>
          </GhostEmptyState>
        </fieldset>

        <fieldset class="ghost-theme" data-ghost-mode="light">
          <legend>Themed empty panels</legend>
          <p>Default theme layout and muted description text.</p>
          <GhostEmptyStateThemed data-testid="themed-empty-state">
            <template #visual>
              <svg
                aria-hidden="true"
                viewBox="0 0 40 40"
                width="40"
                height="40"
              >
                <rect
                  x="6"
                  y="10"
                  width="28"
                  height="20"
                  rx="4"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                />
              </svg>
            </template>
            <template #title>No subscriptions yet</template>
            <template #description>
              Plans you sell will be listed once the first customer subscribes.
            </template>
            <template #actions>
              <GhostButtonThemed type="button">Create plan</GhostButtonThemed>
            </template>
          </GhostEmptyStateThemed>
        </fieldset>
      </div>
    </section>

    <section aria-labelledby="skeleton-heading">
      <h2 id="skeleton-heading">GhostSkeleton</h2>
      <p>
        Decorative placeholders. Assistive technology should hear the caption,
        not the bones.
      </p>
      <div class="examples">
        <GhostSkeleton
          data-testid="headless-skeleton"
          style="display: inline-block; inline-size: 8rem; block-size: 1rem"
        />
      </div>
      <fieldset class="ghost-theme" data-ghost-mode="light">
        <legend>Skeleton theme</legend>
        <div class="examples">
          <GhostSkeletonThemed
            data-testid="themed-skeleton-text"
            style="inline-size: 8rem"
          />
          <GhostSkeletonThemed
            shape="rect"
            data-testid="themed-skeleton-rect"
            style="inline-size: 8rem"
          />
          <GhostSkeletonThemed
            shape="circle"
            data-testid="themed-skeleton-circle"
          />
          <GhostSkeletonThemed
            shape="circle"
            data-testid="themed-skeleton-circle-sm"
            style="inline-size: 1.5rem"
          />
        </div>
        <table aria-busy="true" data-testid="skeleton-table">
          <caption>
            Loading invoices
          </caption>
          <thead>
            <tr>
              <th scope="col">Invoice</th>
              <th scope="col">Owner</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <GhostSkeletonThemed as="td" />
              <GhostSkeletonThemed as="td" style="inline-size: 6rem" />
            </tr>
          </tbody>
        </table>
      </fieldset>
    </section>

    <!-- After visual fixtures so extra page height does not shift snapshot
         clips. PC labels only: Apple glyphs can load a fallback font and
         change rasterization of earlier shots. -->
    <section aria-labelledby="form-reset-heading">
      <h2 id="form-reset-heading">Form reset</h2>
      <form class="form-example" data-testid="form-reset-suite">
        <div class="field">
          <label for="form-reset-input">Reset input</label>
          <GhostInput
            id="form-reset-input"
            data-testid="form-reset-input"
            default-value="seed"
            name="reset-input"
          />
        </div>
        <div class="field">
          <label for="form-reset-textarea">Reset textarea</label>
          <GhostTextarea
            id="form-reset-textarea"
            data-testid="form-reset-textarea"
            default-value="seed"
            name="reset-notes"
          />
        </div>
        <div class="field">
          <GhostCheckbox
            id="form-reset-checkbox"
            data-testid="form-reset-checkbox"
            default-value
            name="reset-agree"
          />
          <label for="form-reset-checkbox">Reset checkbox</label>
        </div>
        <div class="switch-row">
          <label for="form-reset-switch">Reset switch</label>
          <GhostSwitch
            id="form-reset-switch"
            data-testid="form-reset-switch"
            name="reset-alerts"
            aria-label="Reset switch"
          />
        </div>
        <GhostRadioGroup
          name="reset-cadence"
          default-value="weekly"
          data-testid="form-reset-radio-group"
        >
          <legend>Reset cadence</legend>
          <label>
            <GhostRadioGroupItem
              value="daily"
              data-testid="form-reset-radio-daily"
            />
            Daily
          </label>
          <label>
            <GhostRadioGroupItem
              value="weekly"
              data-testid="form-reset-radio-weekly"
            />
            Weekly
          </label>
        </GhostRadioGroup>
        <GhostButton type="reset" data-testid="form-reset-trigger">
          Reset suite
        </GhostButton>
      </form>
    </section>

    <section aria-labelledby="kbd-heading">
      <h2 id="kbd-heading">GhostKbd</h2>
      <p>
        Reload with <GhostKbd>F5</GhostKbd>. Save:
        <GhostKbd :keys="['mod', 's']" platform="pc" />.
      </p>
      <p class="ghost-theme">
        Themed:
        <GhostKbdThemed :keys="['mod', 's']" platform="pc" />
        <GhostKbdThemed size="sm">Esc</GhostKbdThemed>
      </p>
    </section>
    <CommandPaletteReference />
    <CheckboxGroupReference />
    <ChoiceCardReference />
    <DataTableReference />
    <DataTableMultiSortReference />
    <DataGridReference />
    <StepperReference />
    <CodeBlockReference />
    <DiffReference />
    <IconReference />
    <FormReference />
    <!-- Mounts only on ?query-builder, so it adds nothing to the default page. -->
    <QueryBuilderReference />
    <!-- Last on purpose: sections above keep their page offsets, which the
         playground visual baselines (for example the choice-card gallery,
         whose shot is wider than its scroll container) are sensitive to. -->
    <StickToBottomReference />
    <!-- After the last section, so no section above changes its offset. -->
    <GanttReference />
    <BoardReference />
    <SchedulerReference />
    <LineChartReference />
    <BarChartReference />
  </main>
</template>

<style scoped>
main {
  font-family: system-ui, sans-serif;
  margin: 2rem;
}

/* Ghost* / --ghost-* identifiers are long unbreakable tokens.
 * Wrap them at the 320px overflow check instead of widening the page. */
main :is(h1, h2, h3, code) {
  overflow-wrap: anywhere;
}

/* Skip-link target; not an interactive control. */
main:focus {
  outline: none;
}

table {
  border-collapse: collapse;
}

/* Headless GhostTable scroll-container gets playground-owned horizontal containment. */
main :deep(.ghost-table-scroll-container) {
  max-inline-size: 100%;
  overflow-x: auto;
}

th,
td {
  border: 1px solid #767676;
  padding: 0.5rem 0.75rem;
  text-align: start;
}

/*
 * Headless buttons get a playground-owned target; themed instances size
 * themselves. Themed wrappers copy this block's scope attribute to their inner
 * root, so exclude the direct children of `.ghost-themed-scope`.
 */
button:not(.ghost-themed-scope > *) {
  min-block-size: 2.75rem;
  min-inline-size: 2.75rem;
}

/*
 * The library ships no styling, so the playground owns visible focus for
 * headless controls. Themed controls keep the theme's focus ring.
 */
:focus-visible:not(.ghost-themed-scope > *) {
  outline: 0.2rem solid Highlight;
  outline-offset: 0.15rem;
}

.skip-link {
  display: inline-block;
  margin: 0.5rem;
}

.comparison {
  display: grid;
  gap: 1rem;
  /* One shrinking column at 320px; side-by-side only when 18rem tracks fit. */
  grid-template-columns: minmax(0, 1fr);
}

@media (min-width: 44rem) {
  .comparison {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

fieldset {
  min-inline-size: 0;
}

.examples {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.form-example {
  display: grid;
  gap: 0.5rem;
  margin-block-start: 1rem;
}

.example {
  align-items: flex-start;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.badge-tone-block {
  display: grid;
  gap: 0.75rem;
}

.block-example {
  flex: 1 1 100%;
}

.field {
  display: grid;
  gap: 0.35rem;
  margin-block-start: 1rem;
}

.separator-toolbar {
  align-items: stretch;
  display: flex;
  gap: 0.75rem;
  margin-block-start: 1rem;
}

.playground-pagination :deep(.ghost-pagination__list) {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

.playground-pagination :deep(button) {
  appearance: none;
  background: Canvas;
  border: 1px solid GrayText;
  border-radius: 0.25rem;
  color: CanvasText;
  cursor: pointer;
  min-inline-size: 2rem;
  padding: 0.25rem 0.5rem;
}

.playground-pagination :deep(button[aria-current='page']) {
  background: Highlight;
  color: HighlightText;
}

.toolbar-demo {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

/* Headless progress ships no visuals; playground-owned track, not the themed recipe. */
.playground-progress {
  background: Canvas;
  block-size: 0.5rem;
  border: 1px solid GrayText;
  border-radius: 999px;
  inline-size: min(100%, 24rem);
  overflow: hidden;
}

.playground-progress [data-part='indicator'] {
  background: CanvasText;
  block-size: 100%;
}

.playground-progress[data-state='indeterminate'] [data-part='indicator'] {
  inline-size: 40%;
}

.progress-themed {
  display: grid;
  gap: 1rem;
  inline-size: min(100%, 24rem);
  margin-block-start: 1rem;
}

.textarea-stack {
  display: grid;
  gap: 0.75rem;
  max-inline-size: 32rem;
}

.checkbox-list {
  display: grid;
  gap: 0.5rem;
  justify-items: start;
}

.checkbox-list label {
  align-items: center;
  display: flex;
  gap: 0.5rem;
}

.switch-row {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-block: 0.5rem;
}
</style>
