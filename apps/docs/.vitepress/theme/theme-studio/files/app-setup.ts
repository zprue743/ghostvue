import { studioControls } from '../controls'
import type { ThemeSettings } from '../settings'

export type AppKind = 'vite' | 'nuxt'

/** What someone does in their app to use the exported stylesheet. */
export interface SetupStep {
  text: string
  /** Of the file that `code` goes into. */
  file?: string
  code?: string
}

/** Where the steps put the stylesheet. */
export const styleFolders: Record<AppKind, string> = {
  vite: 'src',
  nuxt: 'app/assets',
}

/** The steps for a new app with GhostVue's packages installed. */
export function setupSteps(app: AppKind, settings: ThemeSettings): SetupStep[] {
  const { name } = settings
  const steps: SetupStep[] =
    app === 'vite'
      ? [
          {
            text: `Put ${name}.css into the ${styleFolders.vite} folder. Import it where the app starts, after GhostVue's own styles.`,
            file: 'src/main.ts',
            code: `import '@ghostvue/themes/default.css'\nimport './${name}.css'`,
          },
          {
            text: 'Turn the theme on for the whole page.',
            file: 'index.html',
            code: `<html lang="en" class="ghost-theme" data-ghost-theme="${name}">`,
          },
        ]
      : [
          {
            text: `Put ${name}.css into the ${styleFolders.nuxt} folder. Load it next to GhostVue's module, and turn the theme on for the whole page.`,
            file: 'nuxt.config.ts',
            code: `export default defineNuxtConfig({
  modules: ['@ghostvue/nuxt'],
  ghostvue: { components: 'themed', css: 'auto' },
  css: ['~/assets/${name}.css'],
  app: {
    head: {
      htmlAttrs: { class: 'ghost-theme', 'data-ghost-theme': '${name}' },
    },
  },
})`,
          },
        ]
  const fonts = fontsToLoad(settings)
  if (fonts.length > 0) {
    steps.push({
      text: `Load ${fonts.join(' and ')}, for example with @font-face. The theme names the font and does not contain it.`,
    })
  }
  return steps
}

const GENERIC =
  /^(?:(?:ui-)?(?:sans-serif|serif|monospace|rounded)|system-ui|cursive|fantasy|math|emoji|-apple-system|BlinkMacSystemFont)$/i

/** The first font of each list of one's own. The prepared lists need no file. */
function fontsToLoad(settings: ThemeSettings): string[] {
  const fonts = studioControls.flatMap((control) => {
    if (control.kind !== 'font') return []
    const list = settings[control.id as 'fontFamily' | 'monoFamily']
    if (!list || control.options.some(({ value }) => value === list)) return []
    const [, quote, quoted, plain] =
      /^\s*(?:(["'])(.*?)\1|([^,]+))/s.exec(list) ?? []
    const font = quote ? quoted : plain?.trim()
    return font && !GENERIC.test(font) ? [font] : []
  })
  return [...new Set(fonts)]
}
