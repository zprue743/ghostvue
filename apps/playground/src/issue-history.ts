/*
 * The browser's history as the example board/one-issue-several-views takes it.
 * The docs show this file too.
 */

interface Address {
  readonly view: 'chart' | 'board' | 'schedule'
  readonly filter: 'mine' | 'all'
  readonly issue?: string | undefined
}

/** What stays on this device: it is in the history, and not in the address. */
interface Kept {
  readonly selected: readonly string[]
  readonly scroll?: { readonly left: number; readonly top: number } | undefined
}

type Entry = Kept & { readonly address: Address }

const url = ({ view, filter, issue }: Address) =>
  `?${new URLSearchParams({ view, filter, ...(issue && { issue }) }).toString()}`

export const issueHistory = {
  get entry(): Entry {
    const query = new URLSearchParams(window.location.search)
    const view = query.get('view')
    const kept = window.history.state as Kept | null
    return {
      address: {
        view: view === 'board' || view === 'schedule' ? view : 'chart',
        filter: query.get('filter') === 'mine' ? 'mine' : 'all',
        issue: query.get('issue') ?? undefined,
      },
      selected: kept?.selected ?? [],
      scroll: kept?.scroll,
    }
  },
  push({ address, ...kept }: Entry) {
    window.history.pushState(kept, '', url(address))
  },
  replace({ address, ...kept }: Entry) {
    window.history.replaceState(kept, '', url(address))
  },
  listen(moved: () => void) {
    window.addEventListener('popstate', moved)
    return () => {
      window.removeEventListener('popstate', moved)
    }
  },
}
