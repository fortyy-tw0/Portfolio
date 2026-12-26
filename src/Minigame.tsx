import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode, SubmitEvent } from 'react'
import Bend from './Bend'
import { canBend } from './glass'
import { endRound, isFree, keep, NameTaken, read, readName, startRound } from './leaderboard'
import type { Place } from './leaderboard'
import { underlined } from './looks'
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
      <div
        className={`pointer-events-none absolute w-max max-w-[calc(100%-12px)] glass-rim rounded-[20px] bg-glass-panel bg-[radial-gradient(260px_circle_at_18%_0%,rgb(255_255_255/var(--shine)),transparent)] px-4.5 text-center shadow-(--glass-shadow) solid:bg-page solid:bg-none solid:[backdrop-filter:none] ${stage === 'over' ? 'top-(--middle) -translate-y-1/2 py-4.5 short:py-2' : 'top-7 pt-3.5 pb-4 phone:top-21'} ${size ? '[backdrop-filter:blur(5px)_url(#bend-panel)]' : 'backdrop-blur-[7px]'}`}
        ref={panel}
        role={role}
      >
        {children}
      </div>
    </>
  )
}

// On the glass the bright scenery shines through, so the quiet text is stronger there.
const soft = 'text-soft-on-glass'

const box = 'min-h-11 rounded-[10px] border border-glass-line'

const TAKEN = 'That name is taken. Try another.'

// Asks for a name before the first round, and again if another player has it.
function NameForm({ name, taken, onName }: { name: string; taken: boolean; onName: (name: string) => void }) {
  const [problem, setProblem] = useState(taken ? TAKEN : '')
  const [checking, setChecking] = useState(false)

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const typed = tidyName(String(new FormData(event.currentTarget).get('name')))
    if (checking) return
    if (!isGoodName(typed)) {
      setProblem(typed ? 'Please pick another name.' : 'Type a name first.')
      return
    }
    setChecking(true)
    const free = await isFree(typed)
    setChecking(false)
    if (free) onName(typed)
    else setProblem(TAKEN)
  }

  return (
    <form className="pointer-events-auto grid w-57.5 cursor-auto grid-cols-1 gap-2" onSubmit={onSubmit}>
      <label htmlFor="player-name">What’s your name?</label>
      <div className="flex gap-2">
        <input
          className={`${box} min-w-0 flex-1 bg-glass-button px-3 select-text focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-ink`}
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
        <button type="submit" className={`${box} cursor-pointer bg-ink px-4 font-medium text-page`}>
          Next
        </button>
      </div>
      <p className={`text-balance ${soft}`} id="name-hint" role={problem ? 'alert' : undefined}>
        {checking ? 'Checking the name…' : problem || 'Others see it on the leaderboard.'}
      </p>
    </form>
  )
}

function Leaderboard({ board }: { board: Place[] | 'loading' | 'missing' }) {
  if (board === 'missing') return <p className={soft}>The leaderboard could not load.</p>
  if (board === 'loading') return <p className={soft}>Loading the leaderboard…</p>
  if (!board.length) return <p className={soft}>No scores yet. Be the first!</p>
  return (
    <ol
      className="mx-auto my-2 w-57.5 border-y border-glass-line py-1.5 short:my-1 short:py-0.5"
      aria-label="Leaderboard"
    >
      {board.map(({ place, name, score, you }) => (
        // On a phone held sideways, only the first three places and the player's own show.
        <li
          key={place}
          className={`grid grid-cols-[28px_minmax(0,1fr)_auto] gap-1 text-left tabular-nums ${you ? 'font-medium' : `${soft} short:nth-[n+4]:hidden`}`}
        >
          <span>{place}</span>
          <span className="truncate">
            {name}
            {you && ' (you)'}
          </span>
          <span>{score}</span>
        </li>
      ))}
    </ol>
  )
}

