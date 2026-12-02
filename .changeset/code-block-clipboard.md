---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `GhostCodeBlock` and a clipboard helper. `GhostCodeBlock` renders a code sample from markup your own highlighter produced (Shiki, Prism, highlight.js, or none), passed in the default slot, with the raw text as `code`. It adds a header with a title, a language label and an `actions` slot, a Copy button whose name and visible text never change, a polite status announcement, horizontal scrolling for long lines (the `<pre>` becomes a named tab stop only while it overflows), and an optional fold (`foldLines`, `v-model:expanded`) that clips long samples visually while every line stays available to screen readers. Copy writes `code` or `copyText`, never the rendered markup. When the write fails, the code is selected and `Ctrl+C`, `⌘C` or the device's Copy menu completes the copy with the same text. `copySettled` reports each result. `useGhostCodeBlock` exposes the same behavior for custom markup. GhostVue bundles no highlighter and the component never calls `v-html`.

`useGhostClipboard` gives any copy control the same state (`idle`, `copied`, `failed`), a keyed announcement for a live region, and a latest-request-wins rule; `writeClipboardText` is the stateless write underneath and resolves `false` instead of throwing during SSR, on insecure origins, and when the write is denied.

The themed `GhostCodeBlock` in `@ghostvue/themes` adds the surface, border, quiet Copy and fold buttons, a check mark while copied, the failure text, and a fade over the last visible line of a collapsed sample. It ships as `recipes/code-block.css` and in `default.css`. A new semantic token, `--ghost-type-family-mono`, sets the code font. New development warnings: GHOST035 (a `<pre>` inside the slot) and GHOST036 (an invalid `foldLines`).
