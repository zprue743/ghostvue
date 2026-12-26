import { describe, expect, it } from 'vitest'

import {
  focusFirstEnabledAccordionTrigger,
  getDirectAccordionTriggers,
  handleAccordionHeaderKeydown,
  isDirectAccordionTrigger,
} from './accordion-header-keyboard'

function accordionDom(): HTMLElement {
  const root = document.createElement('div')
  root.setAttribute('data-ghost-accordion', '')
  root.innerHTML = `
    <div class="ghost-accordion-item" data-part="item">
      <h3 data-part="header">
        <button type="button" data-part="trigger" id="outer-a">A</button>
      </h3>
      <div data-part="content">
        <a href="#nested" id="panel-link">Inside</a>
        <div data-ghost-accordion>
          <div data-part="item">
            <h3 data-part="header">
              <button type="button" data-part="trigger" id="inner-nested">N</button>
            </h3>
          </div>
        </div>
      </div>
    </div>
    <div class="ghost-accordion-item" data-part="item">
      <h3 data-part="header">
        <button type="button" data-part="trigger" id="outer-b">B</button>
      </h3>
    </div>
  `
  document.body.appendChild(root)
  return root
}

describe('accordion-header-keyboard', () => {
  it('returns only direct triggers, not nested accordion headers', () => {
    const root = accordionDom()
    const ids = getDirectAccordionTriggers(root).map((el) => el.id)
    expect(ids).toEqual(['outer-a', 'outer-b'])
    root.remove()
  })

  it('moves focus among direct triggers on arrow keys', () => {
    const root = accordionDom()
    const a = root.querySelector('#outer-a')
    const b = root.querySelector('#outer-b')
    if (
      !(a instanceof HTMLButtonElement) ||
      !(b instanceof HTMLButtonElement)
    ) {
      throw new Error('Expected outer accordion triggers')
    }
    a.focus()
    const event = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      bubbles: true,
    })
    Object.defineProperty(event, 'target', { value: a, configurable: true })
    handleAccordionHeaderKeydown(event, root)
    expect(document.activeElement).toBe(b)
    root.remove()
  })

  it('ignores keydown when focus is on a nested trigger', () => {
    const root = accordionDom()
    const nested = root.querySelector('#inner-nested')
    if (!(nested instanceof HTMLButtonElement)) {
      throw new Error('Expected nested accordion trigger')
    }
    nested.focus()
    handleAccordionHeaderKeydown(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
      root,
    )
    expect(document.activeElement).toBe(nested)
    root.remove()
  })

  it('recognizes direct triggers only', () => {
    const root = accordionDom()
    const a = root.querySelector('#outer-a')
    const nested = root.querySelector('#inner-nested')
    expect(isDirectAccordionTrigger(root, a)).toBe(true)
    expect(isDirectAccordionTrigger(root, nested)).toBe(false)
    root.remove()
  })

  it.each(['altKey', 'ctrlKey', 'metaKey'])(
    'leaves browser shortcuts with %s alone',
    (modifier) => {
      const root = accordionDom()
      const a = root.querySelector('#outer-a')
      if (!(a instanceof HTMLButtonElement)) {
        throw new Error('Expected an outer accordion trigger')
      }
      root.addEventListener('keydown', (event) => {
        handleAccordionHeaderKeydown(event, root)
      })
      a.focus()

      for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End']) {
        const event = new KeyboardEvent('keydown', {
          key,
          bubbles: true,
          cancelable: true,
          [modifier]: true,
        })
        a.dispatchEvent(event)
        expect(event.defaultPrevented).toBe(false)
        expect(document.activeElement).toBe(a)
      }
      root.remove()
    },
  )

  // jsdom focuses hidden elements; `ghost-accordion-keyboard.spec.ts` covers
  // them in a browser. Disabled ones take the same path.
  it('skips triggers that do not take focus', () => {
    const root = document.createElement('div')
    root.innerHTML = ['a', 'b', 'c', 'd']
      .map((id) => {
        const header = `<h3 data-part="header"><button data-part="trigger" id="${id}"></button></h3>`
        return id === 'a' || id === 'c'
          ? `<div data-part="item">${header.replace('<button', '<button disabled')}</div>`
          : `<div data-part="item">${header}</div>`
      })
      .join('')
    document.body.appendChild(root)
    root.addEventListener('keydown', (event) => {
      handleAccordionHeaderKeydown(event, root)
    })

    const press = (key: string) => {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true }),
      )
      return document.activeElement?.id
    }

    expect(focusFirstEnabledAccordionTrigger(root)).toBe(true)
    expect(document.activeElement?.id).toBe('b')
    expect(press('ArrowDown')).toBe('d')
    expect(press('ArrowDown')).toBe('b')
    expect(press('ArrowUp')).toBe('d')
    expect(press('Home')).toBe('b')
    expect(press('End')).toBe('d')
    root.remove()
  })
})