const food = 'flex items-center gap-2'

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
  const [taken, setTaken] = useState(false)
  const sendAgain = useRef<() => void>(null) // For a score whose name was taken.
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
        function send() {
          setBoard('loading')
          endRound(round, readName(), points).then(show, (error) => {
            if (!(error instanceof NameTaken)) return show('missing')
            if (ended !== rounds) return
            sendAgain.current = send
            setTaken(true)
            setNaming(true)
          })
        }
        send()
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
    setTaken(false)
    sendAgain.current?.()
    sendAgain.current = null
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
    // On a phone the game takes the whole screen, and the score sits on the land at the top.
    <dialog
      className="m-auto h-[min(620px,100dvh-32px)] max-h-none w-[min(810px,100vw-48px)] max-w-none touch-none flex-col justify-center gap-3 overflow-hidden bg-transparent text-ink select-none [-webkit-touch-callout:none] backdrop:bg-page/92 open:flex phone:m-0 phone:h-dvh phone:w-full phone:backdrop:bg-page phone:open:block"
      ref={dialog}
      aria-label="Rabbit minigame"
      onCancel={onClose}
      onKeyDown={onKeyDown}
    >
      <div className="flex items-center justify-between phone:pointer-events-none phone:absolute phone:inset-x-0 phone:top-0 phone:z-1 phone:px-4 phone:py-1 phone:text-white">
        <p className="flex items-baseline gap-3">
          <strong className="text-heading font-medium tabular-nums">{score}</strong>
          <span className="text-soft phone:text-inherit">Best {best}</span>
        </p>
        <button
          type="button"
          className="min-h-11 cursor-pointer rounded-[10px] border border-line px-4.5 phone:pointer-events-auto phone:border-white/60"
          onClick={onClose}
        >
          Close
        </button>
      </div>
      <div
        // As tall as the game at most, so the score sits right above it.
        className="relative flex min-h-0 flex-[0_1_540px] cursor-pointer items-start justify-center outline-none phone:h-full phone:overflow-hidden"
        ref={field}
        tabIndex={0}
        role="group"
        aria-label="Press space to hop"
        onPointerDown={(event) => event.button === 0 && hop()}
      >
        <canvas
          className="flex-none outline -outline-offset-1 outline-line [image-rendering:pixelated] phone:outline-none"
          ref={canvas}
          aria-hidden="true"
        />
        {stage !== 'playing' && (
          <Panel stage={stage} role={naming ? undefined : 'status'}>
            {naming ? (
              <NameForm name={name} taken={taken} onName={saveName} />
            ) : stage === 'ready' ? (
              <>
                <p>Tap or press space to hop.</p>
                <p className={soft}>Eat the food. Mind the carrots.</p>
                <ul className="mt-1.5 flex justify-center gap-6">
                  <li className={food}>
                    <Picture art={pellet} paint={pelletPaint} /> Pellet +1
                  </li>
                  <li className={food}>
                    <Picture art={hay} paint={hayPaint} /> Hay +3
                  </li>
                </ul>
                <p className={soft}>
                  Playing as {name}.{' '}
                  <button
                    type="button"
                    className={`pointer-events-auto cursor-pointer py-1 text-ink ${underlined}`}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={() => setNaming(true)}
                  >
                    Change
                  </button>
                </p>
              </>
            ) : (
              <>
                <h2 className="text-heading leading-[1.2] font-medium tracking-[-0.02em]">Game over</h2>
                <p>
                  {score} {score === 1 ? 'point' : 'points'}
                  {score > 0 && score === best && ', your best yet'}
                </p>
                <Leaderboard board={board} />
                <p className={soft}>Tap or press space to retry.</p>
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
        className={`min-h-12 w-fit cursor-pointer font-medium max-md:mx-auto motion-safe:[transition:opacity_0.4s,translate_0.5s_cubic-bezier(0.2,0.8,0.2,1),visibility_0.4s] ${underlined} ${atEnd ? '' : 'invisible opacity-0 motion-safe:translate-y-4'} ${quiet ? 'outline-none' : ''}`}
        ref={button}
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
