// The parts that turn stacked snowballs into a snowman. All sizes are in cells.
type Round = { x: number; y: number; size: number }
type Colors = { coal: string; stick: string; carrot: string; red: string; deep: string; trim: string }

export const snowmanColors: Colors = {
  coal: '#17171a',
  stick: '#8a8a88',
  carrot: '#f0a030',
  red: '#9e2630',
  deep: '#80121e',
  trim: '#e0e2e6',
}

// The balls go from the ground up: two or three of them.
export function dressSnowman(pen: CanvasRenderingContext2D, balls: Round[]) {
  const head = balls[balls.length - 1]
  const chest = balls[balls.length - 2]
  const { coal, stick, carrot, red, deep, trim } = snowmanColors
  const dot = (x: number, y: number, color: string, wide = 1, tall = 1) => {
    pen.fillStyle = color
    pen.fillRect(Math.round(x), Math.round(y), wide, tall)
  }

  // Arms reach up and out, with a small fork at the end.
  const arm = Math.round(chest.size * 0.9) + 2
  for (const side of [-1, 1]) {
    for (let i = 0; i < arm; i++) {
      dot(chest.x + side * (chest.size - 1 + i), chest.y - 1 - Math.floor(i * 0.6), stick)
    }
    const hand = { x: chest.x + side * (chest.size - 2 + arm), y: chest.y - 1 - Math.floor((arm - 1) * 0.6) }
    dot(hand.x, hand.y - 1, stick)
    dot(hand.x + side, hand.y, stick)
  }

  // Buttons
  for (const body of balls.slice(0, -1)) {
    const gap = Math.max(2, Math.round(body.size * 0.45))
    dot(body.x, body.y - (body === chest ? 0 : gap), coal)
    dot(body.x, body.y + (body === chest ? gap : 0), coal)
  }

  // Scarf, wrapped where the head meets the body
  const neck = Math.round((head.y + head.size + chest.y - chest.size) / 2)
  const wrap = Math.max(2, Math.round(Math.min(head.size, chest.size) * 0.75))
  dot(head.x - wrap, neck - 1, red, wrap * 2 + 1, 2)
  dot(head.x + Math.round(wrap * 0.35), neck + 1, deep, 2, Math.max(2, Math.round(chest.size * 0.5)))

  // Face
  const eye = head.size > 5 ? 2 : 1
  const apart = Math.max(1, Math.round(head.size * 0.38))
  const look = head.y - Math.round(head.size * 0.25)
  dot(head.x - apart - (eye - 1), look, coal, eye, eye)
  dot(head.x + apart, look, coal, eye, eye)
  dot(head.x, look + eye, carrot, Math.max(2, Math.round(head.size * 0.7)))
  dot(head.x, look + eye + 1, carrot, Math.max(1, Math.round(head.size * 0.35)))

  // Santa hat, with the tip folded to the right
  const brim = Math.max(2, Math.round(head.size * 0.72))
  const top = Math.round(head.y - head.size)
  const tall = Math.max(3, Math.round(head.size * 0.9))
  for (let row = 0; row < tall; row++) {
    const half = brim * (1 - row / tall)
    const lean = Math.round((row / tall) * brim * 0.7)
    dot(head.x - half + lean, top - 1 - row, row < tall / 2 ? red : deep, Math.round(half * 2) + 1)
  }
  dot(head.x - brim, top, trim, brim * 2 + 1, 2)
  dot(head.x + Math.round(brim * 0.7), top - tall - 1, trim, 2, 2)
}
