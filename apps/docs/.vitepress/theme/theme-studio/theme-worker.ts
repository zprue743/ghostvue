import type { ThemeAnswer } from './generate-theme'
import type { ThemeSettings } from './settings'

export interface ThemeWorker {
  /** One call at a time: an answer does not say which question it is for. */
  generate: (settings: ThemeSettings) => Promise<ThemeAnswer>
  stop: () => void
}

/** Starts the generator, which the browser downloads now. */
export function startThemeWorker(): ThemeWorker {
  const worker = new Worker(new URL('./theme.worker.ts', import.meta.url), {
    type: 'module',
  })
  return {
    generate: (settings) =>
      new Promise((resolve) => {
        worker.onmessage = ({ data }: MessageEvent<ThemeAnswer>) => {
          resolve(data)
        }
        worker.onerror = () => {
          const message =
            'The theme generator did not start. Check your connection and reload the page. Your settings are saved.'
          resolve({ failures: [{ kind: 'value', input: '', message }] })
        }
        worker.postMessage(settings)
      }),
    stop: () => {
      worker.terminate()
    },
  }
}
