// Prepara o emulador do Firestore: cria config/access (convidados e admins) e duas cadernetas de exemplo.
// Cria também dois convidados de teste para as trocas (Ana e Rui, email e palavra-passe), já com
// cromos que encaixam uns nos outros e a aparecer nas sugestões de troca.
// Uso: com `npm run emulators` a correr, noutra janela:  npm run seed -- o-teu-email@gmail.com
// O pedido usa "Bearer owner", que no emulador ignora as regras de segurança.

const email = (process.argv[2] ?? 'teste@example.com').toLowerCase()
const base = 'http://127.0.0.1:8080/v1/projects/caderneta-fc/databases/(default)/documents'
const authBase = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1'
const TRADE_PASSWORD = 'trocas123'
const traders = [
  { email: 'ana@example.com', name: 'Ana Teste' },
  { email: 'rui@example.com', name: 'Rui Teste' },
]

/** Converte um valor JS para o formato da API REST do Firestore. */
function val(v) {
  if (v === null) return { nullValue: null }
  if (v instanceof Date) return { timestampValue: v.toISOString() }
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
      type: 'jogador',
      rarity: 0,
    })
  })
  sections.push({ id, name, color, range: [from, n - 1] })
})
// Atualizações (ficam no clube), séries com secção própria e o Mercado de Inverno.
clubs.slice(0, 3).forEach(([id], c) => {
  for (let i = 1; i <= 2; i++)
    stickers.push({
      n: `U${c * 2 + i}`,
      name: `Reforço ${first[(c + i) % 12]}`,
      pos: pos[(c + i) % pos.length],
      section: id,
      type: 'atualizacao',
      rarity: 0,
    })
})
const series = [
  ['megacraques', 'AV'],
  ['simbolos', 'MC'],
  ['rookies', 'DC'],
]
for (const [type, p] of series) {
  clubs.forEach(([id], c) => {
    stickers.push({
      n: String(n++),
      name: `${first[(c * 3 + type.length) % 12]} ${last[(c + type.length) % 12]}`,
      pos: p,
      section: id,
      type,
      rarity: type === 'megacraques' && c < 2 ? 1 : 0,
    })
  })
}
for (let i = 0; i < 6; i++)
  stickers.push({
    n: String(n++),
    name: `${first[(i * 5) % 12]} ${last[(i * 3 + 1) % 12]}`,
    pos: pos[i % pos.length],
    section: clubs[i % clubs.length][0],
    type: 'mercado-inverno',
    rarity: 0,
  })

// Tipos por omissão (iguais a defaultTypes() em src/lib/album.ts).
const types = [
  { id: 'emblema', name: 'Emblema', place: 'club', special: true, icon: 'shield' },
  { id: 'jogador', name: 'Jogador', place: 'club', special: false, icon: 'user' },
  {
    id: 'atualizacao',
    name: 'Atualização',
    place: 'club',
    special: false,
    color: '#fb923c',
    icon: 'refresh',
  },
  {
    id: 'megacraques',
    name: 'Megacraques',
    place: 'own',
    special: true,
    color: '#fbbf24',
    icon: 'crown',
  },
  { id: 'simbolos', name: 'Símbolos', place: 'own', special: true, color: '#f87171', icon: 'star' },
  {
    id: 'supersonicos',
    name: 'Supersónicos',
    place: 'own',
    special: true,
    color: '#a78bfa',
    icon: 'zap',
  },
  { id: 'magicos', name: 'Mágicos', place: 'own', special: true, color: '#f472b6', icon: 'wand' },
  { id: 'rookies', name: 'Rookies', place: 'own', special: true, color: '#a3e635', icon: 'sprout' },
  {
    id: 'mercado-inverno',
    name: 'Mercado de Inverno',
    place: 'own',
    special: false,
    color: '#7dd3fc',
    icon: 'snowflake',
  },
]

