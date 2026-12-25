import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import GhostAvatar from './GhostAvatar.vue'
import { deriveGhostAvatarInitials } from './use-ghost-avatar'

class DeferredImage {
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  src = ''
  complete = false
  naturalWidth = 0
}

describe('deriveGhostAvatarInitials', () => {
  it('returns empty for blank input', () => {
    expect(deriveGhostAvatarInitials('')).toBe('')
    expect(deriveGhostAvatarInitials('   ')).toBe('')
  })

  it('uses two words when present', () => {
    expect(deriveGhostAvatarInitials('Jane Doe')).toBe('JD')
  })

  it('uses the first two characters of a single word', () => {
    expect(deriveGhostAvatarInitials('Ghost')).toBe('GH')
  })

  it('does not split non-BMP code points across words', () => {
    expect(deriveGhostAvatarInitials('𠮷 太郎')).toBe('𠮷太')
    expect(deriveGhostAvatarInitials('😀 Smith')).toBe('😀S')
  })

  it('ignores extra whitespace between and around words', () => {
    expect(deriveGhostAvatarInitials('  Jane \t  Doe \n')).toBe('JD')
  })

  it('skips words with no letter, number, or emoji', () => {
    expect(deriveGhostAvatarInitials('Lumen & Daughter')).toBe('LD')
    expect(deriveGhostAvatarInitials('Odile + Fen')).toBe('OF')
    expect(deriveGhostAvatarInitials('Ada - Byron / King')).toBe('AB')
    expect(deriveGhostAvatarInitials('Mira · Okafor')).toBe('MO')
    expect(deriveGhostAvatarInitials('& Co')).toBe('CO')
  })

  it('keeps words that mix punctuation with letters or numbers', () => {
    expect(deriveGhostAvatarInitials('AT&T')).toBe('AT')
    expect(deriveGhostAvatarInitials('Studio 54')).toBe('S5')
  })

  it('returns empty when every word is punctuation', () => {
    expect(deriveGhostAvatarInitials('&')).toBe('')
    expect(deriveGhostAvatarInitials(' & + / ')).toBe('')
  })

  it('skips punctuation before and inside a word', () => {
    expect(deriveGhostAvatarInitials('(John) Smith')).toBe('JS')
    expect(deriveGhostAvatarInitials('"Ada" Lovelace')).toBe('AL')
    expect(deriveGhostAvatarInitials("O'Brien")).toBe('OB')
    expect(deriveGhostAvatarInitials('(Ada)')).toBe('AD')
  })

  it.each([
    ['a decomposed accent', 'e\u0301ric Blanc', 'E\u0301B'],
    ['a decomposed accent in one word', 'e\u0301ric', 'E\u0301R'],
    ['a flag', '\u{1F1FA}\u{1F1F8} Team', '\u{1F1FA}\u{1F1F8}T'],
    [
      'two flags in one word',
      '\u{1F1FA}\u{1F1F8}\u{1F1E8}\u{1F1E6}',
      '\u{1F1FA}\u{1F1F8}\u{1F1E8}\u{1F1E6}',
    ],
    [
      'a subdivision flag',
      '\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F} Team',
      '\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}T',
    ],
    [
      'a joined emoji',
      '\u{1F468}\u200D\u{1F469}\u200D\u{1F467} Smith',
      '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}S',
    ],
    [
      'a joined emoji with a skin tone',
      '\u{1F469}\u{1F3FD}\u200D\u{1F4BB} Smith',
      '\u{1F469}\u{1F3FD}\u200D\u{1F4BB}S',
    ],
    ['a skin tone', '\u{1F44D}\u{1F3FD} Smith', '\u{1F44D}\u{1F3FD}S'],
    ['a variation selector', '\u2764\uFE0F Team', '\u2764\uFE0FT'],
  ])('keeps the whole character: %s', (_case, name, initials) => {
    expect(deriveGhostAvatarInitials(name)).toBe(initials)
  })

  it('gives the same result for every default locale and without Intl.Segmenter', () => {
    // A Turkish default locale uppercases `i` to a dotted capital.
    const upperCase = vi
      .spyOn(String.prototype, 'toLocaleUpperCase')
      .mockImplementation(function (this: string) {
        return this.replaceAll('i', '\u0130').toUpperCase()
      })
    vi.stubGlobal('Intl', { ...Intl, Segmenter: undefined })
    try {
      expect(deriveGhostAvatarInitials('ivy ito')).toBe('II')
      expect(deriveGhostAvatarInitials('\u{1F1FA}\u{1F1F8} Team')).toBe(
        '\u{1F1FA}\u{1F1F8}T',
      )
    } finally {
      vi.unstubAllGlobals()
      upperCase.mockRestore()
    }
  })

  it('keeps emoji-only words as initials sources', () => {
    expect(deriveGhostAvatarInitials('& 😀 Smith')).toBe('😀S')
  })
})

describe('useGhostAvatar image probe', () => {
  const OriginalImage = globalThis.Image
  const created: DeferredImage[] = []

  afterEach(() => {
    globalThis.Image = OriginalImage
    created.length = 0
    vi.restoreAllMocks()
  })

  function installDeferredImages(): void {
    globalThis.Image = class extends DeferredImage {
      constructor() {
        super()
        created.push(this)
      }
    } as unknown as typeof Image
  }

  const ProbedAvatar = defineComponent({
    props: {
      src: { type: String, required: true },
    },
    setup(props) {
      return () => h(GhostAvatar, { src: props.src, name: 'Avatar' })
    },
  })

  it('ignores stale onload when src changes before the prior probe finishes', async () => {
    installDeferredImages()

    const wrapper = mount(ProbedAvatar, {
      props: { src: 'https://example.com/a.png' },
    })

    expect(created).toHaveLength(1)
    const first = created[0]
    if (!first) throw new Error('expected first image probe')
    expect(wrapper.get('[data-part="root"]').attributes('data-state')).toBe(
      'loading',
    )

    await wrapper.setProps({ src: 'https://example.com/b.png' })
    expect(created).toHaveLength(2)
    expect(wrapper.get('[data-part="root"]').attributes('data-state')).toBe(
      'loading',
    )

    const staleOnload = first.onload
    staleOnload?.()
    await nextTick()
    expect(wrapper.get('[data-part="root"]').attributes('data-state')).toBe(
      'loading',
    )
    expect(wrapper.find('img').exists()).toBe(false)

    const second = created[1]
    if (!second) throw new Error('expected second image probe')
    second.onerror?.()
    await nextTick()
    expect(wrapper.get('[data-part="root"]').attributes('data-state')).toBe(
      'error',
    )

    wrapper.unmount()
  })

  it('applies error only for the active src after an earlier probe had loaded', async () => {
    installDeferredImages()

    const wrapper = mount(ProbedAvatar, {
      props: { src: 'https://example.com/a.png' },
    })

    const first = created[0]
    if (!first) throw new Error('expected first image probe')
    first.complete = true
    first.naturalWidth = 1
    first.onload?.()
    await nextTick()

    expect(wrapper.get('[data-part="root"]').attributes('data-state')).toBe(
      'loaded',
    )

    await wrapper.setProps({ src: 'https://example.com/b.png' })
    expect(wrapper.get('[data-part="root"]').attributes('data-state')).toBe(
      'loading',
    )

    const second = created[1]
    if (!second) throw new Error('expected second image probe')
    second.onerror?.()
    await nextTick()

    expect(wrapper.get('[data-part="root"]').attributes('data-state')).toBe(
      'error',
    )
    expect(wrapper.find('img').exists()).toBe(false)

    wrapper.unmount()
  })
})
