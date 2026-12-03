---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add chat building blocks.

- `GhostScrollArea` gains opt-in `stickToBottom`: the view follows new content while the reader is at the bottom, stops as soon as they scroll up (wheel, keys, scrollbar, touch, or assistive technology), and resumes when they return to the bottom. `v-model:stuck` reports and controls following, the exposed `scrollToBottom(options?)` returns to the latest content, and `data-stuck` mirrors the state. Following is instant, never moves focus, keeps a keyboard-focused control on screen, and pauses while a pointer or finger is down. `useGhostScrollArea` accepts `stickToBottom`, `stuck`, and `onStuckChange` and returns `stuck` and `scrollToBottom`. The themed `GhostScrollArea` forwards the props and model and now exposes `element` and `scrollToBottom()`. With `orientation="horizontal"` the prop is ignored with development warning `GHOST028`.
- `GhostTextarea` gains opt-in `submitOnEnter`: `Enter` submits the form owner with `requestSubmit()` and `Shift+Enter` inserts a newline. IME composition, read-only textareas, and held-key repeats never submit, and a consumer `@keydown` runs first and can cancel it. Without a form owner, `Enter` stays native and development warning `GHOST029` is logged.
- New experimental `GhostChatMessage` and `useGhostChatMessage`: one `<article>` per message with `avatar`, `header`, `bubble`, and `footer` parts, `side` (`start` or `end`), arrival `status` (`complete`, `typing`, or `streaming`), and a visually hidden `typingLabel`. The header names the article; the component never sets `aria-busy`. The themed `GhostChatMessage` adds side-aware bubbles, a forced-colors outline, and typing dots that stop under reduced motion.

Fix: a focused `GhostScrollArea` root keeps its `tabindex`, `role`, and `aria-label` until it loses focus when tabbable content arrives, so focus no longer drops to the page.
