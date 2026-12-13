import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// `GHOSTVUE_SMOKE_VARIANT=opt-in` builds the opt-in theme CSS page into its own
// output directory, so the smoke test can compare its CSS with the all-in
// page built from the same fixture without shared chunks blurring the sizes.
// `GHOSTVUE_SMOKE_VARIANT=palettes` builds the CSS-only multi-palette page the
// same way, into `dist-palettes`.
const variant = process.env.GHOSTVUE_SMOKE_VARIANT
const pages = {
  'opt-in': { outDir: 'dist-opt-in', rollupOptions: { input: 'opt-in.html' } },
  palettes: {
    outDir: 'dist-palettes',
    rollupOptions: { input: 'palettes.html' },
  },
}

export default defineConfig({
  plugins: [vue()],
  build: pages[variant] ?? {},
})
