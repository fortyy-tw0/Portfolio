// Short 8-bit sounds, made in the browser. There are no audio files to load.
type Note = [pitch: number, start: number, length: number]

const VOLUME = 0.045

let audio: AudioContext | undefined

function play(notes: Note[]) {
  try {
    audio ??= new AudioContext()
    void audio.resume()
    for (const [pitch, start, length] of notes) {
      const from = audio.currentTime + start
      const tone = audio.createOscillator()
      const gain = audio.createGain()
      tone.type = 'square'
      tone.frequency.value = pitch
      gain.gain.setValueAtTime(VOLUME, from)
      gain.gain.exponentialRampToValueAtTime(0.0001, from + length)
      tone.connect(gain).connect(audio.destination)
      tone.start(from)
      tone.stop(from + length)
    }
  } catch {
    // No sound support. The buttons still work.
  }
}

const press: Note[] = [
  [660, 0, 0.05],
  [990, 0.045, 0.08],
]
const back: Note[] = [
  [880, 0, 0.05],
  [587, 0.045, 0.08],
]

// Crunchy noise that fades out. Each random value is held for a few samples.
function playNoise(seconds: number, hold: number, volume: number) {
  if (!audio) return
  const length = Math.floor(audio.sampleRate * seconds)
  const buffer = audio.createBuffer(1, length, audio.sampleRate)
  const wave = buffer.getChannelData(0)
  let value = 0
  for (let i = 0; i < length; i++) {
    if (i % hold === 0) value = Math.random() < 0.5 ? -1 : 1
    wave[i] = value * (1 - i / length) ** 2
  }
  const noise = audio.createBufferSource()
  const gain = audio.createGain()
  noise.buffer = buffer
  gain.gain.value = volume
  noise.connect(gain).connect(audio.destination)
  noise.start()
}

// A falling tone with a burst of noise, like losing a heart in an old game.
export function playHurt() {
  play([
    [494, 0, 0.06],
    [370, 0.05, 0.06],
    [247, 0.1, 0.07],
    [165, 0.16, 0.09],
    [98, 0.24, 0.16],
  ])
  playNoise(0.22, 14, VOLUME * 1.2)
}

// Snow is soft, so these are quiet crunches without a tone.
export function playScoop() {
  play([])
  playNoise(0.09, 5, VOLUME * 0.5)
}

export function playSplat(size: number) {
  play([])
  playNoise(0.12 + size * 0.14, 9, VOLUME * (0.4 + size * 0.7))
}

// Two happy notes for a new snowman, one more when it gets its third ball.
export function playSnowman(balls: number) {
  play([
    [784, 0.05, 0.08],
    [1047, 0.13, balls > 2 ? 0.08 : 0.16],
    ...(balls > 2 ? [[1319, 0.21, 0.2] satisfies Note] : []),
  ])
}

// A snowman falling apart: a big crunch and a short tumble.
export function playCrash() {
  play([
    [392, 0, 0.07],
    [294, 0.07, 0.07],
    [196, 0.14, 0.08],
    [131, 0.22, 0.16],
  ])
  playNoise(0.45, 16, VOLUME * 1.3)
}

// The minigame: a hop, a pellet, and a bite of hay.
export const playHop = () =>
  play([
    [330, 0, 0.04],
    [440, 0.03, 0.05],
  ])

export const playPellet = () =>
  play([
    [988, 0, 0.05],
    [1319, 0.05, 0.1],
  ])

export function playCrunch() {
  play([
    [784, 0, 0.05],
    [988, 0.05, 0.05],
    [1319, 0.1, 0.05],
    [1568, 0.15, 0.12],
  ])
  playNoise(0.1, 6, VOLUME * 0.6)
}

// A slow tumble down the scale while the portrait crumbles.
export function playDefeat() {
  play([
    [523, 0, 0.14],
    [494, 0.14, 0.14],
    [466, 0.28, 0.14],
    [440, 0.42, 0.2],
    [330, 0.64, 0.14],
    [262, 0.78, 0.14],
    [196, 0.92, 0.4],
  ])
  playNoise(1.1, 34, VOLUME * 0.7)
}

// One rising note for each block of health, then a bright finish.
export function playRespawn() {
  play([
    [262, 0, 0.1],
    [330, 0.24, 0.1],
    [392, 0.48, 0.1],
    [523, 0.72, 0.1],
    [659, 0.96, 0.1],
    [784, 1.2, 0.08],
    [1047, 1.28, 0.3],
  ])
}

// Rises for light mode and falls for dark mode, in step with the pixel wave.
const steps = [262, 330, 392, 523, 659, 784, 1047]
export const playTheme = (next: 'light' | 'dark') =>
  play((next === 'light' ? steps : steps.toReversed()).map((pitch, i) => [pitch, i * 0.075, 0.1]))

// The chorus of "Jingle Bells" (James Lord Pierpont, 1857), one half per press.
const [C, D, E, F, G] = [523, 587, 659, 698, 784]
const jingles: [pitch: number, beats: number][][] = [
  [[E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 3]],
  [
    [F, 1], [F, 1], [F, 1.5], [F, 0.5], [F, 1], [E, 1], [E, 1], [E, 0.5], [E, 0.5],
    [E, 1], [D, 1], [D, 1], [E, 1], [D, 2], [G, 2],
  ],
]
const BEAT = 0.17
let nextJingle = 0
let busyUntil = 0

export function playJingle() {
  if (performance.now() < busyUntil) return
  let beat = 0
  const notes = jingles[nextJingle].map(([pitch, beats]): Note => {
    const note: Note = [pitch * 2, beat * BEAT, Math.min(beats, 2) * BEAT * 0.95]
    beat += beats
    return note
  })
  play(notes)
  nextJingle = (nextJingle + 1) % jingles.length
  busyUntil = performance.now() + beat * BEAT * 1000
}

const BUTTONS = 'button:not(.theme, .parol, .face), .action, .card:not([data-place="front"])'

export function listenForPresses() {
  function onClick(event: MouseEvent) {
    const pressed = (event.target as Element).closest(BUTTONS)
    if (pressed) play(pressed.matches('[aria-label="Back"], [data-place="left"]') ? back : press)
  }
  // Capture runs this before a card moves to its new place.
  document.addEventListener('click', onClick, true)
  return () => document.removeEventListener('click', onClick, true)
}
