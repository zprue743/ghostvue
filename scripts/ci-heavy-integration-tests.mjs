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
  'tests/integration/eval-harness.test.ts',
]

/**
 * Smoke test wrappers covered by the build stage of local verification and CI.
 * Standalone test and coverage commands run them directly.
 */
export const ciBuildCoveredIntegrationTestFiles = [
  'tests/integration/themes-define-packed.test.ts',
  'tests/integration/mcp-packed-smoke.test.ts',
  'tests/integration/consumer-packed-smoke.test.ts',
  'tests/integration/ai-agents-guide-stdio.test.ts',
]
