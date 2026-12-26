<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  reactive,
  ref,
  shallowRef,
  useId,
} from 'vue'
import {
  GhostForm,
  type GhostFormInvalidPayload,
  type GhostFormSubmitPayload,
} from '@ghostvue/vue'
import {
  GhostButton,
  GhostCheckbox,
  GhostCheckboxGroup,
  GhostCombobox,
  GhostComboboxContent,
  GhostComboboxEmpty,
  GhostComboboxInput,
  GhostComboboxOption,
  GhostDialog,
  GhostDialogClose,
  GhostDialogContent,
  GhostDialogDescription,
  GhostDialogOverlay,
  GhostDialogTitle,
  GhostField,
  GhostFieldControl,
  GhostFieldDescription,
  GhostFieldError,
  GhostFieldLabel,
  GhostFileUpload,
  GhostFileUploadDropzone,
  GhostFileUploadItem,
  GhostFileUploadItemRemove,
  GhostFileUploadList,
  GhostFileUploadTrigger,
  GhostInlineAlert,
  GhostInput,
  GhostNumberInput,
  GhostRadioGroup,
  GhostRadioGroupItem,
  GhostSelect,
  GhostSelectContent,
  GhostSelectOption,
  GhostSelectTrigger,
  GhostSelectValue,
  GhostSwitch,
  GhostTagsInput,
  GhostTextarea,
  useGhostToast,
  type GhostFileUploadRejection,
} from '@ghostvue/themes'

import {
  alertTopics,
  channels,
  cloneSettings,
  defaultSettings,
  descriptionMaxLength,
  fieldLabels,
  memberCount,
  regions,
  roles,
  seatLimitMax,
  sendSettings,
  settingsSchema,
  type SavedWorkspaceSettings,
  type WorkspaceSettings,
} from './settings'
import './workspace-settings.css'

const { toast } = useGhostToast()
const prefix = useId()

/*
 * The form edits `values`; `saved` is what the last successful save stored
 * (the defaults until then). Reset copies `saved` back, so it discards
 * unsaved edits rather than wiping settings that were already saved.
 */
const saved = shallowRef<WorkspaceSettings>(defaultSettings())
const values = reactive<WorkspaceSettings>(cloneSettings(saved.value))

// Logo files are not settings text, so they sit outside the schema; the
// upload reports its own rejections (wrong type, too large) in the field.
// The saved logo is kept beside `saved` so Reset restores it too.
const logo = shallowRef<File[]>([])
const savedLogo = shallowRef<File[]>([])
const logoRejections = shallowRef<GhostFileUploadRejection[]>([])

/*
 * One polite live region that exists from first render, so its text change
 * is announced. Focus moves to the first invalid field at the same time,
 * which reads that field's own error; this adds how many fields still need
 * attention, which the focused field alone cannot say.
 */
const announcement = ref('')
const showSummary = ref(false)

const descriptionLength = computed(() => values.description.trim().length)

function fieldCount(count: number): string {
  return `${String(count)} ${count === 1 ? 'field needs' : 'fields need'} attention`
}

/** Errors in screen order, for the summary above the form actions. */
function summaryItems(
  fieldErrors: Readonly<Record<string, readonly string[]>>,
): { path: string; label: string; message: string }[] {
  return Object.keys(fieldLabels).flatMap((path) => {
    const message = fieldErrors[path]?.[0]
    return message ? [{ path, label: fieldLabels[path] ?? path, message }] : []
  })
}

async function announce(message: string): Promise<void> {
  // Clear first so the same count is announced again on a repeat submit.
  announcement.value = ''
  await nextTick()
  announcement.value = message
}

function onInvalid({
  fieldErrors,
}: GhostFormInvalidPayload<WorkspaceSettings>): void {
  showSummary.value = true
  const count = summaryItems(fieldErrors).length
  void announce(`Settings not saved. ${fieldCount(count)}.`)
}

