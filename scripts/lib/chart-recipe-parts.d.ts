export const CHART_PARTS_FILE: 'chart-parts.css'

export function readChartParts(css: string): Map<string, string>

export function fillChartParts(
  css: string,
  name: string,
  parts: ReadonlyMap<string, string>,
): Promise<string>

export interface ChartRecipe {
  file: string
  actual: string
  expected: string
  parts: string[]
}

export function readChartRecipes(sourceDir: string): Promise<ChartRecipe[]>
