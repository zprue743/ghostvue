import { onMounted, onUpdated } from 'vue'

/**
 * Keeps the `value` attribute of a native input at its form-reset seed. Vue
 * copies a bound `value` into the attribute on every render, which would leave
 * a password or a PIN readable in the page's markup. Setting the attribute does
 * not change what the person typed.
 */
export function useValueAttributeSeed(
  getElement: () => HTMLInputElement | null,
  getSeed: () => string,
): void {
  function restore(): void {
    const element = getElement()
    if (element) element.defaultValue = getSeed()
  }

  onMounted(restore)
  onUpdated(restore)
}
