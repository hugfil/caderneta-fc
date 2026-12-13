// Prepara o emulador do Firestore: cria config/access (convidados e admins) e duas cadernetas de exemplo.
// Uso: com `npm run emulators` a correr, noutra janela:  npm run seed -- o-teu-email@gmail.com
// O pedido usa "Bearer owner", que no emulador ignora as regras de segurança.

const email = (process.argv[2] ?? 'teste@example.com').toLowerCase()
const base = 'http://127.0.0.1:8080/v1/projects/caderneta-fc/databases/(default)/documents'

/** Converte um valor JS para o formato da API REST do Firestore. */
function val(v) {
  if (v === null) return { nullValue: null }
  if (Array.isArray(v)) return { arrayValue: { values: v.map(val) } }
  if (typeof v === 'number')
    return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }
  if (typeof v === 'boolean') return { booleanValue: v }
  if (typeof v === 'object') return { mapValue: { fields: fields(v) } }
  return { stringValue: String(v) }
}
const fields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]))

async function put(path, data) {
  const res = await fetch(`${base}/${path}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ fields: fields(data) }),
  })
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`)
}

// Caderneta de exemplo com clubes e jogadores fictícios (sem marcas nem nomes reais).
const clubs = [
  ['LIS', 'Leões do Tejo', '#0a8a3a'],
  ['AGU', 'Águias da Luz', '#e30613'],
  ['DRA', 'Dragões do Norte', '#1d4ed8'],
  ['GUE', 'Guerreiros do Minho', '#f59e0b'],
]
const pos = ['GR', 'DD', 'DC', 'DC', 'DE', 'MC', 'MC', 'MO', 'ED', 'EE', 'PL', 'PL']
const first = [
  'Rui',
  'Tiago',
  'João',
  'André',
  'Pedro',
  'Nuno',
  'Bruno',
  'Diogo',
  'Hugo',
  'Luís',
  'Rafael',
  'Gonçalo',
]
const last = [
  'Matos',
  'Costa',
  'Silva',
  'Ramos',
  'Teixeira',
  'Lopes',
  'Moreira',
  'Pinto',
  'Faria',
  'Neves',
  'Sousa',
  'Vieira',
]

const sections = []
const stickers = []
let n = 1
clubs.forEach(([id, name, color], c) => {
  const from = n
  stickers.push({
    n: String(n++),
    name: `Emblema ${name}`,
    pos: '',
    section: id,
    type: 'emblema',
    rarity: 0,
  })
  pos.forEach((p, i) => {
    stickers.push({
      n: String(n++),
      name: `${first[(i + c * 5) % 12]} ${last[(i * 7 + c) % 12]}`,
      pos: p,
      section: id,
      type: '',
      rarity: 0,
    })
  })
  sections.push({ id, name, color, range: [from, n - 1] })
})
sections.push({ id: 'EST', name: 'Estrelas da Liga', color: '#fbbf24', range: null })
for (let i = 1; i <= 6; i++) {
  stickers.push({
    n: `E${i}`,
    name: `Estrela ${i}`,
    pos: 'AV',
    section: 'EST',
    type: 'estrela',
    rarity: i > 4 ? 2 : 1,
  })
}

await put('config/access', { allowedEmails: [email], admins: [email] })
await put('albums/exemplo-26-27', {
  name: 'Liga Exemplo 2026/27',
  season: '2026/27',
  publisher: 'Exemplo',
  status: 'published',
  sections,
  categories: [
    { id: 'emblema', name: 'Emblemas' },
    { id: 'estrela', name: 'Estrelas' },
  ],
  stickers,
  totalStickers: stickers.length,
  version: 1,
})

// Segunda caderneta (mais pequena), para testar várias cadernetas no Início e no Perfil.
const cupSections = clubs.slice(0, 2).map(([id, name, color], c) => ({
  id,
  name,
  color,
  range: [c * 10 + 1, c * 10 + 10],
}))
const cupStickers = cupSections.flatMap((sec, c) =>
  Array.from({ length: 10 }, (_, i) => ({
    n: String(c * 10 + i + 1),
    name: `${first[(i + c) % 12]} ${last[(i * 5 + c) % 12]}`,
    pos: pos[i],
    section: sec.id,
    type: '',
    rarity: 0,
  })),
)
await put('albums/taca-exemplo-2026', {
  name: 'Taça Exemplo 2026',
  season: '2026',
  publisher: 'Exemplo',
  status: 'published',
  sections: cupSections,
  categories: [],
  stickers: cupStickers,
  totalStickers: cupStickers.length,
  version: 1,
})

console.log(
  `Emulador preparado. Convidado e admin: ${email}. Cadernetas de exemplo: ${stickers.length} e ${cupStickers.length} cromos.`,
)
