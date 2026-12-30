/**
 * Integration tests that subprocess, scaffold temp workspaces, or run pnpm verify.
 * CI runs these in `verify-integration` parallel to unit coverage. There the
 * scaffold test runs its targeted checks; its full nested `pnpm verify`
 * (RUN_FULL_SCAFFOLD_VERIFY=1) runs in the separate `verify-scaffold` job.
 */
export const heavyIntegrationTestFiles = [
  'tests/integration/new-component.test.ts',
  'tests/integration/component-manifest-generation.test.ts',
  'tests/integration/verify-component.test.ts',
  'tests/integration/package-boundaries.test.ts',
  'tests/integration/ghost-codes-production-bundle.test.ts',
  'tests/integration/themes-main-entry-graph.test.ts',
  'tests/integration/vue-type-tests-negative-harness.test.ts',
  'tests/integration/component-registries.test.ts',
  'tests/integration/release-dry-run.test.ts',
  'tests/integration/bundle-tree-shaking.test.ts',
  'tests/integration/route-splitting.test.ts',
  'tests/integration/eval-harness.test.ts',
]

/**
 * Smoke test wrappers covered by the build stage of local verification and CI.
 * Standalone test and coverage commands run them directly.
 */
export const ciBuildCoveredIntegrationTestFiles = [
  'tests/integration/themes-define-packed.test.ts',
  'tests/integration/themes-components-packed.test.ts',
  'tests/integration/mcp-packed-smoke.test.ts',
  'tests/integration/consumer-packed-smoke.test.ts',
  'tests/integration/ai-agents-guide-stdio.test.ts',
]

/**
 * Tests that read docs pages and that a prose-only docs edit can break. A
 * docs-only pull request skips `verify-unit` (see
 * `isHeavySkipEligible` in scripts/lib/ci-changed-paths.js), so the CI
 * `docs-check` job runs these on that path instead and gates `verify`. On
 * every other run they stay in `verify-unit`, so none may be listed above.
 *
 * Add a test here when a prose-only edit to a docs page can make it fail, for
 * example one that scans every page or compares a page with generated output.
 * Tests here must not need a package build.
 */
export const docsCheckTestFiles = [
  'tests/integration/docs-english-copy.test.ts',
  'tests/integration/component-specs.test.ts',
  'tests/integration/component-maturity.test.ts',
  'tests/integration/ghost-codes-docs.test.ts',
  'tests/integration/docs-hosting.test.ts',
  'tests/integration/docs-links.test.ts',
  'tests/integration/llms-txt.test.ts',
  'tests/integration/token-pipeline.test.ts',
]
