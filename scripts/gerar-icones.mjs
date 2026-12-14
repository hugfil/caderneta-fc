// Gera o ícone da app (public/): favicon.svg, icon-192.png, icon-512.png, icon-maskable-512.png
// e apple-touch-icon.png, a partir de um desenho em SVG feito aqui (sem fontes externas).
// Uso: node scripts/gerar-icones.mjs [a|b|c|d|e|f|g]   (precisa do Playwright com o Chromium instalado)
//   a = cromo cheio, b = cromo e bola, c = duas cartas, d/e = duas cartas e bola realista, f = duas cartas e bola moderna, g = duas cartas e bola viva
import fs from 'node:fs'
import { createRequire } from 'node:module'

const choice = process.argv[2] ?? 'a'
const out = new URL('../public/', import.meta.url).pathname
const BG = '#0B0F19',
  PRI = '#00F59B',
  PRI2 = '#2EE6C8',
  INK = '#03140C',
  BALL = '#F1F5F9'
// "FC" em blocos grossos, desenhado à volta de (0,0), ~ 150 x 100.
const fc = (c) => `
  <g fill="none" stroke="${c}" stroke-width="26" stroke-linecap="butt" stroke-linejoin="miter">
    <path d="M-84 52 V-50 H-30 M-84 -2 H-38"/>
    <path d="M78 -30 A44 50 0 1 0 78 30"/>
  </g>`
const card = (fill, x, y, rot, inner = '') => `
  <g transform="translate(${x} ${y}) rotate(${rot})">
    <rect x="-118" y="-155" width="236" height="310" rx="30" fill="${fill}"/>
    ${inner}
  </g>`
const ball = (x, y, r) => `
  <g transform="translate(${x} ${y})">
    <circle r="${r}" fill="${BALL}" stroke="${BG}" stroke-width="14"/>
    <path d="M0 ${-r * 0.38} L${r * 0.36} ${-r * 0.12} L${r * 0.22} ${r * 0.31} L${-r * 0.22} ${r * 0.31} L${-r * 0.36} ${-r * 0.12} Z" fill="${BG}"/>
    <g stroke="${BG}" stroke-width="${r * 0.09}" stroke-linecap="round">
      <path d="M0 ${-r * 0.38} V${-r * 0.92}"/><path d="M${r * 0.36} ${-r * 0.12} L${r * 0.86} ${-r * 0.3}"/>
      <path d="M${r * 0.22} ${r * 0.31} L${r * 0.52} ${r * 0.76}"/><path d="M${-r * 0.22} ${r * 0.31} L${-r * 0.52} ${r * 0.76}"/>
      <path d="M${-r * 0.36} ${-r * 0.12} L${-r * 0.86} ${-r * 0.3}"/>
    </g>
  </g>`

