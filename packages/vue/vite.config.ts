import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  build: {
    // Vite empties dist first, so vue-tsc must run after this build.
    emptyOutDir: true,
    lib: {
      // All entries are one build, so that they share the files of the modules
      // they have in common. `resolver` is Node-side build tooling, `xray` and
      // `devtools` are the inspector: none of them may import a component.
      entry: {
        ghostvue: 'src/index.ts',
        resolver: 'src/resolver.ts',
        xray: 'src/xray.ts',
        devtools: 'src/devtools.ts',
      },
      formats: ['es'],
    },
    rolldownOptions: {
      output: {
        // One file per module. A bundler never splits a file, so with a single
        // file every route of an app gets the components of all routes.
        preserveModules: true,
        preserveModulesRoot: 'src',
        entryFileNames: '[name].js',
      },
      // Vue remains a peer dependency and runtime dependencies (@floating-ui/dom,
      // @ghostvue/core, @internationalized/date) stay external so consumer bundlers share a single
      // copy, preserve class identity, and tree-shake unused code.
      external: [
        'vue',
        '@floating-ui/dom',
        /^@ghostvue\/core\//,
        '@internationalized/date',
        // Optional peer of the `devtools` entry.
        '@vue/devtools-api',
      ],
    },
  },
})
