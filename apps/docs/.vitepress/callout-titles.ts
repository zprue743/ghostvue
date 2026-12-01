import type { MarkdownOptions, MarkdownRenderer } from 'vitepress'

/**
 * Sentence-case default titles for docs callouts. VitePress shouts every
 * callout ("WARNING"), which reads as alarm next to sentence-case headings.
 * An author-supplied title (`::: warning Consumers own uploads`) still wins.
 */
export const CALLOUT_LABELS = {
  tipLabel: 'Tip',
  noteLabel: 'Note',
  infoLabel: 'Info',
  importantLabel: 'Important',
  warningLabel: 'Warning',
  cautionLabel: 'Caution',
  dangerLabel: 'Danger',
  detailsLabel: 'Details',
} as const satisfies NonNullable<MarkdownOptions['container']>

const ALERT_TITLES: Readonly<Record<string, string>> = {
  tip: CALLOUT_LABELS.tipLabel,
  note: CALLOUT_LABELS.noteLabel,
  info: CALLOUT_LABELS.infoLabel,
  important: CALLOUT_LABELS.importantLabel,
  warning: CALLOUT_LABELS.warningLabel,
  caution: CALLOUT_LABELS.cautionLabel,
  danger: CALLOUT_LABELS.dangerLabel,
}

interface GitHubAlertMeta {
  title: string
  type: string
}

function isGitHubAlertMeta(meta: unknown): meta is GitHubAlertMeta {
  return (
    typeof meta === 'object' &&
    meta !== null &&
    typeof (meta as Partial<GitHubAlertMeta>).title === 'string' &&
    typeof (meta as Partial<GitHubAlertMeta>).type === 'string'
  )
}

/**
 * Give GitHub-style alerts (`> [!WARNING]`) the same sentence-case titles.
 *
 * VitePress 1.x installs its alert plugin without the `markdown.container`
 * labels, so those labels only reach `:::` containers. The canonical markdown
 * under `/docs` also renders on GitHub, which has no per-alert title syntax,
 * so the fix belongs here rather than in each page. The rule runs after the
 * `github-alerts` core rule and replaces only the default upper-case marker
 * title, never one an author wrote after the marker.
 */
export function useSentenceCaseAlertTitles(md: MarkdownRenderer): void {
  md.core.ruler.after('github-alerts', 'ghost-alert-titles', (state) => {
    for (const token of state.tokens) {
      if (token.type !== 'github_alert_open') continue
      const meta: unknown = token.meta
      if (!isGitHubAlertMeta(meta)) continue
      const title = ALERT_TITLES[meta.type]
      if (title && meta.title === meta.type.toUpperCase()) {
        meta.title = title
      }
    }
  })
}
