// Registo rápido de saquetas (Fase 2): funções puras, sem Firebase, testadas em pack.test.ts.
import { cmpN, type Album, type Counts, type Sticker } from './album'

/** Índice de uma caderneta para procurar cromos pelo que se escreve no teclado. */
export interface PackIndex {
  byKey: Map<string, Sticker>
  /** Prefixos de letras usados nos números (ex.: "E" de E1–E54), para teclas extra. */
  prefixes: string[]
  /** Gama válida para mostrar no aviso de número inválido. */
  rangeLabel: string
}

/** Normaliza o que se escreveu: maiúsculas e sem espaços nem pontuação solta. */
export function normKey(s: string) {
  return s.toUpperCase().replace(/[\s#]+/g, '')
}

export function buildIndex(album: Pick<Album, 'stickers'>): PackIndex {
  const byKey = new Map<string, Sticker>()
  const prefixes = new Set<string>()
  for (const s of album.stickers) {
    byKey.set(normKey(s.n), s)
    const m = s.n.toUpperCase().match(/^([A-Z]+)\d/)
    if (m) prefixes.add(m[1])
  }
  return { byKey, prefixes: [...prefixes].sort(), rangeLabel: rangeText(album.stickers) }
}

/** "1 a 538, mais E1–E54" a partir dos números da caderneta. */
export function rangeText(stickers: Sticker[]) {
  const plain: number[] = []
  const byPrefix = new Map<string, number[]>()
  const other: string[] = []
  for (const s of stickers) {
    const n = s.n.toUpperCase()
    if (/^\d+$/.test(n)) plain.push(Number(n))
    else {
      const m = n.match(/^([A-Z]+)(\d+)$/)
      if (m) {
        const list = byPrefix.get(m[1]) ?? []
        list.push(Number(m[2]))
        byPrefix.set(m[1], list)
      } else other.push(s.n)
    }
  }
  const parts: string[] = []
  if (plain.length) {
    const min = Math.min(...plain)
    const max = Math.max(...plain)
    parts.push(min === max ? `${min}` : `${min} a ${max}`)
  }
  for (const [p, list] of [...byPrefix].sort(([a], [b]) => a.localeCompare(b))) {
    const min = Math.min(...list)
    const max = Math.max(...list)
    parts.push(min === max ? `${p}${min}` : `${p}${min}–${p}${max}`)
  }
  if (other.length)
    parts.push(other.sort(cmpN).slice(0, 3).join(', ') + (other.length > 3 ? '…' : ''))
  if (parts.length === 0) return 'sem cromos'
  if (parts.length === 1) return parts[0]
  return `${parts[0]}, mais ${parts.slice(1).join(', ')}`
}

export type Lookup =
  | { state: 'empty' }
  | { state: 'exact'; sticker: Sticker }
  /** Ainda pode vir a ser um número válido (ex.: "E" ou "5" numa caderneta com 538). */
  | { state: 'partial' }
  | { state: 'invalid' }

export function lookup(input: string, index: PackIndex): Lookup {
  const key = normKey(input)
  if (!key) return { state: 'empty' }
  const exact = index.byKey.get(key) ?? index.byKey.get(key.replace(/^0+(?=\d)/, ''))
  if (exact) return { state: 'exact', sticker: exact }
  for (const k of index.byKey.keys()) if (k.startsWith(key)) return { state: 'partial' }
  return { state: 'invalid' }
}

export type EntryKind = 'new' | 'dup'

export interface Classified {
  sticker: Sticker
  kind: EntryKind
  /** Quantos exemplares fico a ter depois deste cromo. */
  after: number
  special: boolean
  rare: boolean
}

/** Classifica cada cromo da saqueta (Novo / Repetido +n), contando os anteriores da mesma saqueta. */
export function classifyPack(
  stickers: Sticker[],
  counts: Counts,
  /** Ids dos tipos que contam como especiais (specialTypeIds). */
  specialTypes: Set<string> = new Set(),
): Classified[] {
  const seen = new Map<string, number>()
  return stickers.map((sticker) => {
    const before = (counts[sticker.n] ?? 0) + (seen.get(sticker.n) ?? 0)
    seen.set(sticker.n, (seen.get(sticker.n) ?? 0) + 1)
    return {
      sticker,
      kind: before > 0 ? 'dup' : 'new',
      after: before + 1,
      special: specialTypes.has(sticker.type),
      rare: sticker.rarity > 0,
    }
  })
}

export interface PackSummary {
  /** Novos normais (os especiais novos contam à parte). */
  new: number
  dup: number
  /** Especiais novos. */
  special: number
}

export function summarize(items: Classified[]): PackSummary {
  const s: PackSummary = { new: 0, dup: 0, special: 0 }
  for (const it of items) {
    if (it.kind === 'dup') s.dup++
    else if (it.special) s.special++
    else s.new++
  }
  return s
}

export function summaryText(s: PackSummary) {
  const parts: string[] = []
  if (s.new) parts.push(`${s.new} ${s.new === 1 ? 'novo' : 'novos'}`)
  if (s.dup) parts.push(`${s.dup} ${s.dup === 1 ? 'repetido' : 'repetidos'}`)
  if (s.special) parts.push(`${s.special} ${s.special === 1 ? 'especial' : 'especiais'}`)
  return parts.join(' · ') || 'Sem cromos'
}

/** Quantas vezes aparece cada número (para um só increment por número). */
export function tally(numbers: string[]) {
  const t = new Map<string, number>()
  for (const n of numbers) t.set(n, (t.get(n) ?? 0) + 1)
  return t
}

/** Contagens depois de desfazer uma saqueta. Nunca descem abaixo de 0 (o cromo pode ter sido mexido à mão). */
export function countsAfterUndo(numbers: string[], counts: Counts) {
  const out: Record<string, number> = {}
  for (const [n, k] of tally(numbers)) out[n] = Math.max(0, (counts[n] ?? 0) - k)
  return out
}

// ---------------------------------------------------------------------------
// Ditado por voz: "cento e doze, duzentos e quatro, E 12" → ["112", "204", "E12"]
// ---------------------------------------------------------------------------

const UNITS: Record<string, number> = {
  zero: 0,
  um: 1,
  uma: 1,
  dois: 2,
  duas: 2,
  tres: 3,
  quatro: 4,
  cinco: 5,
  seis: 6,
  sete: 7,
  oito: 8,
  nove: 9,
  dez: 10,
  onze: 11,
  doze: 12,
  treze: 13,
  catorze: 14,
  quatorze: 14,
  quinze: 15,
  dezasseis: 16,
  dezesseis: 16,
  dezassete: 17,
  dezessete: 17,
  dezoito: 18,
  dezanove: 19,
  dezenove: 19,
  vinte: 20,
  trinta: 30,
  quarenta: 40,
  cinquenta: 50,
  sessenta: 60,
  setenta: 70,
  oitenta: 80,
  noventa: 90,
  cem: 100,
  cento: 100,
  duzentos: 200,
  duzentas: 200,
  trezentos: 300,
  trezentas: 300,
  quatrocentos: 400,
  quatrocentas: 400,
  quinhentos: 500,
  quinhentas: 500,
  seiscentos: 600,
  seiscentas: 600,
  setecentos: 700,
  setecentas: 700,
  oitocentos: 800,
  oitocentas: 800,
  novecentos: 900,
  novecentas: 900,
  mil: 1000,
}

/** Letras ditas em voz alta que podem ser prefixos (ex.: "é" → E). */
const LETTER_NAMES: Record<string, string> = {
  a: 'A',
  be: 'B',
  ce: 'C',
  de: 'D',
  e: 'E',
  efe: 'F',
  ge: 'G',
  aga: 'H',
  i: 'I',
  jota: 'J',
  ele: 'L',
  eme: 'M',
  o: 'O',
  pe: 'P',
  erre: 'R',
  esse: 'S',
  te: 'T',
  u: 'U',
  ve: 'V',
  xis: 'X',
}

/**
 * Converte o texto do ditado em números de cromos. Os browsers costumam devolver algarismos
 * ("112 204"), mas também se aceitam números por extenso em português.
 */
export function parseSpoken(text: string, prefixes: string[] = []): string[] {
  const words = text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)

  const known = new Set(prefixes.map((p) => p.toUpperCase()))
  const out: string[] = []
  let prefix = ''
  let acc: number | null = null
  const flush = () => {
    if (acc !== null) out.push(prefix + String(acc))
    acc = null
    prefix = ''
  }

  // Depois de um número, um "e" solto é conjunção ("112 e 45"), não a letra E.
  let afterNumber = false
  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    if (/^\d+$/.test(w)) {
      flush()
      out.push(String(Number(w)))
      afterNumber = true
      continue
    }
    const glued = w.match(/^([a-z]+)(\d+)$/)
    if (glued) {
      flush()
      const letter = glued[1].toUpperCase()
      out.push((known.has(letter) ? letter : '') + String(Number(glued[2])))
      afterNumber = true
      continue
    }
    if (w in UNITS) {
      const v = UNITS[w]
      if (acc === null) acc = v
      else if (w === 'mil') acc = (acc || 1) * 1000
      else if (lastDigitsFree(acc, v)) acc += v
      else {
        flush()
        acc = v
      }
      afterNumber = true
      continue
    }
    const wasAfterNumber = afterNumber
    afterNumber = false
    if (w === 'e' && wasAfterNumber) continue
    const letter = LETTER_NAMES[w] ?? (w.length <= 2 ? w.toUpperCase() : '')
    if (letter && known.has(letter)) {
      flush()
      prefix = letter
      // O prefixo cola-se ao número seguinte, por extenso ou em algarismos.
      const next = words[i + 1]
      if (next && /^\d+$/.test(next)) {
        out.push(letter + String(Number(next)))
        prefix = ''
        afterNumber = true
        i++
      }
      continue
    }
    flush()
  }
  flush()
  return out
}

