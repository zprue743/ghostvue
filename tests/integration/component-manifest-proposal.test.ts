/** @vitest-environment node */

import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

import Ajv2020, { type ValidateFunction } from 'ajv/dist/2020'
import { beforeAll, describe, expect, it } from 'vitest'

// These approved manifest fields stay out of the published v1 schema until the
// first change that writes them adopts them. Each proposal is a JSON Merge Patch, so this
// test checks exactly the schema that adopting it would produce. The adopting
// change applies the patches, moves these fixtures to the canonical schema
// test and deletes this file.
// Contract: docs/architecture/component-manifest.md#proposed-1-3-0
const fixtures = 'tests/fixtures/component-manifests'

type JsonObject = Record<string, unknown>

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

async function readJsonObject(path: string): Promise<JsonObject> {
  const value: unknown = JSON.parse(
    await readFile(join(process.cwd(), path), 'utf8'),
  )
  if (!isJsonObject(value)) throw new Error(`${path} must hold a JSON object`)
  return value
}

/** RFC 7396. Neither patch removes a member, so `null` is a mistake here. */
function mergePatch(target: unknown, patch: unknown): unknown {
  if (patch === null) throw new Error('a proposal must not remove a member')
  if (!isJsonObject(patch)) return patch
  const merged: JsonObject = isJsonObject(target) ? { ...target } : {}
  for (const [key, value] of Object.entries(patch))
    merged[key] = mergePatch(merged[key], value)
  return merged
}

async function readProposal(schema: string, patch: string) {
  const merged = mergePatch(
    await readJsonObject(`schemas/${schema}.schema.json`),
    await readJsonObject(`schemas/${patch}.proposed.json`),
  )
  if (!isJsonObject(merged)) throw new Error(`${patch} must hold an object`)
  return merged
}

async function fixtureFiles(directory: string): Promise<string[]> {
  const names = await readdir(join(process.cwd(), fixtures, directory))
  expect(names.length).toBeGreaterThan(0)
  return names.sort().map((name) => `${fixtures}/${directory}/${name}`)
}

let currentManifest: ValidateFunction
let proposedManifest: ValidateFunction
let currentCollection: ValidateFunction
let proposedCollection: ValidateFunction

beforeAll(async () => {
  const manifest = await readJsonObject(
    'schemas/component-manifest.schema.json',
  )
  const collection = await readJsonObject(
    'schemas/component-manifest-collection.schema.json',
  )
  const current = new Ajv2020({ allErrors: true, strict: true })
  currentManifest = current.compile(manifest)
  currentCollection = current.compile(collection)

  // The proposals keep both v1 `$id`s, so they need their own Ajv instance.
  const proposed = new Ajv2020({ allErrors: true, strict: true })
  proposedManifest = proposed.compile(
    await readProposal('component-manifest', 'component-manifest-1.3.0'),
  )
  proposedCollection = proposed.compile(
    await readProposal(
      'component-manifest-collection',
      'component-manifest-collection-1.1.0',
    ),
  )
})

describe('proposed manifest schema 1.3.0', () => {
  it('keeps every older v1 document valid', async () => {
    for (const file of await fixtureFiles('compatible')) {
      const document = await readJsonObject(file)
      expect(currentManifest(document), `${file} today`).toBe(true)
      expect(proposedManifest(document), `${file} proposed`).toBe(true)
    }
  })

  it('keeps every shipped manifest valid', async () => {
    for (const directory of ['packages/vue', 'packages/themes']) {
      const names = await readdir(join(process.cwd(), directory, 'manifests'))
      for (const name of names) {
        const file = `${directory}/manifests/${name}`
        expect(proposedManifest(await readJsonObject(file)), file).toBe(true)
      }
    }
  })

  it('accepts the new records, which today reject', async () => {
    for (const file of await fixtureFiles('proposed/valid')) {
      const document = await readJsonObject(file)
      proposedManifest(document)
      expect(proposedManifest.errors, file).toBeNull()
      expect(currentManifest(document), `${file} today`).toBe(false)
    }
  })

  it('rejects malformed relationship, slot, host, form and setup records', async () => {
    for (const file of await fixtureFiles('proposed/invalid')) {
      expect(proposedManifest(await readJsonObject(file)), file).toBe(false)
    }
  })
})

describe('proposed collection schema 1.1.0', () => {
  it('keeps the older envelope valid', async () => {
    for (const file of await fixtureFiles('compatible-collection')) {
      const document = await readJsonObject(file)
      expect(currentCollection(document), `${file} today`).toBe(true)
      expect(proposedCollection(document), `${file} proposed`).toBe(true)
    }
  })

  it('accepts recipes, exports and composables', async () => {
    for (const file of await fixtureFiles('proposed-collection/valid')) {
      proposedCollection(await readJsonObject(file))
      expect(proposedCollection.errors, file).toBeNull()
    }
  })

  it('rejects malformed recipe, export and composable records', async () => {
    for (const file of await fixtureFiles('proposed-collection/invalid')) {
      expect(proposedCollection(await readJsonObject(file)), file).toBe(false)
    }
  })
})
