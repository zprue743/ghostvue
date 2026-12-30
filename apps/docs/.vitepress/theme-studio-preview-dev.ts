import { fileURLToPath } from 'node:url'

import type { UserConfig } from 'vitepress'

import { THEME_PREVIEW_PATH } from './theme/theme-studio/preview-theme'

type VitePressPluginOption = NonNullable<
  NonNullable<UserConfig['vite']>['plugins']
>[number]

/**
 * Serves the Theme Studio preview app from `pnpm docs:dev` at the path it has
 * on the built site. The app has its own Vite config, so it gets its own dev
 * server, which starts with the first request for it.
 */
export function themeStudioPreviewDevPlugin(): VitePressPluginOption {
  return {
    name: 'ghost-docs-theme-studio-preview',
    apply: 'serve',
    configureServer(docs) {
      const start = async () => {
        const { createServer } = await import('vite')
        const preview = await createServer({
          configFile: fileURLToPath(
            new URL('theme-studio-preview.config.ts', import.meta.url),
          ),
          server: {
            middlewareMode: true,
            ws: docs.httpServer ? { server: docs.httpServer } : false,
          },
        })
        docs.httpServer?.once('close', () => void preview.close())
        return preview
      }
      let preview: ReturnType<typeof start> | undefined

      docs.middlewares.use((request, response, next) => {
        if (!request.url?.startsWith(THEME_PREVIEW_PATH)) {
          next()
          return
        }
        preview ??= start()
        preview.then(({ middlewares }) => {
          middlewares(request, response, next)
        }, next)
      })
    },
  }
}
