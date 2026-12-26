/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import { resolveCitationDestination } from './citation-destination'

describe('resolveCitationDestination (C2, C4)', () => {
  it.each([
    ['https://example.org/tower', 'example.org'],
    ['http://www.example.org', 'example.org'],
    ['HTTPS://WWW.Example.org/', 'example.org'],
    ['  https://example.org/padded  ', 'example.org'],
    ['//example.org/any-scheme', 'example.org'],
    ['https://example.org:8443/', 'example.org:8443'],
    // What precedes `@` is a user name, not the site.
    ['https://example.org@evil.test/', 'evil.test'],
    ['https://www.example.org.evil.test/', 'example.org.evil.test'],
    // A look-alike host is shown in its ASCII form.
    ['https://ex\u0430mple.org/', 'xn--exmple-4nf.org'],
  ])('links %j and names its host', (href, host) => {
    expect(resolveCitationDestination(href)).toEqual({ host })
  })

  it.each([
    '#source-1',
    '/files/report',
    'report.html',
    './a',
    '../a',
    '?page=2',
  ])('links the relative address %j without a host', (href) => {
    expect(resolveCitationDestination(href)).toEqual({ host: undefined })
  })

  it.each([
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    ' javascript:alert(1)',
    '\u0001javascript:alert(1)',
    'java\nscript:alert(1)',
    'java\tscript:alert(1)',
    'javascript\r:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'blob:https://example.org/1',
    'file:///etc/passwd',
    'mailto:a@example.org',
    'ftp://example.org/',
    'https://',
    'http://exa mple.org/',
    // Relative on a page of the same scheme, another site everywhere else.
    'https:example.org',
    'http:/example.org',
    '',
    '   ',
  ])('refuses %j', (href) => {
    expect(resolveCitationDestination(href)).toBeUndefined()
  })

  it('refuses a missing address from untyped data', () => {
    for (const href of [undefined, null, 3]) {
      expect(
        resolveCitationDestination(href as unknown as string),
      ).toBeUndefined()
    }
  })
})
