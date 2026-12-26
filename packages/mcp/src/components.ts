import { createCatalogLoader } from './component-catalog.js'
import { createGetComponentTool } from './get-component.js'
import { createListComponentsTool } from './list-components.js'
import { type GhostvueTool } from './tool.js'

/** Creates `list_components` and `get_component` over one asset bundle. */
export function createComponentTools(
  assetsDirectory: URL,
): readonly GhostvueTool[] {
  const loadCatalog = createCatalogLoader(assetsDirectory)
  return [
    createListComponentsTool(loadCatalog),
    createGetComponentTool(loadCatalog),
  ]
}
