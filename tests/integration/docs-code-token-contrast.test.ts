/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import { remapCodeTokenColors } from '../../apps/docs/.vitepress/code-token-contrast'

describe('docs code token contrast', () => {
  it('darkens the light tokens that miss AA and leaves the dark value alone', () => {
    expect(
      remapCodeTokenColors('--shiki-light:#D73A49;--shiki-dark:#F97583'),
    ).toBe('--shiki-light:#CF222E;--shiki-dark:#F97583')
    expect(
      remapCodeTokenColors('--shiki-light:#22863A;--shiki-dark:#85E89D'),
    ).toBe('--shiki-light:#116329;--shiki-dark:#85E89D')
    expect(
      remapCodeTokenColors('--shiki-light:#E36209;--shiki-dark:#FFAB70'),
    ).toBe('--shiki-light:#953800;--shiki-dark:#FFAB70')
  })

  it('remaps the comment grey per theme, since both themes share one value', () => {
    expect(
      remapCodeTokenColors('--shiki-light:#6A737D;--shiki-dark:#6A737D'),
    ).toBe('--shiki-light:#57606A;--shiki-dark:#8B949E')
  })

  it('matches colours case-insensitively and keeps other declarations', () => {
    expect(
      remapCodeTokenColors(
        '--shiki-light:#d73a49;--shiki-dark:#f97583;--shiki-light-font-style:italic',
      ),
    ).toBe(
      '--shiki-light:#CF222E;--shiki-dark:#f97583;--shiki-light-font-style:italic',
    )
  })

  it('leaves tokens that already clear AA untouched', () => {
    const style = '--shiki-light:#24292E;--shiki-dark:#E1E4E8'
    expect(remapCodeTokenColors(style)).toBe(style)
  })
})