// Bola clássica (icosaedro truncado, 12 pentágonos pretos e 20 hexágonos brancos) calculada em 3D
// e projetada na esfera: os gomos encaixam sem sobreposição. Pentágono virado para a frente,
// ligeiramente rodado, com sombreado esférico por cima.
const PHI = (1 + Math.sqrt(5)) / 2
function evenPerms([a, b, c]) {
  return [
    [a, b, c],
    [b, c, a],
    [c, a, b],
  ]
}
function signs(v) {
  let out = [[]]
  for (const x of v)
    out = out.flatMap((p) =>
      x === 0
        ? [[...p, 0]]
        : [
            [...p, x],
            [...p, -x],
          ],
    )
  return out
}
const uniq = (pts) => {
  const seen = new Set()
  return pts.filter((p) => {
    const k = p.map((x) => x.toFixed(4)).join()
    return seen.has(k) ? false : (seen.add(k), true)
  })
}
const norm = (v) => {
  const l = Math.hypot(...v)
  return v.map((x) => x / l)
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const VERTS = uniq(
  [
    [0, 1, 3 * PHI],
    [1, 2 + PHI, 2 * PHI],
    [PHI, 2, 2 * PHI + 1],
  ].flatMap((v) => signs(v).flatMap(evenPerms)),
)
const ICO = uniq(signs([0, 1, PHI]).flatMap(evenPerms)).map(norm)
const DOD = uniq([...signs([1, 1, 1]), ...signs([0, PHI, 1 / PHI]).flatMap(evenPerms)]).map(norm)
function face(n, k) {
  const vs = [...VERTS].sort((p, q) => dot(q, n) - dot(p, n)).slice(0, k)
  const u = norm(vs[0].map((x, i) => x - n[i] * dot(vs[0], n)))
  const w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]
  return vs.sort((p, q) => Math.atan2(dot(p, w), dot(p, u)) - Math.atan2(dot(q, w), dot(q, u)))
}
const FACES = [
  ...ICO.map((n) => ({ n, vs: face(n, 5), dark: true })),
  ...DOD.map((n) => ({ n, vs: face(n, 6), dark: false })),
]
// Rotação: o pentágono de (0, 1, φ) fica de frente, depois uma pequena inclinação.
function rotator() {
  const t = norm([0, 1, PHI])
  const ax = Math.atan2(t[1], t[2])
  const rx = (v) => [
    v[0],
    v[1] * Math.cos(ax) - v[2] * Math.sin(ax),
    v[1] * Math.sin(ax) + v[2] * Math.cos(ax),
  ]
  const tilt = (v, a, b) => {
    const [x, y, z] = v
    const x1 = x * Math.cos(a) + z * Math.sin(a)
    const z1 = -x * Math.sin(a) + z * Math.cos(a)
    return [x1, y * Math.cos(b) - z1 * Math.sin(b), y * Math.sin(b) + z1 * Math.cos(b)]
  }
  return (v) => tilt(rx(v), -0.32, 0.22)
}
const rot = rotator()
const realBall = (x, y, r, id) => {
  const proj = (v) => {
    let [px, py, pz] = rot(norm(v))
    if (pz < 0) {
      const l = Math.hypot(px, py)
      px /= l
      py /= l
    }
    return `${(px * r).toFixed(1)},${(-py * r).toFixed(1)}`
  }
  const faces = FACES.map((f) => ({ ...f, z: rot(f.n)[2] }))
    .filter((f) => f.z > -0.35)
    .sort((a, b) => a.z - b.z)
    .map((f) => {
      const pts = []
      f.vs.forEach((v, i) => {
        const w = f.vs[(i + 1) % f.vs.length]
        for (let t = 0; t < 8; t++) pts.push(proj(v.map((c, k) => c + ((w[k] - c) * t) / 8)))
      })
      return `<polygon points="${pts.join(' ')}" fill="${f.dark ? '#111827' : '#F8FAFC'}"/>`
    })
    .join('')
  return `
  <g transform="translate(${x} ${y})">
    <defs>
      <radialGradient id="${id}-s" cx="0.36" cy="0.3" r="0.8">
        <stop offset="0" stop-color="#fff" stop-opacity="0.35"/>
        <stop offset="0.45" stop-color="#fff" stop-opacity="0"/>
        <stop offset="0.8" stop-color="#0B0F19" stop-opacity="0.18"/>
        <stop offset="1" stop-color="#0B0F19" stop-opacity="0.55"/>
      </radialGradient>
      <clipPath id="${id}-c"><circle r="${r}"/></clipPath>
    </defs>
    <circle r="${r + 12}" fill="${BG}"/>
    <g clip-path="url(#${id}-c)" stroke="#64748B" stroke-width="${(r * 0.022).toFixed(1)}" stroke-linejoin="round">
      ${faces}
      <circle r="${r}" fill="url(#${id}-s)" stroke="none"/>
    </g>
  </g>`
}

// Bola moderna (genérica, de painéis curvos): 3 lâminas curvas verdes a partir do centro, costuras
// curvas entre elas e o mesmo sombreado esférico da clássica.
const modernBall = (x, y, r, id) => {
  const k = (n) => (n * r).toFixed(1)
  // Lâmina larga: do centro até à borda (de -95° a -25°), com lados curvos em espiral.
  const pt = (deg, f = 1) => {
    const t = (deg * Math.PI) / 180
    return `${k(f * Math.cos(t))} ${k(f * Math.sin(t))}`
  }
  const blade = `M0 0 Q${pt(-150, 0.55)} ${pt(-95, 1.02)} A${k(1.02)} ${k(1.02)} 0 0 1 ${pt(-25, 1.02)} Q${pt(-80, 0.45)} 0 0 Z`
  const seam = `M0 0 Q${pt(-150, 0.55)} ${pt(-95, 1.02)}`
  const rotd = (a, inner) => `<g transform="rotate(${a})">${inner}</g>`
  return `
  <g transform="translate(${x} ${y})">
    <defs>
      <radialGradient id="${id}-s" cx="0.36" cy="0.3" r="0.8">
        <stop offset="0" stop-color="#fff" stop-opacity="0.35"/>
        <stop offset="0.45" stop-color="#fff" stop-opacity="0"/>
        <stop offset="0.8" stop-color="#0B0F19" stop-opacity="0.18"/>
        <stop offset="1" stop-color="#0B0F19" stop-opacity="0.55"/>
      </radialGradient>
      <clipPath id="${id}-c"><circle r="${r}"/></clipPath>
    </defs>
    <circle r="${r + 12}" fill="${BG}"/>
    <g clip-path="url(#${id}-c)">
      <circle r="${r}" fill="#F8FAFC"/>
      <g transform="rotate(-18)">
        ${[0, 120, 240].map((a) => rotd(a, `<path d="${blade}" fill="${PRI}"/>`)).join('')}
        ${[0, 120, 240].map((a) => rotd(a, `<path d="${seam}" fill="none" stroke="${BG}" stroke-width="${k(0.07)}" stroke-linecap="round"/>`)).join('')}
        <circle r="${k(0.1)}" fill="${BG}"/>
      </g>
      <circle r="${r}" fill="url(#${id}-s)"/>
    </g>
  </g>`
}