/*
 * The save in flight, if any. Reset and leaving the page cancel it, so a save
 * the reader discarded can never land afterwards and overwrite the restored
 * values or announce "Settings saved".
 */
let saving: AbortController | undefined

function cancelSave(): void {
  saving?.abort()
  saving = undefined
}

type SettingsSubmit = GhostFormSubmitPayload<
  SavedWorkspaceSettings,
  WorkspaceSettings
>

/** Stores the validated `output`, not whatever is typed while the save runs. */
async function save({ output, setFormErrors }: SettingsSubmit): Promise<void> {
  const request = new AbortController()
  saving = request
  // The file list is replaced, never mutated, so keeping the array is enough.
  const submittedLogo = logo.value
  try {
    await sendSettings(output, request.signal)
  } catch {
    if (request.signal.aborted) return
    // The edits stay in the form, so Save settings tries again with them.
    setFormErrors(['The settings were not saved. Your changes are still here.'])
    void announce('Settings not saved. Your changes are still here.')
    return
  }
  // Cancelled at the last moment, or by a request that ignores the signal.
  if (request.signal.aborted) return
  saved.value = cloneSettings(output)
  savedLogo.value = submittedLogo
  toast({
    title: 'Settings saved',
    description: `${output.name} is up to date.`,
  })
}

/**
 * `waitUntil` keeps the form submitting (and the Save button in its loading
 * state) until the save settles, and blocks a second submit meanwhile.
 */
function onSubmit(submit: SettingsSubmit): void {
  showSummary.value = false
  announcement.value = ''
  cancelSave()
  submit.waitUntil(save(submit))
}

/** Runs after `reset()` clears the form's errors and tracking state. */
function onReset(): void {
  cancelSave()
  Object.assign(values, cloneSettings(saved.value))
  logo.value = savedLogo.value
  logoRejections.value = []
  showSummary.value = false
  void announce('Changes discarded.')
}

onBeforeUnmount(cancelSave)

function onLogoChange(next: File[]): void {
  logo.value = next
  logoRejections.value = []
}

/* Danger zone: a confirmation that names the workspace, then a sample toast. */
const deleteOpen = ref(false)
const deleteConfirmation = ref('')
const canDelete = computed(
  () => deleteConfirmation.value.trim() === saved.value.handle,
)

function setDeleteOpen(open: boolean): void {
  deleteOpen.value = open
  if (open) deleteConfirmation.value = ''
}

function confirmDelete(): void {
  if (!canDelete.value) return
  deleteOpen.value = false
  toast({
    title: 'Workspace not deleted',
    description: `Sample only: ${saved.value.name} stays in this demo.`,
  })
}
</script>

