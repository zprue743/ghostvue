import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// `GHOSTVUE_SMOKE_VARIANT=opt-in` builds the opt-in theme CSS page into its own
// output directory, so the smoke test can compare its CSS with the all-in
// page built from the same fixture without shared chunks blurring the sizes.
// `GHOSTVUE_SMOKE_VARIANT=palettes` builds the CSS-only multi-palette page the
// same way, into `dist-palettes`.
// `GHOSTVUE_SMOKE_VARIANT=skill` builds the app from the packed skill, whose
// files the smoke test writes, into `dist-skill`.
// `GHOSTVUE_SMOKE_VARIANT=studio` builds the app with a theme from Theme Studio,
// whose files the smoke test writes too, into `dist-studio`.
const variant = process.env.GHOSTVUE_SMOKE_VARIANT
const pages = {
  'opt-in': { outDir: 'dist-opt-in', rollupOptions: { input: 'opt-in.html' } },
  palettes: {
    outDir: 'dist-palettes',
    rollupOptions: { input: 'palettes.html' },
  },
  skill: { outDir: 'dist-skill', rollupOptions: { input: 'skill.html' } },
  studio: { outDir: 'dist-studio', rollupOptions: { input: 'studio.html' } },
}

export default defineConfig({
  plugins: [vue()],
  build: pages[variant] ?? {},
})
