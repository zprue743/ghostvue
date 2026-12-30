import type { ThemeAnswer } from './generate-theme'
import type { ThemeSettings } from './settings'

export interface ThemeWorker {
  generate: (settings: ThemeSettings) => Promise<ThemeAnswer>
  stop: () => void
}

/** Starts the generator, which the browser downloads now. */
export function startThemeWorker(): ThemeWorker {
  const worker = new Worker(new URL('./theme.worker.ts', import.meta.url), {
    type: 'module',
  })
  // An answer does not say which question it is for, but they keep their order.
  const waiting: ((answer: ThemeAnswer) => void)[] = []
  let broken: ThemeAnswer | undefined
  worker.onmessage = ({ data }: MessageEvent<ThemeAnswer>) => {
    waiting.shift()?.(data)
  }
  worker.onerror = () => {
    const message =
      'The theme generator did not start. Check your connection and reload the page. Your settings are saved.'
    broken = { failures: [{ kind: 'value', input: '', message }] }
    for (const resolve of waiting.splice(0)) resolve(broken)
  }
  return {
    generate: (settings) =>
      new Promise((resolve) => {
        if (broken) {
          resolve(broken)
          return
        }
        // First, because it throws for what it cannot copy, and then no answer
        // comes.
        worker.postMessage(settings)
        waiting.push(resolve)
      }),
    stop: () => {
      worker.terminate()
    },
  }
}