await put('config/access', {
  allowedEmails: [email, ...traders.map((t) => t.email)],
  admins: [email],
})
// Número fictício, só para o emulador (o real fica no Firestore de produção).
await put('config/apoio', { mbway: '912345678', revolut: 'hugogoncalves' })
await put('albums/exemplo-26-27', {
  name: 'Liga Exemplo 2026/27',
  season: '2026/27',
  publisher: 'Exemplo',
  status: 'published',
  sections,
  types,
  categories: [],
  stickers,
  totalStickers: stickers.length,
  version: 1,
})

// Segunda caderneta (mais pequena), para testar várias cadernetas no Início e no Perfil.
// Fica no formato antigo (categorias, tipo '' = normal) para testar a migração para tipos.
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

// ---------------------------------------------------------------------------
// Convidados de teste para as trocas (Fase 4)
// ---------------------------------------------------------------------------

async function authPost(path, body, owner = false) {
  const res = await fetch(`${authBase}/${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(owner ? { Authorization: 'Bearer owner' } : {}),
    },
    body: JSON.stringify(body),
  })
  return { ok: res.ok, data: await res.json() }
}

/** Cria (ou reutiliza) uma conta de email/palavra-passe já confirmada no emulador de Auth. */
async function account(t) {
  let r = await authPost('accounts:signUp?key=demo', {
    email: t.email,
    password: TRADE_PASSWORD,
    returnSecureToken: true,
  })
  if (!r.ok)
    r = await authPost('accounts:signInWithPassword?key=demo', {
      email: t.email,
      password: TRADE_PASSWORD,
      returnSecureToken: true,
    })
  if (!r.ok) throw new Error(`Conta ${t.email}: ${JSON.stringify(r.data)}`)
  const uid = r.data.localId
  const u = await authPost(
    'projects/caderneta-fc/accounts:update',
    { localId: uid, emailVerified: true, displayName: t.name },
    true,
  )
  if (!u.ok) throw new Error(`Conta ${t.email}: ${JSON.stringify(u.data)}`)
  return uid
}

/** Contagens a partir de intervalos: [de, até, quantidade]. */
function countsOf(ranges, extra) {
  const c = {}
  for (const [from, to, k] of ranges) for (let i = from; i <= to; i++) c[String(i)] = k
  return { ...c, ...extra }
}

// Ana tem repetidos (2, 3, 4, 53) que faltam ao Rui, e o Rui tem repetidos (40, 41, 42, 54) que
// faltam à Ana: aparece logo uma troca perfeita de 4 ↔ 4, com 1 Megacraque de cada lado.
const traderCounts = [
  countsOf([[1, 30, 1]], { 2: 2, 3: 2, 4: 3, 53: 2 }),
  countsOf(
    [
      [1, 1, 1],
      [15, 52, 1],
    ],
    { 40: 2, 41: 2, 42: 2, 54: 2 },
  ),
]

const albumId = 'exemplo-26-27'
let tradersOk = false
try {
  for (const [i, t] of traders.entries()) {
    const uid = await account(t)
    const counts = traderCounts[i]
    const n = Object.keys(counts)
    await put(`users/${uid}`, {
      displayName: t.name,
      email: t.email,
      photoURL: null,
      activeAlbumId: albumId,
      tradingEnabled: true,
      createdAt: new Date(),
    })
    await put(`users/${uid}/collections/${albumId}`, {
      counts,
      status: 'active',
      startedAt: new Date(),
      updatedAt: new Date(),
    })
    const sort = (a, b) => a.localeCompare(b, 'pt', { numeric: true })
    await put(`tradeListings/${albumId}_${uid}`, {
      uid,
      albumId,
      displayName: t.name,
      photoURL: null,
      haves: n.filter((k) => counts[k] >= 2).sort(sort),
      owned: n.sort(sort),
      updatedAt: new Date(),
    })
  }
  tradersOk = true
} catch (err) {
  console.warn(`Sem convidados de teste para as trocas (o emulador de Auth está ligado?): ${err}`)
}

console.log(
  `Emulador preparado. Convidado e admin: ${email}. Cadernetas de exemplo: ${stickers.length} e ${cupStickers.length} cromos.`,
)
if (tradersOk)
  console.log(
    `Trocas: entra com ${traders.map((t) => t.email).join(' e ')} (palavra-passe ${TRADE_PASSWORD}), em janelas diferentes.`,
  )
