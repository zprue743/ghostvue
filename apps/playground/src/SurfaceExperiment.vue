<script setup lang="ts">
import { onMounted, onUnmounted, useTemplateRef, watch } from 'vue'

const props = defineProps<{ effect: 'gravity' | 'decay'; intensity: number }>()
const canvas = useTemplateRef<HTMLCanvasElement>('art')
let dispose: (() => void) | undefined

onMounted(() => {
  const art = canvas.value
  const ctx = art?.getContext('2d')
  if (!art || !ctx) return
  // Fixed logical resolution bounds both drawing work and tile history.
  ctx.scale(2, 2)
  const disabled = window.matchMedia(
    '(prefers-reduced-motion: reduce), (pointer: coarse), (forced-colors: active)',
  )
  const stamps = new Float64Array(40 * 20)
  const ink = ctx.createLinearGradient(0, 0, 480, 240)
  ink.addColorStop(0, '#62ece1')
  ink.addColorStop(0.53, '#a491fd')
  ink.addColorStop(1, '#ff9974')
  ctx.fillStyle = ctx.strokeStyle = ink
  let frame = 0
  let visible = false
  let point: { x: number; y: number } | undefined
  let release = 0

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(paint)
  }
  function paint() {
    if (!ctx) return
    frame = 0
    const now = performance.now()
    ctx.clearRect(0, 0, 480, 240)
    if (props.effect === 'gravity') {
      const pull = point ? Math.max(0, 1 - Math.max(0, now - release) / 350) : 0
      ctx.beginPath()
      for (const vertical of [true, false]) {
        for (let line = 0; line <= (vertical ? 480 : 240); line += 12) {
          for (let t = 0; t <= (vertical ? 240 : 480); t += 4) {
            let x = vertical ? line : t
            let y = vertical ? t : line
            if (point) {
              const dx = point.x - x
              const dy = point.y - y
              const bend =
                Math.exp(-(dx * dx + dy * dy) / 6200) *
                pull *
                0.84 *
                props.intensity
              x += dx * bend
              y += dy * bend
            }
            if (t === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
        }
      }
      ctx.stroke()
      if (release !== Infinity && pull > 0) schedule()
      return
    }
    let active = false
    for (let i = 0; i < stamps.length; i++) {
      const x = (i % 40) * 12
      const y = Math.floor(i / 40) * 12
      const fade =
        Math.max(0, 1 - (now - (stamps[i] ?? -Infinity)) / 760) *
        props.intensity
      if (fade > 0) active = true
      const wave = Math.sin(x / 59 + y / 29) + Math.cos((x - y) / 41)
      const size = (7 + wave * 1.8) * (1 - fade)
      ctx.globalAlpha = (0.64 + 0.16 * wave) * (1 - fade)
      ctx.fillRect(
        x + (12 - size) / 2 + Math.sin(i) * 24 * fade,
        y + (12 - size) / 2 - 18 * fade,
        size,
        size,
      )
    }
    if (active) schedule()
  }
  const reset = () => {
    cancelAnimationFrame(frame)
    point = undefined
    stamps.fill(-Infinity)
    paint()
  }
  const move = (event: PointerEvent) => {
    if (!visible || document.hidden || disabled.matches || !props.intensity)
      return
    const x = (event.offsetX * 480) / art.clientWidth
    const y = (event.offsetY * 240) / art.clientHeight
    if (props.effect === 'decay') {
      // Distance to the stroke segment fills gaps between fast pointer events.
      const from = point ?? { x, y }
      const dx = x - from.x
      const dy = y - from.y
      const now = performance.now()
      for (let i = 0; i < stamps.length; i++) {
        const u = ((i % 40) + 0.5) * 12 - from.x
        const v = (Math.floor(i / 40) + 0.5) * 12 - from.y
        const t = Math.max(
          0,
          Math.min(1, (u * dx + v * dy) / (dx * dx + dy * dy || 1)),
        )
        if ((u - dx * t) ** 2 + (v - dy * t) ** 2 < 34 ** 2) stamps[i] = now
      }
    }
    point = { x, y }
    release = Infinity
    schedule()
  }
  const leave = () => {
    if (!point) return
    release = performance.now()
    if (props.effect === 'decay') point = undefined
    schedule()
  }
  const observer = new IntersectionObserver((entries) => {
    visible = Boolean(entries.at(-1)?.isIntersecting)
    if (!visible) reset()
  })
  observer.observe(art)
  art.addEventListener('pointermove', move)
  art.addEventListener('pointerleave', leave)
  art.addEventListener('pointercancel', leave)
  disabled.addEventListener('change', reset)
  document.addEventListener('visibilitychange', reset)
  watch(() => props.intensity, reset, { immediate: true })
  dispose = () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
    art.removeEventListener('pointermove', move)
    art.removeEventListener('pointerleave', leave)
    art.removeEventListener('pointercancel', leave)
    disabled.removeEventListener('change', reset)
    document.removeEventListener('visibilitychange', reset)
  }
})
onUnmounted(() => dispose?.())
</script>

<template>
  <figure>
    <canvas
      ref="art"
      :data-testid="effect"
      width="960"
      height="480"
      aria-hidden="true"
    />
    <figcaption>
      {{ effect === 'gravity' ? 'Gravity Well' : 'Digital Decay' }}
    </figcaption>
  </figure>
</template>

<style scoped>
figure {
  margin: 0;
}
canvas {
  display: block;
  width: 100%;
  background: #10142a;
  border-radius: 1rem;
}
figcaption {
  font-weight: 600;
  margin-block-start: 0.6rem;
}
@media (forced-colors: active) {
  canvas {
    visibility: hidden;
  }
}
</style>
