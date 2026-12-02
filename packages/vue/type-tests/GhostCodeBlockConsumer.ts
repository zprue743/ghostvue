import { ref } from 'vue'

import {
  useGhostClipboard,
  writeClipboardText,
  type GhostClipboardState,
  type GhostCodeBlock,
  type GhostCodeBlockCopySettledEvent,
  type GhostCodeBlockExposed,
  type GhostCodeBlockMessages,
  type GhostCodeBlockProps,
  type UseGhostClipboardReturn,
} from '../src'

import { markUsed } from './mark-used'

const minimal = { code: 'const a = 1' } satisfies GhostCodeBlockProps

const full = {
  code: '$ pnpm dev',
  copyText: 'pnpm dev',
  title: 'Terminal',
  language: 'sh',
  copyable: false,
  foldLines: 12,
  expanded: undefined,
  defaultExpanded: true,
  copiedDuration: 0,
  messages: {
    copy: 'Kopieren',
    copyLabel: (title) => `Kopieren ${title ?? 'Code'}`,
    regionLabel: (language) => `${language ?? ''} Code`,
    expand: (lineCount: number) => `Alle ${String(lineCount)} Zeilen`,
  },
} satisfies GhostCodeBlockProps

const componentProps: InstanceType<typeof GhostCodeBlock>['$props'] = full

// @ts-expect-error code is required
const missingCode = { title: 'app.ts' } satisfies GhostCodeBlockProps

const rejectedExpanded = {
  code: 'x',
  // @ts-expect-error expanded is boolean | undefined
  expanded: 'yes',
} satisfies GhostCodeBlockProps

const rejectedMessage = {
  code: 'x',
  messages: {
    // @ts-expect-error expand is a function of the line count
    expand: 'Show all',
  },
} satisfies GhostCodeBlockProps

const expandedType: GhostCodeBlockProps['expanded'] = undefined
const allMessages: Required<GhostCodeBlockMessages>['copyLabel'] = (title) =>
  title ?? 'Copy code'

function onSettled(event: GhostCodeBlockCopySettledEvent): void {
  const text: string = event.text
  const ok: boolean = event.ok
  markUsed([text, ok])
}

function useExposed(exposed: GhostCodeBlockExposed): void {
  const element: HTMLElement | null = exposed.element
  const result: Promise<boolean> = exposed.copy()
  markUsed([element, result])
}

// The clipboard helper accepts refs and getters for its options.
const duration = ref(1500)
const clipboard: UseGhostClipboardReturn = useGhostClipboard({
  copiedDuration: duration,
  messages: () => ({ copied: 'Link copied' }),
})
useGhostClipboard({ copiedDuration: () => 0, messages: ref(undefined) })
const state: GhostClipboardState = clipboard.state.value
const key: number = clipboard.announcement.value.key
const written: Promise<boolean> = writeClipboardText('x')

// @ts-expect-error state is readonly
clipboard.state.value = 'copied'
// @ts-expect-error announcement is readonly
clipboard.announcement.value = { key: 1, text: 'x' }

markUsed([
  minimal,
  componentProps,
  missingCode,
  rejectedExpanded,
  rejectedMessage,
  expandedType,
  allMessages,
  onSettled,
  useExposed,
  state,
  key,
  written,
])
