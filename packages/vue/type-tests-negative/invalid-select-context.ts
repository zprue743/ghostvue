import { useGhostSelect, type GhostSelectContext } from '../src'

const multi = useGhostSelect<true>({ multiple: true })
multi.selectedValue.value.push('docs')

declare const ctx: GhostSelectContext
ctx.replaceSelection(['bug'])

if (ctx.multiple) {
  ctx.selectedValue.value = 'bug'
  ctx.selectedValue.value.push('docs')
} else {
  ctx.selectedValue.value = ['bug']
}