/** A mesma leitura com os algarismos separados juntos ("1 2 3" → "123"). */
export function joinDigits(text: string) {
  return text.replace(/(\d)[^\p{L}\d]+(?=\d)/gu, '$1')
}

/**
 * Entre as leituras do ditado (a mais provável primeiro), escolhe a primeira em que todos os
 * números existem nesta caderneta. Alguns telemóveis escrevem "123" como "1 2 3": cada leitura
 * conta também com os algarismos juntos, a seguir à original. Se nenhuma servir, fica a primeira.
 */
export function pickSpoken(alternatives: string[], index: PackIndex) {
  const texts = [...new Set(alternatives.flatMap((t) => [t, joinDigits(t)]))]
  const read = texts.map((text) => ({ text, numbers: parseSpoken(text, index.prefixes) }))
  return (
    read.find(
      (r) => r.numbers.length && r.numbers.every((n) => lookup(n, index).state === 'exact'),
    ) ??
    read[0] ?? { text: '', numbers: [] }
  )
}

/** "cento" + "doze" junta-se (112); "doze" + "cinco" já são dois números. */
function lastDigitsFree(acc: number, v: number) {
  if (v >= 100) return acc >= 1000 && acc % 1000 === 0
  if (v >= 10) return acc >= 100 && acc % 100 === 0
  return v > 0 && acc >= 20 && acc % 10 === 0 && acc % 100 !== 10
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

/** "Hoje, 18:42", "Ontem, 10:05" ou "12 dez, 10:05". */
export function packWhen(d: Date, now = new Date()) {
  const pad = (x: number) => String(x).padStart(2, '0')
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diff = Math.round((day(now) - day(d)) / 86_400_000)
  if (diff === 0) return `Hoje, ${time}`
  if (diff === 1) return `Ontem, ${time}`
  const year = d.getFullYear() !== now.getFullYear() ? ` ${d.getFullYear()}` : ''
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${year}, ${time}`
}
