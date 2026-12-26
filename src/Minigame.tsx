import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode, SubmitEvent } from 'react'
import Bend from './Bend'
import { canBend } from './glass'
import { endRound, keep, read, readName, startRound } from './leaderboard'
import type { Place } from './leaderboard'
import { isGoodName, LONGEST_NAME, tidyName } from './playerName'
import { hay, hayPaint, pellet, pelletPaint } from './rabbitArt'
import type { Art, Paint } from './rabbitArt'
import { startGame } from './rabbitGame'
import type { Stage } from './rabbitGame'

const HOP_KEYS = [' ', 'ArrowUp', 'w', 'W', 'Enter']
const SCROLL_KEYS = ['ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']

const readBest = () => Number(read('best')) || 0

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

// The panel over the game, made of the same glass as the project cards.
function Panel({ stage, role, children }: { stage: Stage; role?: string; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<[number, number]>()

  useEffect(() => {
    if (!canBend) return
    const box = panel.current!
    const sizes = new ResizeObserver(() => setSize([box.offsetWidth, box.offsetHeight]))
    sizes.observe(box)
    return () => sizes.disconnect()
  }, [])

  return (
    <>
      {size && <Bend id="bend-panel" size={size} />}
      <div className="game-note" ref={panel} data-stage={stage} data-bends={size ? '' : undefined} role={role}>
        {children}
      </div>
    </>
  )
}

// Asks for a name before the first round.
function NameForm({ name, onName }: { name: string; onName: (name: string) => void }) {
  const [problem, setProblem] = useState('')

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const typed = tidyName(String(new FormData(event.currentTarget).get('name')))
    if (isGoodName(typed)) onName(typed)
    else setProblem(typed ? 'Please pick another name.' : 'Type a name first.')
  }

  return (
    <form onSubmit={onSubmit}>
      <label htmlFor="player-name">What’s your name?</label>
      <div>
        <input
          id="player-name"
          name="name"
          defaultValue={name}
          maxLength={LONGEST_NAME}
          autoComplete="nickname"
          autoCapitalize="words"
          spellCheck={false}
          enterKeyHint="go"
          aria-describedby="name-hint"
          autoFocus
        />
        <button type="submit">Next</button>
      </div>
      <p className="soft" id="name-hint" role={problem ? 'alert' : undefined}>
        {problem || 'Others see it on the leaderboard.'}
      </p>
    </form>
  )
}

function Leaderboard({ board }: { board: Place[] | 'loading' | 'missing' }) {
  if (board === 'missing') return <p className="soft">The leaderboard could not load.</p>
  if (board === 'loading') return <p className="soft">Loading the leaderboard…</p>
  if (!board.length) return <p className="soft">No scores yet. Be the first!</p>
  return (
    <ol className="board" aria-label="Leaderboard">
      {board.map(({ place, name, score, you }) => (
        <li key={place} data-you={you || undefined}>
          <span>{place}</span>
          <span>
            {name}
            {you && ' (you)'}
          </span>
          <span>{score}</span>
        </li>
      ))}
    </ol>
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
  const [name, setName] = useState(readName)
  const [naming, setNaming] = useState(!name)
  const [board, setBoard] = useState<Place[] | 'loading' | 'missing'>('loading')

  useEffect(() => {
    const box = dialog.current!
    box.showModal()
    let points = 0
    let round = Promise.resolve('')
    let rounds = 0
    const running = startGame(
      canvas.current!,
      (next) => {
        setStage(next)
        if (next === 'playing') {
          rounds++
          round = startRound()
        }
        if (next !== 'over') return
        const record = Math.max(points, readBest())
        setBest(record)
        keep('best', String(record))
        // The score is saved in the background. A late answer never shows in a newer round.
        const ended = rounds
        const show = (answer: Place[] | 'missing') => ended === rounds && setBoard(answer)
        setBoard('loading')
        endRound(round, readName(), points).then(show, () => show('missing'))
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

  // The name comes first. After that the space bar hops right away.
  useEffect(() => {
    if (naming) dialog.current!.querySelector('input')!.focus()
    else field.current!.focus()
  }, [naming])

  function saveName(next: string) {
    keep('player-name', next)
    setName(next)
    setNaming(false)
  }

  function hop() {
    if (!naming) game.current?.hop()
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.target instanceof HTMLButtonElement || event.target instanceof HTMLInputElement) return
    if (SCROLL_KEYS.includes(event.key)) event.preventDefault()
    if (!HOP_KEYS.includes(event.key)) return
    event.preventDefault()
    if (!event.repeat) hop()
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
        onPointerDown={(event) => event.button === 0 && hop()}
      >
        <canvas ref={canvas} aria-hidden="true" />
        {stage !== 'playing' && (
          <Panel stage={stage} role={naming ? undefined : 'status'}>
            {naming ? (
              <NameForm name={name} onName={saveName} />
            ) : stage === 'ready' ? (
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
                <p className="soft">
                  Playing as {name}.{' '}
                  <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={() => setNaming(true)}>
                    Change
                  </button>
                </p>
              </>
            ) : (
              <>
                <h2>Game over</h2>
                <p>
                  {score} {score === 1 ? 'point' : 'points'}
                  {score > 0 && score === best && ', your best yet'}
                </p>
                <Leaderboard board={board} />
                <p className="soft">Tap or press space to retry.</p>
              </>
            )}
          </Panel>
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
  // After a click or a tap, the button gets its focus back without the outline.
  const [quiet, setQuiet] = useState(false)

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
        data-quiet={quiet || undefined}
        onClick={(event) => {
          setQuiet(event.detail > 0) // A key press counts as no clicks.
          setOpen(true)
        }}
        onBlur={() => open || setQuiet(false)}
      >
        Play minigame
      </button>
      {open && <Game onClose={() => setOpen(false)} />}
    </>
  )
}
