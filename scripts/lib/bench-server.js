import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, resolve } from 'node:path'

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}

/**
 * Serves a built directory on a free local port, for the `bench-*.mjs` scripts.
 *
 * @param {string} root Absolute path of the directory.
 * @returns {Promise<{ url: string, close: () => Promise<void> }>}
 */
export function serveStatic(root) {
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://127.0.0.1')
    const path = resolve(root, `.${decodeURIComponent(url.pathname)}`)
    if (!path.startsWith(root)) {
      response.writeHead(403).end()
      return
    }
    readFile(path).then(
      (body) => {
        response
          .writeHead(200, {
            'content-type':
              contentTypes[extname(path)] ?? 'application/octet-stream',
          })
          .end(body)
      },
      () => {
        response.writeHead(404).end()
      },
    )
  })
  return new Promise((resolvePromise) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      resolvePromise({
        url: `http://127.0.0.1:${String(port)}`,
        close: () => new Promise((done) => server.close(() => done())),
      })
    })
  })
}
