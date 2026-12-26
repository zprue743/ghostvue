import type { StandardSchemaV1 } from '@ghostvue/vue'

/**
 * Sample data and validation for the Workspace settings showcase: the
 * Northstar Studio workspace on Tideline (see
 * docs/contributing/demo-world.md). Nothing here is sent anywhere; the save
 * is simulated by the screen.
 */

export type MemberRole = 'viewer' | 'developer' | 'admin'
export type DeployChannel = 'production' | 'staging' | 'preview'
export type AlertTopic = 'failed-deployments' | 'past-due-invoices' | 'usage'

/** Everything the settings form edits. Logo files stay out of the schema. */
export interface WorkspaceSettings {
  name: string
  handle: string
  description: string
  region: string | undefined
  channel: DeployChannel | undefined
  invites: string[]
  defaultRole: MemberRole | undefined
  seatLimit: number | null
  emailAlerts: boolean
  alertEmail: string
  alertTopics: AlertTopic[]
}

/** Members already in the workspace; the seat limit cannot go below it. */
export const memberCount = 6

export const regions = [
  { value: 'us-east', label: 'US East (us-east)' },
  { value: 'us-west', label: 'US West (us-west)' },
  { value: 'eu-west', label: 'EU West (eu-west)' },
  { value: 'eu-central', label: 'EU Central (eu-central)' },
  { value: 'ap-southeast', label: 'Asia Pacific (ap-southeast)' },
] as const

export const channels: readonly { value: DeployChannel; label: string }[] = [
  { value: 'production', label: 'production' },
  { value: 'staging', label: 'staging' },
  { value: 'preview', label: 'preview' },
]

export const roles: readonly {
  value: MemberRole
  label: string
  description: string
}[] = [
  {
    value: 'viewer',
    label: 'Viewer',
    description: 'Reads deployments and logs.',
  },
  {
    value: 'developer',
    label: 'Developer',
    description: 'Deploys to staging and preview.',
  },
  {
    value: 'admin',
    label: 'Admin',
    description: 'Deploys to production and manages billing.',
  },
]

export const alertTopics: readonly { value: AlertTopic; label: string }[] = [
  { value: 'failed-deployments', label: 'Failed deployments' },
  { value: 'past-due-invoices', label: 'Past due invoices' },
  { value: 'usage', label: 'Weekly usage summary' },
]

/** The settings the workspace starts with, and the first Reset target. */
export function defaultSettings(): WorkspaceSettings {
  return {
    name: 'Northstar Studio',
    handle: 'northstar',
    description: 'Ships checkout-api and edge-gateway for the storefront.',
    region: 'us-east',
    channel: 'staging',
    invites: [],
    defaultRole: 'developer',
    seatLimit: 10,
    emailAlerts: true,
    alertEmail: 'billing@northstar.example',
    alertTopics: ['failed-deployments', 'past-due-invoices'],
  }
}

/** A copy that shares no arrays with `settings`, so edits never leak back. */
export function cloneSettings(settings: WorkspaceSettings): WorkspaceSettings {
  return {
    ...settings,
    invites: [...settings.invites],
    alertTopics: [...settings.alertTopics],
  }
}

/** Field labels in screen order, used by the error summary. */
export const fieldLabels: Record<string, string> = {
  name: 'Workspace name',
  handle: 'Workspace handle',
  description: 'Description',
  region: 'Default region',
  channel: 'Default channel',
  invites: 'Invite members',
  defaultRole: 'Default role',
  seatLimit: 'Seat limit',
  alertEmail: 'Send alerts to',
  alertTopics: 'Email me about',
}

export const nameMaxLength = 40
export const descriptionMaxLength = 160
export const seatLimitMax = 50

/*
 * Deliberately loose: the point is to catch typos such as a missing `@` or
 * domain, not to enforce RFC 5322.
 */
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const handlePattern = /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/

