---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add an opt-in `beforeFirst` prop to `GhostScrollSpy` (and the `useGhostScrollSpy` option of the same name) for pages with a hero above the first section. With `before-first="none"`, no link has `aria-current="location"` or `data-state="active"` while the reading line is above the first section: at load, in server-rendered markup when neither `modelValue` nor `defaultValue` is set, and after scrolling back up. `activeId` is `undefined` there, `v-model` receives `undefined`, and `--ghost-scroll-spy-section-progress` stays `0` until the first section becomes active. The default, `'first'`, keeps today's behavior. `resolveScrollSpyActiveIndex` and `resolveScrollSpySegmentProgress` take the same value as an optional trailing argument; with `'none'` the active index is `-1` above the first target. The themed `GhostScrollSpy` forwards the prop, and the new `GhostScrollSpyBeforeFirst` type is exported from `@ghostvue/vue`.
