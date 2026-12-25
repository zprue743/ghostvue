/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import { nameKey } from './names.js'

describe('nameKey', () => {
  it.each([
    'GhostFileUpload',
    'FileUpload',
    'fileUpload',
    'ghost-file-upload',
    'file-upload',
    'file upload',
    ' Ghost File_Upload ',
  ])('gives %j the key of the other spellings', (name) => {
    expect(nameKey(name)).toBe('fileupload')
  })

  it('keeps "ghost" inside a name', () => {
    expect(nameKey('GhostHostGhost')).toBe('hostghost')
  })

  it('is empty for text without a name', () => {
    expect(nameKey('Ghost')).toBe('')
    expect(nameKey('- /')).toBe('')
  })
})