// Bola "viva" (desenho próprio, sem marcas): branca, com um painel central em triângulo curvo,
// três costuras que saem dos cantos para a borda e, por fora de cada lado do painel, um leque de
// riscas em degradê com as cores da app. Com small = true (favicon e 192 px) tem menos riscas,
// mais largas, e costuras mais grossas, para se ler a 16-32 px.
const vividBall = (x, y, r, id, small = false) => {
  const k = (n) => (n * r).toFixed(1)
  const at = (deg, f) => {
    const t = (deg * Math.PI) / 180
    return [f * Math.cos(t), f * Math.sin(t)]
  }
  const P = (v) => `${k(v[0])} ${k(v[1])}`
  const base = -105
  const corners = [0, 1, 2].map((i) => base + i * 120)
  // Lados do painel central: de canto a canto, curvados para dentro.
  const edges = corners.map((c, i) => {
    const n = corners[(i + 1) % 3]
    return `M${P(at(c, 0.62))} Q${P(at(c + 60, 0.22))} ${P(at(n, 0.62))}`
  })
  // Costuras exteriores: de cada canto até à borda, a rodar no mesmo sentido.
  const outer = corners.map(
    (c) => `M${P(at(c, 0.5))} Q${P(at(c + 8, 0.85))} ${P(at(c + 38, 1.08))}`,
  )
  const grads = [
    ['#2563EB', '#22D3EE'],
    ['#F97316', '#FBBF24'],
    [PRI, '#22D3EE'],
  ]
  const defs = grads
    .map(
      (g, i) =>
        `<linearGradient id="${id}-g${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${g[0]}"/><stop offset="1" stop-color="${g[1]}"/></linearGradient>`,
    )
    .join('')
  // Leque de riscas por fora de cada lado: o lado escalado a partir do centro, cada vez mais
  // curto. Riscas mais largas e menos numerosas na versão pequena.
  // Leque de riscas por fora de cada lado: cópias do lado empurradas para fora (na direção do
  // meio do lado), cada vez mais curtas. Menos riscas e mais largas na versão pequena.
  const fan = small ? [0.1, 0.26] : [0.07, 0.15, 0.23, 0.31]
  const width = small ? 0.13 : 0.065
  const streaks = edges
    .map((d, i) =>
      fan
        .map((o, j) => {
          const len = small ? 0.75 - j * 0.25 : 0.8 - j * 0.15
          const [dx, dy] = at(corners[i] + 60, o)
          return `<path d="${d}" transform="translate(${k(dx)} ${k(dy)})" pathLength="1" fill="none" stroke="url(#${id}-g${i})" stroke-width="${k(width)}" stroke-linecap="round" stroke-dasharray="${len.toFixed(2)} 2" stroke-dashoffset="${(-(1 - len) / 2).toFixed(2)}"/>`
        })
        .join(''),
    )
    .join('')
  const seamW = small ? 0.06 : 0.035
  const lines = [...edges, ...outer]
    .map(
      (d) =>
        `<path d="${d}" fill="none" stroke="#1E2A5A" stroke-width="${k(seamW)}" stroke-linecap="round"/>`,
    )
    .join('')
  return `
  <g transform="translate(${x} ${y})">
    <defs>
      ${defs}
      <radialGradient id="${id}-s" cx="0.36" cy="0.3" r="0.8">
        <stop offset="0" stop-color="#fff" stop-opacity="0.35"/>
        <stop offset="0.45" stop-color="#fff" stop-opacity="0"/>
        <stop offset="0.8" stop-color="#0B0F19" stop-opacity="0.16"/>
        <stop offset="1" stop-color="#0B0F19" stop-opacity="0.5"/>
      </radialGradient>
      <clipPath id="${id}-c"><circle r="${r}"/></clipPath>
    </defs>
    <circle r="${r + 12}" fill="${BG}"/>
    <g clip-path="url(#${id}-c)">
      <circle r="${r}" fill="#F8FAFC"/>
      ${streaks}
      ${lines}
      <circle r="${r}" fill="url(#${id}-s)"/>
    </g>
  </g>`
}