/** The value the save receives once every field passes. */
export interface SavedWorkspaceSettings {
  name: string
  handle: string
  description: string
  region: string
  channel: DeployChannel
  invites: string[]
  defaultRole: MemberRole
  seatLimit: number
  emailAlerts: boolean
  alertEmail: string
  alertTopics: AlertTopic[]
}

/**
 * Collects every issue in one pass, so a failed submit reports all of them at
 * once and the form can move focus to the first in screen order.
 */
function settingsIssues(data: WorkspaceSettings): StandardSchemaV1.Issue[] {
  const issues: StandardSchemaV1.Issue[] = []
  const add = (path: keyof WorkspaceSettings, message: string) => {
    issues.push({ message, path: [path] })
  }

  const name = data.name.trim()
  if (!name) add('name', 'Enter a workspace name.')
  else if (name.length > nameMaxLength)
    add('name', `Use ${String(nameMaxLength)} characters or fewer.`)

  const handle = data.handle.trim()
  if (!handle) add('handle', 'Enter a workspace handle.')
  else if (!handlePattern.test(handle))
    add(
      'handle',
      'Use 3 to 30 lowercase letters, numbers or hyphens, starting and ending with a letter or number.',
    )

  if (data.description.trim().length > descriptionMaxLength)
    add(
      'description',
      `Use ${String(descriptionMaxLength)} characters or fewer.`,
    )

  if (!regions.some((region) => region.value === data.region))
    add('region', 'Choose a default region.')
  if (!data.channel) add('channel', 'Choose a default channel.')

  const badInvite = data.invites.find((invite) => !emailPattern.test(invite))
  if (badInvite !== undefined)
    add('invites', `“${badInvite}” is not an email address. Remove or fix it.`)

  if (!data.defaultRole) add('defaultRole', 'Choose a default role.')

  const seats = data.seatLimit
  if (seats === null) add('seatLimit', 'Enter a seat limit.')
  else if (!Number.isInteger(seats) || seats < memberCount)
    add(
      'seatLimit',
      `Enter a whole number of at least ${String(memberCount)}, the current member count.`,
    )
  else if (seats > seatLimitMax)
    add('seatLimit', `Enter ${String(seatLimitMax)} or fewer seats.`)

  // Where alerts go only matters while email alerts are on.
  if (data.emailAlerts) {
    if (!emailPattern.test(data.alertEmail.trim()))
      add('alertEmail', 'Enter an email address, like ops@northstar.example.')
    if (data.alertTopics.length === 0)
      add('alertTopics', 'Choose at least one alert, or turn email alerts off.')
  }
  return issues
}

/** Standard Schema v1 validator for the form; synchronous and side-effect free. */
export const settingsSchema: StandardSchemaV1<
  WorkspaceSettings,
  SavedWorkspaceSettings
> = {
  '~standard': {
    version: 1,
    vendor: 'workspace-settings-showcase',
    validate(raw) {
      const data = raw as WorkspaceSettings
      const issues = settingsIssues(data)
      if (issues.length > 0) return { issues }
      return {
        value: {
          name: data.name.trim(),
          handle: data.handle.trim(),
          description: data.description.trim(),
          // Checked above; the fallbacks only satisfy the types.
          region: data.region ?? 'us-east',
          channel: data.channel ?? 'staging',
          invites: [...data.invites],
          defaultRole: data.defaultRole ?? 'developer',
          seatLimit: data.seatLimit ?? memberCount,
          emailAlerts: data.emailAlerts,
          alertEmail: data.alertEmail.trim(),
          alertTopics: [...data.alertTopics],
        },
      }
    },
  },
}

/** How long the simulated save takes, long enough to see its loading state. */
const saveDelayMs = 900

/**
 * Stands in for the request that saves the settings, and always succeeds. Yours
 * sends `settings`, passes `signal` to `fetch`, and throws when it fails.
 */
export function sendSettings(
  _settings: SavedWorkspaceSettings,
  signal: AbortSignal,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, saveDelayMs)
    signal.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new DOMException('The save was cancelled.', 'AbortError'))
    })
  })
}
