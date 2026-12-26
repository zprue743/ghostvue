import type {
  GhostAccordionContentProps,
  GhostCollapsibleContentProps,
  GhostTabsContentProps,
} from '../src'

/** `lazy` in configuration objects typed with the exported prop types. */
export const lazyPanels = {
  tab: { value: 'usage', lazy: true } satisfies GhostTabsContentProps,
  collapsible: { lazy: true } satisfies GhostCollapsibleContentProps,
  accordion: { lazy: true } satisfies GhostAccordionContentProps,
}