<template>
  <section class="settings-workspace" aria-labelledby="settings-title">
    <header class="settings-workspace__heading">
      <h2 id="settings-title">Workspace settings</h2>
      <p>
        Northstar Studio on Tideline. Changes apply to every project in the
        workspace.
      </p>
    </header>

    <GhostForm
      v-slot="{ fieldErrors, formErrors, isSubmitting, reset }"
      class="settings-form"
      :schema="settingsSchema"
      :values="values"
      validate-on="blur"
      aria-labelledby="settings-title"
      @invalid="onInvalid"
      @submit="onSubmit"
      @reset="onReset"
    >
      <section
        class="settings-section"
        :aria-labelledby="`${prefix}-profile`"
        role="group"
      >
        <div class="settings-section__intro">
          <h3 :id="`${prefix}-profile`">Workspace profile</h3>
          <p>How the workspace appears to members and in invoices.</p>
        </div>
        <div class="settings-section__fields">
          <GhostField name="name" required>
            <GhostFieldLabel>Workspace name</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostInput
                v-bind="field"
                v-model="values.name"
                autocomplete="organization"
                block
              />
            </GhostFieldControl>
            <GhostFieldError />
          </GhostField>

          <GhostField name="handle" required>
            <GhostFieldLabel>Workspace handle</GhostFieldLabel>
            <GhostFieldDescription>
              Used in URLs, such as tideline.example/{{
                values.handle.trim() || 'handle'
              }}.
            </GhostFieldDescription>
            <GhostFieldControl v-slot="field">
              <GhostInput
                v-bind="field"
                v-model="values.handle"
                autocomplete="off"
                spellcheck="false"
                block
              />
            </GhostFieldControl>
            <GhostFieldError />
          </GhostField>

          <GhostField name="description">
            <GhostFieldLabel>Description</GhostFieldLabel>
            <GhostFieldDescription>
              {{ descriptionLength }} of {{ descriptionMaxLength }} characters.
            </GhostFieldDescription>
            <GhostFieldControl v-slot="field">
              <GhostTextarea
                v-bind="field"
                v-model="values.description"
                :rows="3"
              />
            </GhostFieldControl>
            <GhostFieldError />
          </GhostField>

          <!--
            The logo is not part of the schema: the upload enforces type and
            size itself, and its rejections drive this field's error.
          -->
          <GhostField :invalid="logoRejections.length > 0">
            <GhostFieldLabel>Logo</GhostFieldLabel>
            <GhostFieldDescription
              >PNG or SVG, up to 1 MB. Stays in this
              browser.</GhostFieldDescription
            >
            <GhostFieldControl v-slot="field">
              <GhostFileUpload
                v-slot="{ entries }"
                v-bind="field"
                :model-value="logo"
                accept=".png,.svg,image/png,image/svg+xml"
                :max-file-size="1_000_000"
                :max-files="1"
                @update:model-value="onLogoChange"
                @reject="logoRejections = $event"
              >
                <GhostFileUploadDropzone class="settings-logo">
                  <span>Drop a logo here, or</span>
                  <GhostFileUploadTrigger>Choose file</GhostFileUploadTrigger>
                </GhostFileUploadDropzone>
                <GhostFileUploadList aria-label="Logo file">
                  <GhostFileUploadItem
                    v-for="entry in entries"
                    :key="entry.id"
                    :file="entry.file"
                  >
                    <span>{{ entry.file.name }}</span>
                    <GhostFileUploadItemRemove
                      >Remove</GhostFileUploadItemRemove
                    >
                  </GhostFileUploadItem>
                </GhostFileUploadList>
              </GhostFileUpload>
            </GhostFieldControl>
            <GhostFieldError>
              <template
                v-for="rejection in logoRejections"
                :key="rejection.message"
              >
                {{ rejection.message }}{{ ' ' }}
              </template>
            </GhostFieldError>
          </GhostField>

          <div class="settings-pair">
            <GhostField name="region" required>
              <GhostFieldLabel>Default region</GhostFieldLabel>
              <GhostFieldControl v-slot="field">
                <GhostCombobox v-model="values.region">
                  <GhostComboboxInput
                    v-bind="field"
                    placeholder="Search regions"
                  />
                  <GhostComboboxContent placement="bottom-start" :offset="6">
                    <GhostComboboxOption
                      v-for="region in regions"
                      :key="region.value"
                      :value="region.value"
                      :text-value="region.label"
                      >{{ region.label }}</GhostComboboxOption
                    >
                    <GhostComboboxEmpty>No matching region</GhostComboboxEmpty>
                  </GhostComboboxContent>
                </GhostCombobox>
              </GhostFieldControl>
              <GhostFieldError />
            </GhostField>

            <GhostField name="channel" required>
              <GhostFieldLabel>Default channel</GhostFieldLabel>
              <GhostFieldControl v-slot="field">
                <GhostSelect
                  v-model="values.channel"
                  placeholder="Choose a channel"
                >
                  <GhostSelectTrigger v-bind="field">
                    <GhostSelectValue />
                  </GhostSelectTrigger>
                  <GhostSelectContent placement="bottom-start" :offset="6">
                    <GhostSelectOption
                      v-for="channel in channels"
                      :key="channel.value"
                      :value="channel.value"
                      >{{ channel.label }}</GhostSelectOption
                    >
                  </GhostSelectContent>
                </GhostSelect>
              </GhostFieldControl>
              <GhostFieldError />
            </GhostField>
          </div>
        </div>
      </section>

      <section
        class="settings-section"
        :aria-labelledby="`${prefix}-members`"
        role="group"
      >
        <div class="settings-section__intro">
          <h3 :id="`${prefix}-members`">Members and roles</h3>
          <p>{{ memberCount }} members today. Invites go out when you save.</p>
        </div>
        <div class="settings-section__fields">
          <GhostField name="invites">
            <GhostFieldLabel>Invite members</GhostFieldLabel>
            <GhostFieldDescription>
              Press Enter or type a comma after each email address.
            </GhostFieldDescription>
            <GhostFieldControl v-slot="field">
              <GhostTagsInput
                v-bind="field"
                v-model="values.invites"
                :delimiters="[',']"
                placeholder="name@northstar.example"
              />
            </GhostFieldControl>
            <GhostFieldError />
          </GhostField>

          <!-- A legend names each group; the field adds the error link. -->
          <GhostField name="defaultRole" required>
            <GhostFieldControl v-slot="field">
              <GhostRadioGroup v-bind="field" v-model="values.defaultRole">
                <legend class="settings-legend">Default role</legend>
                <label
                  v-for="role in roles"
                  :key="role.value"
                  class="settings-option"
                >
                  <GhostRadioGroupItem :value="role.value" />
                  <span>
                    {{ role.label }}
                    <span class="settings-option__hint">{{
                      role.description
                    }}</span>
                  </span>
                </label>
              </GhostRadioGroup>
            </GhostFieldControl>
            <GhostFieldError />
          </GhostField>

          <GhostField name="seatLimit" required>
            <GhostFieldLabel>Seat limit</GhostFieldLabel>
            <GhostFieldDescription>
              Between {{ memberCount }} and {{ seatLimitMax }}. Billed per seat.
            </GhostFieldDescription>
            <GhostFieldControl v-slot="field">
              <GhostNumberInput
                v-bind="field"
                v-model="values.seatLimit"
                locale="en-US"
                increment-label="Add a seat"
                decrement-label="Remove a seat"
              />
            </GhostFieldControl>
            <GhostFieldError />
          </GhostField>
        </div>
      </section>

      <section
        class="settings-section"
        :aria-labelledby="`${prefix}-alerts`"
        role="group"
      >
        <div class="settings-section__intro">
          <h3 :id="`${prefix}-alerts`">Notifications</h3>
          <p>Email alerts for deployments and billing.</p>
        </div>
        <div class="settings-section__fields">
          <div class="settings-switch">
            <label :for="`${prefix}-email-alerts`">Email alerts</label>
            <GhostSwitch
              :id="`${prefix}-email-alerts`"
              v-model="values.emailAlerts"
            />
          </div>

          <!--
            Hidden rather than disabled while alerts are off: the values are
            kept for when alerts come back on, and the schema skips them.
          -->
          <template v-if="values.emailAlerts">
            <GhostField name="alertEmail" required>
              <GhostFieldLabel>Send alerts to</GhostFieldLabel>
              <GhostFieldControl v-slot="field">
                <GhostInput
                  v-bind="field"
                  v-model="values.alertEmail"
                  type="email"
                  autocomplete="email"
                  block
                />
              </GhostFieldControl>
              <GhostFieldError />
            </GhostField>

            <GhostField name="alertTopics" required>
              <GhostFieldControl v-slot="field">
                <GhostCheckboxGroup v-bind="field" v-model="values.alertTopics">
                  <legend class="settings-legend">Email me about</legend>
                  <label
                    v-for="topic in alertTopics"
                    :key="topic.value"
                    class="settings-option"
                  >
                    <GhostCheckbox :value="topic.value" />
                    {{ topic.label }}
                  </label>
                </GhostCheckboxGroup>
              </GhostFieldControl>
              <GhostFieldError />
            </GhostField>
          </template>
        </div>
      </section>

      <!--
        Visible summary of what is still wrong. It updates as fields are
        fixed, so it is not a live region itself; the status line below
        announces the count once per failed submit.
      -->
      <GhostInlineAlert
        v-if="showSummary && summaryItems(fieldErrors).length > 0"
        class="settings-summary"
        tone="danger"
        :heading-level="3"
      >
        <template #title>{{
          fieldCount(summaryItems(fieldErrors).length)
        }}</template>
        <template #message>
          <ul>
            <li v-for="item in summaryItems(fieldErrors)" :key="item.path">
              <strong>{{ item.label }}:</strong> {{ item.message }}
            </li>
          </ul>
        </template>
      </GhostInlineAlert>

      <!-- The status line below announces this one too. -->
      <GhostInlineAlert
        v-if="formErrors.length > 0"
        class="settings-summary"
        tone="danger"
      >
        <template #message>{{ formErrors.join(' ') }}</template>
      </GhostInlineAlert>

      <div class="settings-actions">
        <p class="settings-visually-hidden" role="status">
          {{ announcement }}
        </p>
        <!--
          A plain button calling the form's reset() rather than type="reset":
          a native reset puts each control back to the value it mounted
          with, which is wrong once settings have been saved. Every control
          here is bound to `values`, so onReset restoring `values` is enough.
        -->
        <GhostButton variant="ghost" tone="neutral" @click="reset()"
          >Reset</GhostButton
        >
        <GhostButton type="submit" :loading="isSubmitting"
          >Save settings</GhostButton
        >
      </div>
    </GhostForm>

    <section
      class="settings-section settings-danger"
      :aria-labelledby="`${prefix}-danger`"
      role="group"
    >
      <div class="settings-section__intro">
        <h3 :id="`${prefix}-danger`">Danger zone</h3>
        <p>Deleting removes every project, deployment and invoice record.</p>
      </div>
      <div class="settings-section__fields">
        <div class="settings-danger__row">
          <p>
            Delete <strong>{{ saved.name }}</strong> and all of its data. This
            cannot be undone.
          </p>
          <GhostButton
            variant="outline"
            tone="danger"
            aria-haspopup="dialog"
            @click="setDeleteOpen(true)"
            >Delete workspace…</GhostButton
          >
        </div>
      </div>
    </section>

    <GhostDialog :open="deleteOpen" @update:open="setDeleteOpen">
      <GhostDialogOverlay />
      <GhostDialogContent class="settings-delete">
        <GhostDialogTitle>Delete {{ saved.name }}?</GhostDialogTitle>
        <GhostDialogDescription>
          Type the workspace handle, {{ saved.handle }}, to confirm. This demo
          does not delete anything.
        </GhostDialogDescription>
        <form @submit.prevent="confirmDelete">
          <GhostField>
            <GhostFieldLabel>Workspace handle</GhostFieldLabel>
            <GhostFieldControl v-slot="field">
              <GhostInput
                v-bind="field"
                v-model="deleteConfirmation"
                autocomplete="off"
                spellcheck="false"
                block
              />
            </GhostFieldControl>
          </GhostField>
          <div class="settings-delete__actions">
            <GhostDialogClose :as="GhostButton" variant="ghost"
              >Cancel</GhostDialogClose
            >
            <GhostButton type="submit" tone="danger" :disabled="!canDelete"
              >Delete workspace</GhostButton
            >
          </div>
        </form>
      </GhostDialogContent>
    </GhostDialog>
  </section>
</template>
