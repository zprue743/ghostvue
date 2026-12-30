import { useGhostDropdownMenu } from './use-ghost-dropdown-menu';
/** Headless menubar menu open state; IDs use the `ghost-menubar-menu` namespace. */
export function useGhostMenubarMenu(options = {}) {
    return useGhostDropdownMenu({
        ...options,
        idNamespace: 'ghost-menubar-menu',
    });
}
