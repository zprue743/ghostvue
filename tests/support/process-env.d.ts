/**
 * Names `NODE_ENV` on Node's `process.env` for the root type-check
 * (`pnpm typecheck:root`). Tests import `@ghostvue/vue` from source, which
 * reads `process.env.NODE_ENV` with dot access; the package's own program
 * declares that key in packages/vue/src/env.d.ts, but here `@types/node`
 * types `process.env` as an index signature, which
 * `noPropertyAccessFromIndexSignature` rejects.
 */
declare namespace NodeJS {
  interface ProcessEnv {
    NODE_ENV?: string
  }
}
