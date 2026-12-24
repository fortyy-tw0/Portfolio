// The theme switch: square pixels spread from the button until they cover the
// page, the theme changes underneath, and they break apart the same way.
const HALF = 520 // Milliseconds to cover the page, and again to clear it.
const EDGE = 0.13 // How deep the sparkling front of the wave is.

// An ordered 4 by 4 pattern, the same kind that fades out the portrait.
const PATTERN = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

const COLORS = {
  light: { page: '#ffffff', sparks: ['#d6d6d9', '#a3a3a6', '#f0f0f2'] },
  dark: { page: '#000000', sparks: ['#2c2c2f', '#6f6f72', '#141416'] },
}

let running = false

export function pixelWave(next: 'light' | 'dark', x: number, y: number, change: () => void) {
  if (running) return false
  const canvas = document.createElement('canvas')
  const pen = canvas.getContext('2d')
  if (!pen) {
    change()
    return true
  }
  running = true

  const size = innerWidth < 600 ? 13 : 20
  const across = Math.ceil(innerWidth / size)
  const down = Math.ceil(innerHeight / size)
  canvas.width = across
  canvas.height = down
  canvas.className = 'wave'
  canvas.style.width = `${across * size}px`
  canvas.style.height = `${down * size}px`
  canvas.setAttribute('aria-hidden', 'true')
  document.body.append(canvas)

  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const turn = Array.from({ length: across * down }, (_, i) => {
    const column = i % across
    const row = Math.floor(i / across)
    const distance = Math.hypot((column + 0.5) * size - x, (row + 0.5) * size - y) / reach
    return distance * 0.7 + (PATTERN[(row % 4) * 4 + (column % 4)] / 16) * 0.17
  })

  const { page, sparks } = COLORS[next]
  const begin = performance.now()
  let changed = false

  function draw(now: number) {
    const time = Math.max(0, now - begin) / HALF
    if (time >= 1 && !changed) {
      changed = true
      change()
    }
    if (time >= 2) {
      canvas.remove()
      running = false
      return
    }
    const wave = time % 1
    pen!.clearRect(0, 0, across, down)
    for (let i = 0; i < turn.length; i++) {
      const age = wave - turn[i]
      const front = age > 0 && age < EDGE
      if (!front && age > 0 === changed) continue
      pen!.fillStyle = front ? sparks[(i * 7 + Math.floor(age * 40)) % 3] : page
      pen!.fillRect(i % across, Math.floor(i / across), 1, 1)
    }
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
  return true
}
