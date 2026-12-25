// The portrait breaks into its own pixels and comes back together.
// The grid matches the artwork: 156 blocks across, with room for the hat above.
const ACROSS = 156
const DOWN = 192
const DRIFT = 0.26 // How long one loose pixel floats, as a part of the whole.
const RISE = 24 // How far it floats, in blocks.

export const DISSOLVE_TIME = 1200

// Every pixel leaves at its own random moment and drifts its own way.
const leaves = Array.from({ length: ACROSS * DOWN }, () => Math.random() * (1 - DRIFT))
const sways = leaves.map(() => (Math.random() - 0.5) * 15)

const source = document.createElement('canvas')
source.width = ACROSS
source.height = DOWN
const reader = source.getContext('2d', { willReadFrequently: true })

// Draws the pictures with a share of the pixels gone: 0 is whole, 1 is empty.
function draw(canvas: HTMLCanvasElement, pictures: Iterable<HTMLImageElement>, gone: number) {
  const pen = canvas.getContext('2d')
  if (!pen || !reader) return
  // Read again on every frame, so a theme change halfway shows the right colors.
  reader.imageSmoothingEnabled = false
  reader.clearRect(0, 0, ACROSS, DOWN)
  for (const picture of pictures) {
    if (!picture.complete || !picture.naturalWidth) continue
    const height = Math.round((ACROSS * picture.naturalHeight) / picture.naturalWidth)
    reader.drawImage(picture, 0, DOWN - height, ACROSS, height)
  }
  const { data } = reader.getImageData(0, 0, ACROSS, DOWN)
  const frame = pen.createImageData(ACROSS, DOWN)
  for (let i = 0; i < leaves.length; i++) {
    if (!data[i * 4 + 3]) continue
    const age = Math.max(0, (gone - leaves[i]) / DRIFT)
    if (age >= 1) continue
    const x = (i % ACROSS) + Math.round(sways[i] * age)
    const y = Math.floor(i / ACROSS) - Math.round(RISE * age * age)
    if (x < 0 || x >= ACROSS || y < 0) continue
    const to = (y * ACROSS + x) * 4
    for (let part = 0; part < 4; part++) frame.data[to + part] = data[i * 4 + part]
  }
  pen.putImageData(frame, 0, 0)
}

// Runs the effect once, away or back. Returns a function that stops it.
export function dissolve(box: HTMLElement, way: 'away' | 'back', done: () => void) {
  const canvas = box.querySelector('canvas')!
  canvas.width = ACROSS
  canvas.height = DOWN
  const begin = performance.now()
  let request = 0

  function step(now: number) {
    const time = Math.min(1, Math.max(0, now - begin) / DISSOLVE_TIME)
    draw(canvas, box.querySelectorAll('img'), way === 'away' ? time : 1 - time)
    if (time < 1) request = requestAnimationFrame(step)
    else done()
  }
  step(begin)
  return () => cancelAnimationFrame(request)
}
