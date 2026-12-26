/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import { closestNames, nameKey } from './names.js'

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

describe('closestNames', () => {
  const names = [
    'GhostSelect',
    'GhostSelectItem',
    'GhostTreeSelect',
    'GhostTree',
  ]

  it('puts the same name first, then names that hold it', () => {
    expect(closestNames('select', names)).toEqual([
      'GhostSelect',
      'GhostSelectItem',
      'GhostTreeSelect',
    ])
  })

  it('finds a typo and a name with an extra word', () => {
    expect(closestNames('GhostSelcet', names)).toEqual(['GhostSelect'])
    expect(closestNames('GhostSelectBox', names)).toEqual(['GhostSelect'])
    expect(closestNames('tre', names)).toEqual(['GhostTree', 'GhostTreeSelect'])
  })

  it('returns at most five names, and none when nothing is close', () => {
    const many = Array.from({ length: 9 }, (_, n) => `GhostTree${String(n)}`)

    expect(closestNames('tree', many)).toHaveLength(5)
    expect(closestNames('carousel', names)).toEqual([])
    expect(closestNames('-', names)).toEqual([])
    expect(closestNames('x'.repeat(10_000), names)).toEqual([])
  })

  it('compares by another key when given one', () => {
    expect(
      closestNames('/guide/select', ['/components/select', '/specs/tree'], {
        key: (link) => nameKey(link.slice(link.lastIndexOf('/'))),
      }),
    ).toEqual(['/components/select'])
  })
})
