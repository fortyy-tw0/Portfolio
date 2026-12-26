import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { hay, hayPaint, pellet, pelletPaint } from './rabbitArt'
import type { Art, Paint } from './rabbitArt'
import { startGame } from './rabbitGame'
import type { Stage } from './rabbitGame'

const HOP_KEYS = [' ', 'ArrowUp', 'w', 'W', 'Enter']
const SCROLL_KEYS = ['ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']

function readBest() {
  try {
    return Number(localStorage.getItem('best')) || 0
  } catch {
    return 0
  }
}

// True once the page is scrolled all the way down, until it is scrolled well away again.
function useAtEnd() {
  const [atEnd, setAtEnd] = useState(false)

  useEffect(() => {
    function update() {
      const below = document.documentElement.scrollHeight - innerHeight - scrollY
      setAtEnd((before) => scrollY > 0 && below < (before ? 80 : 6))
    }
    update()
    addEventListener('scroll', update, { passive: true })
    addEventListener('resize', update)
    return () => {
      removeEventListener('scroll', update)
      removeEventListener('resize', update)
    }
  }, [])

  return atEnd
}

function Picture({ art, paint }: { art: Art; paint: Paint }) {
  return (
    <svg viewBox={`0 0 ${art[0].length} ${art.length}`} width={art[0].length * 2} shapeRendering="crispEdges" aria-hidden="true">
      {art.flatMap((row, y) =>
        [...row].map((pixel, x) =>
          pixel === '.' ? null : <rect key={`${x} ${y}`} fill={paint[pixel]} x={x} y={y} width="1" height="1" />,
        ),
      )}
    </svg>
  )
}

function Game({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const field = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const game = useRef<ReturnType<typeof startGame>>(null)
  const [stage, setStage] = useState<Stage>('ready')
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(readBest)

  useEffect(() => {
    const box = dialog.current!
    box.showModal()
    // Away from the close button, so the space bar hops right away.
    field.current!.focus()
    let points = 0
    const running = startGame(
      canvas.current!,
      (next) => {
        setStage(next)
        if (next !== 'over') return
        const record = Math.max(points, readBest())
        setBest(record)
        try {
          localStorage.setItem('best', String(record))
        } catch {
          // Storage can be blocked. The best score then lasts for one round.
        }
      },
      (next) => setScore((points = next)),
    )
    game.current = running
    // The page behind stays where it is.
    const hold = (event: Event) => event.preventDefault()
    box.addEventListener('wheel', hold, { passive: false })
    return () => {
      box.removeEventListener('wheel', hold)
      running.stop()
      box.close()
    }
  }, [])

  function onKeyDown(event: KeyboardEvent) {
    if (event.target instanceof HTMLButtonElement) return
    if (SCROLL_KEYS.includes(event.key)) event.preventDefault()
    if (!HOP_KEYS.includes(event.key)) return
    event.preventDefault()
    if (!event.repeat) game.current?.hop()
  }

  return (
    <dialog className="game" ref={dialog} aria-label="Rabbit minigame" onCancel={onClose} onKeyDown={onKeyDown}>
      <div className="game-top">
        <p>
          <strong>{score}</strong>
          <span className="soft">Best {best}</span>
        </p>
        <button type="button" className="game-close" onClick={onClose}>
          Close
        </button>
      </div>
      <div
        className="game-field"
        ref={field}
        tabIndex={0}
        role="group"
        aria-label="Press space to hop"
        onPointerDown={(event) => event.button === 0 && game.current?.hop()}
      >
        <canvas ref={canvas} aria-hidden="true" />
        {stage !== 'playing' && (
          <div className="game-note" data-stage={stage} role="status">
            {stage === 'ready' ? (
              <>
                <p>Tap or press space to hop.</p>
                <p className="soft">Eat the food. Mind the carrots.</p>
                <ul>
                  <li>
                    <Picture art={pellet} paint={pelletPaint} /> Pellet +1
                  </li>
                  <li>
                    <Picture art={hay} paint={hayPaint} /> Hay +3
                  </li>
                </ul>
              </>
            ) : (
              <>
                <h2>Game over</h2>
                <p>
                  {score} {score === 1 ? 'point' : 'points'}
                  {score > 0 && score === best && ', your best yet'}
                </p>
                <p className="soft">Tap or press space to play again.</p>
              </>
            )}
          </div>
        )}
      </div>
    </dialog>
  )
}

// The button waits at the very end of the page.
export default function Minigame() {
  const atEnd = useAtEnd()
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const played = useRef(false)

  // Closing the game leads back to its button.
  useEffect(() => {
    if (open) played.current = true
    else if (played.current) button.current!.focus({ preventScroll: true })
  }, [open])

  return (
    <>
      <button
        type="button"
        className="more play"
        ref={button}
        data-ready={atEnd || undefined}
        onClick={() => setOpen(true)}
      >
        <span>
          <svg viewBox="0 0 8 8" width="16" height="16" shapeRendering="crispEdges" aria-hidden="true">
            <path d="M1 0h2v1h1v1h1v1h1v2H5v1H4v1H3v1H1z" fill="currentColor" />
          </svg>
        </span>
        Play minigame
      </button>
      {open && <Game onClose={() => setOpen(false)} />}
    </>
  )
}
