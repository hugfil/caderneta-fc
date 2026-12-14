// Gera o ícone da app (public/): favicon.svg, icon-192.png, icon-512.png, icon-maskable-512.png
// e apple-touch-icon.png, a partir de um desenho em SVG feito aqui (sem fontes externas).
// Uso: node scripts/gerar-icones.mjs [a|b|c|d|e]   (precisa do Playwright com o Chromium instalado)
//   a = cromo cheio, b = cromo e bola, c = duas cartas, d/e = duas cartas e bola realista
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

// Bola clássica (32 painéis) vista de frente: pentágono central, 5 pentágonos cortados pela borda,
// costuras entre eles e sombreado radial para dar volume.
const pent = (cx, cy, r, rot) =>
  Array.from({ length: 5 }, (_, i) => {
    const a = ((rot + i * 72 - 90) * Math.PI) / 180
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`
  }).join(' ')
const realBall = (x, y, r, id) => {
  const c = r * 0.3 // raio do pentágono central
  const v = (i, k, rot = 0) => {
    const a = ((rot + i * 72 - 90) * Math.PI) / 180
    return [k * Math.cos(a), k * Math.sin(a)]
  }
  const seams = Array.from({ length: 5 }, (_, i) => {
    const [x1, y1] = v(i, c)
    const [x2, y2] = v(i, r * 0.62)
    return `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`
  }).join(' ')
  const ring = Array.from({ length: 5 }, (_, i) => {
    const [px, py] = v(i, r * 0.98, 36)
    return `<polygon points="${pent(px, py, r * 0.34, 36 + i * 72 + 180)}" fill="${BG}"/>`
  }).join('')
  const ringSeams = Array.from({ length: 5 }, (_, i) => {
    const [x1, y1] = v(i, r * 0.62)
    const [xa, ya] = v(i, r * 0.98, 36 - 72 + 0)
    const [xb, yb] = v(i, r * 0.98, 36)
    return `M${x1.toFixed(1)} ${y1.toFixed(1)} L${((x1 + xa) / 2).toFixed(1)} ${((y1 + ya) / 2).toFixed(1)} M${x1.toFixed(1)} ${y1.toFixed(1)} L${((x1 + xb) / 2).toFixed(1)} ${((y1 + yb) / 2).toFixed(1)}`
  }).join(' ')
  return `
  <g transform="translate(${x} ${y})">
    <defs>
      <radialGradient id="${id}-g" cx="0.38" cy="0.32" r="0.75">
        <stop offset="0" stop-color="#FFFFFF"/><stop offset="0.6" stop-color="#E6EBF2"/><stop offset="1" stop-color="#9AA6B8"/>
      </radialGradient>
      <radialGradient id="${id}-s" cx="0.35" cy="0.3" r="0.8">
        <stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.35"/>
      </radialGradient>
      <clipPath id="${id}-c"><circle r="${r}"/></clipPath>
    </defs>
    <circle r="${r + 12}" fill="${BG}"/>
    <g clip-path="url(#${id}-c)">
      <circle r="${r}" fill="url(#${id}-g)"/>
      ${ring}
      <polygon points="${pent(0, 0, c, 0)}" fill="${BG}"/>
      <path d="${seams} ${ringSeams}" stroke="#4B5567" stroke-width="${(r * 0.035).toFixed(1)}" stroke-linecap="round" fill="none"/>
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
if (!inner) throw new Error(`Desenho desconhecido: ${choice} (usa a, b, c, d ou e)`)
const any = svg(inner, 'any')
const full = svg(inner, 'maskable')
fs.writeFileSync(out + 'favicon.svg', any + '\n')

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
await png(any, 192, 'icon-192.png')
await png(any, 512, 'icon-512.png')
await png(full, 512, 'icon-maskable-512.png')
await png(full, 180, 'apple-touch-icon.png') // o iPhone arredonda os cantos sozinho
await browser.close()
console.log(`Ícone ${choice} gerado em public/.`)
