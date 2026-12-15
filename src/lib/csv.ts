import {
  defaultTypeId,
  norm,
  SECTION_COLORS,
  slugify,
  type AlbumData,
  type Section,
  type Sticker,
  type StickerType,
} from './album'

// Importação de cromos por CSV: numero;nome;posicao;secao;tipo;raridade
// Tudo é validado no browser antes de escrever na caderneta.

export const CSV_HEADER = 'numero;nome;posicao;secao;tipo;raridade'

export const CSV_TEMPLATE = `${CSV_HEADER}
1;Emblema;;SCB;emblema;0
2;Nome do Jogador;GR;SCB;;0
3;Outro Jogador;DC;SCB;;0
U1;Reforço de janeiro;MC;SCB;atualizacao;0
341;Jogador Megacraque;AV;SCB;megacraques;1
`

export interface CsvProblem {
  line: number
  cells: string[]
  level: 'error' | 'warning'
  message: string
}

export interface CsvResult {
  separator: string
  lines: number
  valid: Sticker[]
  problems: CsvProblem[]
  newSections: Section[]
  newTypes: StickerType[]
  replaced: number // números que já existiam e vão ser atualizados
}

const NORMAL_TYPES = new Set(['', 'jogador', 'normal', 'player'])

function detectSeparator(firstLine: string) {
  const counts = [';', '\t', ','].map((s) => [s, firstLine.split(s).length] as const)
  counts.sort((a, b) => b[1] - a[1])
  return counts[0][1] > 1 ? counts[0][0] : ';'
}

/** Divide uma linha respeitando aspas ("Silva; Jr." fica numa só célula). */
function splitLine(line: string, sep: string) {
  const out: string[] = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"'
        i++
      } else if (ch === '"') quoted = false
      else cur += ch
    } else if (ch === '"') quoted = true
    else if (ch === sep) {
      out.push(cur)
      cur = ''
    } else cur += ch
  }
  out.push(cur)
  return out.map((c) => c.trim())
}

export function parseCsv(text: string, album: AlbumData): CsvResult {
  const rows = text
    .replace(/^﻿/, '')
    .split(/\r?\n/)
    .map((l, i) => ({ l, line: i + 1 }))
    .filter((r) => r.l.trim() !== '')
  const separator = detectSeparator(rows[0]?.l ?? '')
  if (rows.length && norm(rows[0].l).startsWith('numero')) rows.shift()

  const sectionsById = new Map(album.sections.map((s) => [s.id.toUpperCase(), s]))
  const typesByKey = new Map<string, StickerType>()
  for (const t of album.types) {
    typesByKey.set(norm(t.id), t)
    typesByKey.set(norm(t.name), t)
  }
  const fallback = album.types.find((t) => t.id === defaultTypeId(album))
  const existing = new Set(album.stickers.map((s) => s.n))

  const valid: Sticker[] = []
  const problems: CsvProblem[] = []
  const newSections: Section[] = []
  const newTypes: StickerType[] = []
  const seenInFile = new Map<string, number>()
  let replaced = 0

  for (const { l, line } of rows) {
    const cells = splitLine(l, separator)
    const [n = '', name = '', pos = '', secRaw = '', typeRaw = '', rarRaw = ''] = cells
    const problem = (level: CsvProblem['level'], message: string) =>
      problems.push({ line, cells, level, message })

    if (!n) {
      problem('error', 'Falta o número')
      continue
    }
    // Tipo: pelo id ou pelo nome; vazio (ou "normal") = o tipo por omissão (Jogador).
    let type = typesByKey.get(norm(typeRaw))
    if (!type && NORMAL_TYPES.has(norm(typeRaw))) type = fallback
    if (!type && typeRaw) {
      let id = slugify(typeRaw) || 'tipo'
      while (typesByKey.has(id)) id += '-2'
      type = {
        id,
        name: typeRaw,
        // Sem secção, é uma série com secção própria; com secção, fica no clube.
        place: secRaw ? 'club' : 'own',
        special: true,
        icon: 'star',
      }
      typesByKey.set(norm(typeRaw), type)
      newTypes.push(type)
      problem('warning', `Tipo "${typeRaw}" não existe: vai ser criado como especial`)
    }
    if (!type) {
      problem('error', 'Falta o tipo (a caderneta não tem tipos)')
      continue
    }
    if (!secRaw && type.place !== 'own') {
      problem('error', 'Falta a secção')
      continue
    }
    const prevLine = seenInFile.get(n)
    if (prevLine !== undefined) {
      problem('error', `Nº ${n} repetido (linha ${prevLine})`)
      continue
    }
    seenInFile.set(n, line)

    const secId = secRaw.toUpperCase()
    if (secId && !sectionsById.has(secId)) {
      const sec: Section = {
        id: secId,
        name: secRaw,
        color: SECTION_COLORS[(album.sections.length + newSections.length) % SECTION_COLORS.length],
        range: null,
      }
      sectionsById.set(secId, sec)
      newSections.push(sec)
      problem('warning', `Secção "${secId}" não existe: vai ser criada`)
    }

    let rarity = 0
    if (rarRaw) {
      const r = Number(rarRaw)
      if (Number.isInteger(r) && r >= 0 && r <= 2) rarity = r
      else problem('warning', `Raridade "${rarRaw}" inválida (0, 1 ou 2): fica 0`)
    }

    if (existing.has(n)) replaced++
    valid.push({ n, name, pos: pos.toUpperCase(), section: secId, type: type.id, rarity })
  }

  return { separator, lines: rows.length, valid, problems, newSections, newTypes, replaced }
}

/** Junta os cromos importados à caderneta: números que já existem são substituídos. */
export function applyCsv(album: AlbumData, res: CsvResult): AlbumData {
  const imported = new Map(res.valid.map((s) => [s.n, s]))
  return {
    ...album,
    sections: [...album.sections, ...res.newSections],
    types: [...album.types, ...res.newTypes],
    stickers: [...album.stickers.filter((s) => !imported.has(s.n)), ...res.valid],
  }
}
