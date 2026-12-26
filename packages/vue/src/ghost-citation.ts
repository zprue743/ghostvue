/** The source as `messages.label` and the `default` slot receive it. */
export interface GhostCitationSource {
  /** The marker's number or letter. */
  index: number | string
  title: string | undefined
  /** Host the address names, without a leading `www.`; undefined for a relative address. */
  host: string | undefined
}

/** Text of {@link GhostCitationProps.messages}. */
export interface GhostCitationMessages {
  /** Accessible name of the link. */
  label: (source: GhostCitationSource & { newTab: boolean }) => string
}

export interface GhostCitationProps {
  /** The marker, shown as `[1]`. The same source keeps the same `index` everywhere. */
  index: number | string
  /** The source's address: `http:`, `https:`, relative, or a fragment on this page. Anything else is not linked. */
  href: string
  /** The source's title, used in the link's name and the preview. Replaces the native `title` attribute. */
  title?: string | undefined
  /** A short excerpt for the preview. */
  description?: string | undefined
  /** Text overrides, merged over the defaults. */
  messages?: Partial<GhostCitationMessages>
}

/** Slots of {@link GhostCitation}. */
export interface GhostCitationSlots {
  /** Replaces `[1]`. Text only; the accessible name still comes from `messages.label`. */
  default?: (props: GhostCitationSource) => unknown
  /** Replaces the preview content. May hold links and buttons. */
  preview?: (
    props: GhostCitationSource & { description: string | undefined },
  ) => unknown
}

/** Template ref contract for {@link GhostCitation}. */
export interface GhostCitationExposed {
  /** The link after mount; null before mount and for an address that is not linked. */
  readonly element: HTMLElement | null
  /** Moves focus to the link. Does nothing without one. */
  focus(options?: FocusOptions): void
  /** Removes focus from the link. */
  blur(): void
}
