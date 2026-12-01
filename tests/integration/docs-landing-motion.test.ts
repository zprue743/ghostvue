import { describe, expect, it } from 'vitest'

import {
  landingSections,
  resolveSectionPhase,
} from '../../apps/docs/.vitepress/theme/landing-motion'

describe('landing section list', () => {
  it('has unique ids, because each one is a fragment target', () => {
    const ids = landingSections.map((section) => section.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('resolveSectionPhase', () => {
  it('is active while the section intersects the observed band', () => {
    expect(resolveSectionPhase(true, 300, 180)).toBe('active')
  })

  it('is before while the section is still below the band', () => {
    expect(resolveSectionPhase(false, 900, 180)).toBe('before')
  })

  it('is after once the section has left above the band', () => {
    expect(resolveSectionPhase(false, -700, 180)).toBe('after')
  })
})
