import { useInternalHelper } from './internal'

export interface UseGhostPanelOptions {
  /** Whether the panel starts open. */
  defaultOpen?: boolean
  /** Reads the title. */
  title: () => string
  size?: 'sm' | 'md'
}

export interface UseGhostPanelReturn {
  /** Whether the panel is open. */
  readonly isOpen: boolean
  /** Opens the panel. */
  open(): void
  /** Plumbing between parts. */
  _register(): void
}

/**
 * Panel state for your own markup.
 *
 * More detail that a short answer leaves out.
 */
export function useGhostPanel(
  options: UseGhostPanelOptions,
): UseGhostPanelReturn {
  useInternalHelper()
  return {
    isOpen: options.defaultOpen ?? false,
    open: () => undefined,
    _register: () => undefined,
  }
}

/** Attributes for a plain element, unlike {@link useGhostPanel}. */
export function useGhostPlain(): {
  /** Attributes for the root element. */
  rootProps: Record<string, string>
} {
  return { rootProps: {} }
}

/** Reports clicks outside an element. */
export function useOutsideClick(
  element: () => Element | null,
  options?: {
    /** Called with the click. */
    onClick?: (event: MouseEvent) => void
  },
): void {
  document.addEventListener('click', (event) => {
    if (!element()?.contains(event.target as Node)) options?.onClick?.(event)
  })
}

/** Not a composable. */
export const ghostPanelKey = Symbol('panel')

export const GhostPanel = {}

// The checks also read a source entry whose other package is not built yet.
// @ts-expect-error -- this module does not exist
export { GhostShared } from './not-built'

export type GhostPanelSize = 'sm' | 'md'
