import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  plugins: [vue()],
  build: {
    // Vite empties dist first, so vue-tsc must run after this build.
    emptyOutDir: mode !== 'xray',
    lib: {
      // `resolver` is Node-side build tooling (`@ghostvue/vue/resolver`); it
      // shares no modules with the component entry, so no shared chunk forms.
      // `xray` does share some, so it is a build of its own (`--mode xray`):
      // no import of an application may load a part of the inspector.
      entry:
        mode === 'xray'
          ? { xray: 'src/xray.ts' }
          : { ghostvue: 'src/index.ts', resolver: 'src/resolver.ts' },
      formats: ['es'],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
    rolldownOptions: {
      // Vue remains a peer dependency and runtime dependencies (@floating-ui/dom,
      // @ghostvue/core, @internationalized/date) stay external so consumer bundlers share a single
      // copy, preserve class identity, and tree-shake unused code.
      external: [
        'vue',
        '@floating-ui/dom',
        /^@ghostvue\/core\//,
        '@internationalized/date',
      ],
    },
  },
}))
