---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

The lowest supported Vue version is now 3.5.30. The range was `^3.5.0`, but older 3.5 releases log warnings, report type errors, and can fail to unmount a dialog that the server rendered open. Update Vue together with GhostVue, for example `npm install vue@^3.5.30` or `pnpm add vue@^3.5.30`. A Nuxt app gets Vue from Nuxt: Nuxt 4.6.0 and newer already bring a supported version.
