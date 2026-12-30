import type { HeadConfig } from 'vitepress'

/** Matches the build's hashed Latin file for the docs heading face. */
const HEADING_FONT = /\/schibsted-grotesk-latin-wght-normal\.[\w-]+\.woff2$/

/**
 * Per-build `<head>` tags for every docs page. `assets` is the list of
 * emitted asset URLs VitePress passes to `transformHead`; hashed file names
 * only exist there, which is why these tags are not in the static `head`.
 */
export function docsHeadTags(assets: readonly string[]): HeadConfig[] {
  const head: HeadConfig[] = []
  // Every page title and the landing display sit above the fold in
  // Schibsted Grotesk. Preloading its Latin file lets it arrive with the
  // stylesheet, so `font-display: swap` has nothing to swap on first paint
  // and the heading does not reflow.
  const headingFont = assets.find((file) => HEADING_FONT.test(file))
  if (headingFont) {
    head.push([
      'link',
      {
        rel: 'preload',
        href: headingFont,
        as: 'font',
        type: 'font/woff2',
        // Font fetches are always CORS mode; without this the preload is not
        // reused and the file downloads twice.
        crossorigin: '',
      },
    ])
  }
  // Vercel's script tracks first loads and VitePress history navigation.
  // Use the deployment target because previews also use optimized builds.
  if (process.env.VERCEL_ENV === 'production') {
    // It reports whole addresses. Theme Studio promises that the settings after
    // `#` in a shared link never reach a server, so that part is cut off.
    head.push([
      'script',
      {},
      `window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments) }
window.va('beforeSend', (event) => ({ ...event, url: event.url.split('#')[0] }))`,
    ])
    head.push(['script', { defer: '', src: '/_vercel/insights/script.js' }])
  }
  return head
}