const designs = {
  a: card(PRI, 256, 256, -8, `<g transform="translate(0 6)">${fc(INK)}</g>`),
  b: card(PRI, 236, 250, -8, `<g transform="translate(0 -20)">${fc(INK)}</g>`) + ball(352, 360, 82),
  c:
    card(PRI2 + '55', 290, 246, 12) +
    card(PRI, 226, 266, -8, `<g transform="translate(0 6)">${fc(INK)}</g>`),
  // d: duas cartas e bola realista no canto de baixo
  d:
    card(PRI2 + '55', 278, 236, 12) +
    card(PRI, 218, 252, -8, `<g transform="translate(0 -28)">${fc(INK)}</g>`) +
    realBall(352, 366, 92, 'd'),
  // e: duas cartas em leque e bola realista à frente, ao centro
  e:
    card(PRI2 + '55', 300, 226, 14) +
    card(PRI, 212, 226, -12, `<g transform="translate(0 -40)">${fc(INK)}</g>`) +
    realBall(268, 372, 100, 'e'),
  // f: como a d, com a bola moderna
  f:
    card(PRI2 + '55', 278, 236, 12) +
    card(PRI, 218, 252, -8, `<g transform="translate(0 -28)">${fc(INK)}</g>`) +
    modernBall(352, 366, 92, 'f'),
  // g: como a d, com a bola viva (faixas em degradê)
  g:
    card(PRI2 + '55', 278, 236, 12) +
    card(PRI, 218, 252, -8, `<g transform="translate(0 -28)">${fc(INK)}</g>`) +
    vividBall(352, 366, 92, 'g'),
  // gp: versão pequena da g (favicon e 192 px): bola maior e menos detalhe
  gp:
    card(PRI2 + '55', 272, 232, 12) +
    card(PRI, 210, 240, -8, `<g transform="translate(0 -40)">${fc(INK)}</g>`) +
    vividBall(346, 356, 110, 'gp', true),
}
// any: fundo com cantos redondos; maskable/apple: fundo a toda a área e desenho a 80% (zona segura).
const svg = (inner, mode) => {
  const s = mode === 'any' ? 1 : 0.8
  const bg =
    mode === 'any'
      ? `<rect width="512" height="512" rx="112" fill="${BG}"/>`
      : `<rect width="512" height="512" fill="${BG}"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${bg}<g transform="translate(256 256) scale(${s}) translate(-256 -256)">${inner}</g></svg>`
}

// "todas <pasta>": só escreve os SVG de todas as propostas, para comparar.
if (choice === 'todas') {
  const dir = process.argv[3] ?? '.'
  fs.mkdirSync(dir, { recursive: true })
  for (const [k, d] of Object.entries(designs)) {
    fs.writeFileSync(`${dir}/icone-${k}.svg`, svg(d, 'any'))
    fs.writeFileSync(`${dir}/icone-${k}-maskable.svg`, svg(d, 'maskable'))
  }
  process.exit(0)
}
const inner = designs[choice]
if (!inner) throw new Error(`Desenho desconhecido: ${choice} (usa uma letra de a a g)`)
const any = svg(inner, 'any')
const full = svg(inner, 'maskable')
// Se houver versão pequena (letra + "p"), é essa que vai para o favicon e o 192 px.
const smallAny = designs[choice + 'p'] ? svg(designs[choice + 'p'], 'any') : any
fs.writeFileSync(out + 'favicon.svg', smallAny + '\n')

// Playwright do projeto ou o global (NODE_PATH=$(npm root -g)).
const { chromium } = await import('playwright').catch(() =>
  createRequire(import.meta.url)('playwright'),
)
const browser = await chromium.launch()
async function png(markup, size, file) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${markup.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`,
  )
  await page.screenshot({ path: out + file, omitBackground: true })
  await page.close()
}
await png(smallAny, 192, 'icon-192.png')
await png(any, 512, 'icon-512.png')
await png(full, 512, 'icon-maskable-512.png')
await png(full, 180, 'apple-touch-icon.png') // o iPhone arredonda os cantos sozinho
await browser.close()
console.log(`Ícone ${choice} gerado em public/.`)
