// Gera o ícone da app (public/): favicon.svg, icon-192.png, icon-512.png, icon-maskable-512.png
// e apple-touch-icon.png, a partir de um desenho em SVG feito aqui (sem fontes externas).
// Uso: node scripts/gerar-icones.mjs [a|b|c]   (precisa do Playwright com o Chromium instalado)
//   a = cromo cheio, b = cromo e bola, c = duas cartas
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
const designs = {
  a: card(PRI, 256, 256, -8, `<g transform="translate(0 6)">${fc(INK)}</g>`),
  b: card(PRI, 236, 250, -8, `<g transform="translate(0 -20)">${fc(INK)}</g>`) + ball(352, 360, 82),
  c:
    card(PRI2 + '55', 290, 246, 12) +
    card(PRI, 226, 266, -8, `<g transform="translate(0 6)">${fc(INK)}</g>`),
}
// any: fundo com cantos redondos; maskable/apple: fundo a toda a área e desenho a 72% (zona segura).
const svg = (inner, mode) => {
  const s = mode === 'any' ? 1 : 0.8
  const bg =
    mode === 'any'
      ? `<rect width="512" height="512" rx="112" fill="${BG}"/>`
      : `<rect width="512" height="512" fill="${BG}"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${bg}<g transform="translate(256 256) scale(${s}) translate(-256 -256)">${inner}</g></svg>`
}

const inner = designs[choice]
if (!inner) throw new Error(`Desenho desconhecido: ${choice} (usa a, b ou c)`)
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
