import { ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { clampCrop, type Crop } from '../lib/image'

/** Zoom máximo: o recorte pode ir até 1/4 do lado menor da imagem. */
const MAX_ZOOM = 4

/**
 * Recorte de uma foto quadrada (foto de perfil): arrastar para mover, beliscar, roda do rato ou
 * a barra para aproximar. No teclado: setas movem, + e − aproximam. O círculo mostra o que fica
 * visível no avatar; o quadrado inteiro é o que se grava.
 */
export function ImageCropper({
  src,
  width,
  height,
  crop,
  onChange,
}: {
  /** URL da imagem original (object URL). */
  src: string
  width: number
  height: number
  crop: Crop
  onChange: (c: Crop) => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const [view, setView] = useState(260)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const zoomId = useId()
  const helpId = useId()

  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setView(el.clientWidth || 260))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const minSide = Math.min(width, height)
  const zoom = minSide / crop.side
  const k = view / crop.side // píxeis do ecrã por píxel da imagem

  const set = (c: Crop) => onChange(clampCrop(c, width, height, minSide / MAX_ZOOM))
  /** Novo lado, mantendo o centro do recorte no mesmo ponto da imagem. */
  const zoomTo = (z: number) => {
    const side = minSide / Math.min(Math.max(z, 1), MAX_ZOOM)
    const cx = crop.x + crop.side / 2
    const cy = crop.y + crop.side / 2
    set({ side, x: cx - side / 2, y: cy - side / 2 })
  }
  const move = (dx: number, dy: number) => set({ ...crop, x: crop.x - dx / k, y: crop.y - dy / k })

  const distance = () => {
    const [a, b] = [...pointers.current.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const prev = pointers.current.get(e.pointerId)
    if (!prev) return
    if (pointers.current.size === 1) {
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
      move(e.clientX - prev.x, e.clientY - prev.y)
      return
    }
    // Dois dedos: aproxima ou afasta pela razão entre as distâncias.
    const before = distance()
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const after = distance()
    if (before > 0) zoomTo(zoom * (after / before))
  }
  function onPointerEnd(e: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId)
  }

  // A roda do rato aproxima (listener nativo para poder impedir o scroll do painel).
  const zoomRef = useRef(zoomTo)
  useEffect(() => {
    zoomRef.current = zoomTo
  })
  const zoomNow = useRef(zoom)
  useEffect(() => {
    zoomNow.current = zoom
  }, [zoom])
  useEffect(() => {
    const el = box.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      zoomRef.current(zoomNow.current * Math.exp(-e.deltaY * 0.002))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const step = e.shiftKey ? 40 : 10
    const keys: Record<string, () => void> = {
      ArrowLeft: () => move(step, 0),
      ArrowRight: () => move(-step, 0),
      ArrowUp: () => move(0, step),
      ArrowDown: () => move(0, -step),
      '+': () => zoomTo(zoom * 1.1),
      '=': () => zoomTo(zoom * 1.1),
      '-': () => zoomTo(zoom / 1.1),
    }
    const fn = keys[e.key]
    if (!fn) return
    e.preventDefault()
    fn()
  }

  return (
    <div>
      <div
        ref={box}
        role="group"
        aria-label="Recorte da foto"
        aria-describedby={helpId}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={onKey}
        className="relative mx-auto aspect-square w-full max-w-[280px] cursor-grab touch-none overflow-hidden rounded-lg bg-s3 select-none active:cursor-grabbing"
      >
        <img
          src={src}
          alt=""
          draggable={false}
          className="pointer-events-none absolute top-0 left-0 max-w-none origin-top-left"
          style={{
            width: width * k,
            height: height * k,
            transform: `translate(${-crop.x * k}px, ${-crop.y * k}px)`,
          }}
        />
        {/* Fora do círculo fica escurecido: é o que o avatar não mostra. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-white/85 shadow-[0_0_0_200px_var(--color-scrim)]"
        />
      </div>
      <p id={helpId} className="mt-2 text-center text-[12px] text-tx2">
        Arrasta para mover e aproxima com dois dedos ou com a barra.
      </p>
      <div className="mt-2 flex items-center gap-3">
        <button
          type="button"
          aria-label="Afastar"
          disabled={zoom <= 1}
          onClick={() => zoomTo(zoom / 1.25)}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-s1 text-tx2 disabled:opacity-40"
        >
          <ZoomOut size={18} aria-hidden />
        </button>
        <label htmlFor={zoomId} className="sr-only">
          Zoom
        </label>
        <input
          id={zoomId}
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={zoom}
          aria-valuetext={`${Math.round(zoom * 100)}%`}
          onChange={(e) => zoomTo(Number(e.target.value))}
          className="h-10 min-w-0 flex-1 accent-[var(--color-pri)]"
        />
        <button
          type="button"
          aria-label="Aproximar"
          disabled={zoom >= MAX_ZOOM}
          onClick={() => zoomTo(zoom * 1.25)}
          className="grid size-10 shrink-0 place-items-center rounded-full bg-s1 text-tx2 disabled:opacity-40"
        >
          <ZoomIn size={18} aria-hidden />
        </button>
      </div>
    </div>
  )
}
