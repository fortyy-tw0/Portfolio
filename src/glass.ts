// Bends what is behind a glass card near its edges, like a thick piece of glass.
// It works by a picture that says how far to shift each point: red is sideways,
// green is up and down, and the middle value means no shift.
const RIM = 30 // How far the bend reaches in from the edge, in pixels.
const CORNER = 20 // The corner radius of a card.

// Only Chromium can use an SVG filter on what is behind an element. Elsewhere the
// cards keep the blur, the rim and the highlight.
export const canBend = 'userAgentData' in navigator

export function bendMap(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const pen = canvas.getContext('2d')
  if (!pen) return ''
  const picture = pen.createImageData(width, height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // The distance to the edge of a rounded box, and the way out.
      const px = x + 0.5 - width / 2
      const py = y + 0.5 - height / 2
      const qx = Math.abs(px) - width / 2 + CORNER
      const qy = Math.abs(py) - height / 2 + CORNER
      const inCorner = qx > 0 && qy > 0
      const inside = CORNER - (inCorner ? Math.hypot(qx, qy) : Math.max(qx, qy))
      const bend = Math.min(1, Math.max(0, 1 - inside / RIM)) ** 2
      const length = Math.hypot(qx, qy) || 1
      const outX = inCorner ? qx / length : qx > qy ? 1 : 0
      const outY = inCorner ? qy / length : qx > qy ? 0 : 1
      const at = (y * width + x) * 4
      picture.data[at] = 128 - Math.sign(px) * outX * bend * 127
      picture.data[at + 1] = 128 - Math.sign(py) * outY * bend * 127
      picture.data[at + 2] = 128
      picture.data[at + 3] = 255
    }
  }
  pen.putImageData(picture, 0, 0)
  return canvas.toDataURL()
}
