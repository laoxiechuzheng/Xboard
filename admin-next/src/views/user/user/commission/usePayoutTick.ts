import { onBeforeUnmount, ref, watch } from 'vue'

export function usePayoutTick(readValue: () => unknown) {
  let lastTick = -Infinity
  let timer: ReturnType<typeof setTimeout> | undefined
  const key = ref(0)
  const active = ref(false)
  watch(readValue, () => {
    const now = performance.now()
    if (now - lastTick < 120) return
    lastTick = now
    key.value++
    active.value = true
    clearTimeout(timer)
    timer = setTimeout(() => { active.value = false }, 140)
  })
  onBeforeUnmount(() => clearTimeout(timer))
  return { key, active }
}
