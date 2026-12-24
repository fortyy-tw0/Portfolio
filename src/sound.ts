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

// Rises for light mode and falls for dark mode, in step with the pixel wave.
const steps = [262, 330, 392, 523, 659, 784, 1047]
export const playTheme = (next: 'light' | 'dark') =>
  play((next === 'light' ? steps : steps.toReversed()).map((pitch, i) => [pitch, i * 0.075, 0.1]))

const BUTTONS = 'button:not(.theme), nav a, .more, .action, .card:not([data-place="front"])'

export function listenForPresses() {
  function onClick(event: MouseEvent) {
    const pressed = (event.target as Element).closest(BUTTONS)
    if (pressed) play(pressed.matches('[aria-label="Back"], [data-place="left"]') ? back : press)
  }
  // Capture runs this before a card moves to its new place.
  document.addEventListener('click', onClick, true)
  return () => document.removeEventListener('click', onClick, true)
}
