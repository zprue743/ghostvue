/** @vitest-environment node */

import { glob, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import Ajv2020 from 'ajv/dist/2020'
import { describe, expect, it } from 'vitest'

import { validateManifestSchemas } from '../../scripts/lib/component-manifests.js'

const repositoryRoot = process.cwd()
const schemaPath = resolve(
  repositoryRoot,
  'schemas/component-manifest.schema.json',
)
const publishedSchemaPath = resolve(
  repositoryRoot,
  'packages/core/manifest.schema.json',
)
const invalidFixtureGlob = 'tests/fixtures/component-manifests/invalid/*.json'

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

async function readJsonObject(path: string): Promise<Record<string, unknown>> {
  const value: unknown = JSON.parse(await readFile(path, 'utf8'))
  if (!isJsonObject(value)) {
    throw new Error(`${path} must contain a JSON object`)
  }
  return value
}

async function listFiles(pattern: string): Promise<string[]> {
  const files: string[] = []
  for await (const file of glob(pattern, {
    cwd: repositoryRoot,
    exclude: (name) => name === 'node_modules' || name === 'dist',
  })) {
    files.push(file)
  }
  return files.sort()
}

describe('component manifest schema', () => {
  it('compiles as JSON Schema 2020-12 and matches the published core export', async () => {
    const schema = await readJsonObject(schemaPath)
    const published = await readFile(publishedSchemaPath, 'utf8')
    const canonical = await readFile(schemaPath, 'utf8')

    expect(schema['$schema']).toBe(
      'https://json-schema.org/draft/2020-12/schema',
    )
    expect(published).toBe(canonical)

    const ajv = new Ajv2020({ allErrors: true, strict: true })
    expect(() => ajv.compile(schema)).not.toThrow()
  })

  it('accepts every repository *.manifest.json', async () => {
    const manifests = await listFiles('**/*.manifest.json')
    expect(manifests.length).toBeGreaterThan(0)
    expect(await validateManifestSchemas(repositoryRoot, manifests)).toEqual([])
  })

  it('rejects invalid fixtures that are not named *.manifest.json', async () => {
    const fixtures = await listFiles(invalidFixtureGlob)

    // Invalid samples live outside *.manifest.json so the repo-wide scan
    // cannot treat a deliberate failure case as a published component contract.
    expect(fixtures.length).toBeGreaterThanOrEqual(2)

    for (const relativePath of fixtures) {
      expect(
        await validateManifestSchemas(repositoryRoot, [relativePath]),
        `${relativePath} should be refused`,
      ).not.toEqual([])
    }
  })

  it('names an attribute that is listed as a data-state value', async () => {
    const fixture =
      'tests/fixtures/component-manifests/invalid/state-named-as-attribute.json'

    expect(await validateManifestSchemas(repositoryRoot, [fixture])).toEqual([
      `${fixture}: data/styling/states/0/name "data-orientation" is an attribute, not a data-state value; list it in styling.attributes`,
    ])
  })

  it('accepts the 1.3.0 relationship, slot, host, form and setup records', async () => {
    const files = await listFiles(
      'tests/fixtures/component-manifests/valid/*.json',
    )
    expect(files.length).toBeGreaterThan(0)
    expect(await validateManifestSchemas(repositoryRoot, files)).toEqual([])
  })

  // ADR 0006: an additive version keeps every older v1 document valid.
  it('keeps documents of every older v1 version valid', async () => {
    const files = await listFiles(
      'tests/fixtures/component-manifests/compatible/*.json',
    )
    expect(files.length).toBeGreaterThanOrEqual(3)
    expect(await validateManifestSchemas(repositoryRoot, files)).toEqual([])
  })

  // `pnpm manifests` reports these strings verbatim, so a bad authored value
  // must name its file and JSON path instead of surfacing later as an opaque
  // package build failure.
  it('names the manifest file and attribute path for an empty attribute value', async () => {
    const fixture =
      'tests/fixtures/component-manifests/invalid/attribute-empty-string-value.json'

    expect(await validateManifestSchemas(repositoryRoot, [fixture])).toEqual([
      `${fixture}: data/styling/attributes/0/values/0 must match pattern "^[a-z0-9][a-z0-9-]*$"`,
    ])
  })

  it('accepts a presence attribute written with an empty values list', async () => {
    const schema = await readJsonObject(schemaPath)
    const ajv = new Ajv2020({ allErrors: true, strict: true })
    const validate = ajv.compile(schema)
    const fixture = await readJsonObject(
      resolve(
        repositoryRoot,
        'tests/fixtures/component-manifests/invalid/attribute-empty-string-value.json',
      ),
    )
    const styling = fixture['styling']
    if (typeof styling !== 'object' || styling === null) {
      throw new Error('fixture must declare styling')
    }

    expect(
      validate({
        ...fixture,
        styling: {
          ...styling,
          attributes: [
            {
              name: 'data-disabled',
              values: [],
              description: 'Present while the button is disabled.',
            },
          ],
        },
      }),
    ).toBe(true)
  })

  // `summary` is additive in schemaVersion 1.2.0 (ADR 0006): documents written
  // before it stay valid under the v1 $id, and the 12-word card limit is part
  // of the contract when the field is present.
  it('keeps summary optional for older documents and caps it at 12 words', async () => {
    const schema = await readJsonObject(schemaPath)
    const ajv = new Ajv2020({ allErrors: true, strict: true })
    const validate = ajv.compile(schema)
    const button = await readJsonObject(
      resolve(
        repositoryRoot,
        'packages/vue/manifests/ghost-button.manifest.json',
      ),
    )
    const withoutSummary: Record<string, unknown> = { ...button }
    delete withoutSummary['summary']

    expect(validate({ ...withoutSummary, schemaVersion: '1.0.0' })).toBe(true)
    expect(
      validate({
        ...button,
        summary:
          'one two three four five six seven eight nine ten eleven twelve',
      }),
    ).toBe(true)
    expect(
      validate({
        ...button,
        summary:
          'one two three four five six seven eight nine ten eleven twelve thirteen',
      }),
    ).toBe(false)
    expect(validate({ ...button, summary: '' })).toBe(false)
  })
})
