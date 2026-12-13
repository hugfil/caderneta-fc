// Prepara o emulador do Firestore: cria config/access (convidados e admins) e uma caderneta de exemplo.
// Uso: com `npm run emulators` a correr, noutra janela:  npm run seed -- o-teu-email@gmail.com
// O pedido usa "Bearer owner", que no emulador ignora as regras de segurança.

const email = (process.argv[2] ?? 'teste@example.com').toLowerCase()
const base = 'http://127.0.0.1:8080/v1/projects/caderneta-fc/databases/(default)/documents'

const str = (v) => ({ stringValue: v })
const arr = (vs) => ({ arrayValue: { values: vs.map(str) } })

async function put(path, fields) {
  const res = await fetch(`${base}/${path}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ fields }),
  })
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`)
}

await put('config/access', { allowedEmails: arr([email]), admins: arr([email]) })
await put('albums/exemplo-26-27', {
  name: str('Liga Exemplo 2026/27'),
  season: str('2026/27'),
  status: str('published'),
  totalStickers: { integerValue: '10' },
})

console.log(`Emulador preparado. Convidado e admin: ${email}`)
