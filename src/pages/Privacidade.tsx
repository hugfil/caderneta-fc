import { FirebaseError } from 'firebase/app'
import { CONTACT_EMAIL, contactHrefFor } from '../lib/contact'
import { Download, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useAuth } from '../auth/context'
import { Button } from '../components/Button'
import { Sheet } from '../components/Sheet'
import { Banner, Field, TopBar } from '../components/ui'
import { useOnline } from '../components/useOnline'
import { useUserData } from '../data/context'
import { useTrades } from '../data/tradesContext'
import { deleteAccount, exportMyData, needsReauth, reauth, usesPassword } from '../lib/account'
import { reportError } from '../lib/status'

/** Privacidade (RGPD): o que a app guarda, exportar os meus dados e eliminar a conta. */
export function Privacidade() {
  const { user } = useAuth()
  const online = useOnline()
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState(false)
  const [deleting, setDeleting] = useState(false)

  async function download() {
    setExporting(true)
    setExportError(false)
    try {
      const data = await exportMyData(user!)
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `caderneta-fc-dados-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) {
      reportError('Exportar dados', err)
      setExportError(true)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 pb-16 md:max-w-2xl">
      <TopBar title="Privacidade e dados" back="/perfil" />
      <main id="conteudo" className="mt-4 flex flex-col gap-6 text-[14px] leading-relaxed">
        <Bloco titulo="O que guardamos">
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-tx2">
            <li>
              <b className="text-tx">Conta:</b> o teu nome, email e foto (do Google ou do registo
              com email), para entrares na app.
            </li>
            <li>
              <b className="text-tx">Pedido de acesso (se entraste sem convite):</b> o nome, a
              localidade e o que escreveste sobre ti, só para quem gere a app decidir.
            </li>
            <li>
              <b className="text-tx">Cadernetas:</b> quantos tens de cada cromo e o histórico das
              saquetas que registas.
            </li>
            <li>
              <b className="text-tx">Trocas (só se ligares):</b> a lista dos teus repetidos e do que
              te falta, com o teu nome e foto, visível para os outros convidados. Desliga no Perfil
              quando quiseres.
            </li>
            <li>
              <b className="text-tx">Propostas de troca:</b> ficam com os dois convidados
              envolvidos.
            </li>
            <li>
              <b className="text-tx">Bloqueios e propostas recusadas:</b> quem bloqueaste, e os
              cromos das últimas propostas que recusaste a cada pessoa, para não te voltar a propor
              o mesmo. Só tu e essa pessoa os podem ler, e saem quando eliminas a conta.
            </li>
            <li>
              <b className="text-tx">WhatsApp (só se o puseres, e só para maiores de 16):</b> fica
              no teu perfil. Só o vê quem tem uma troca combinada contigo, depois de a proposta ser
              aceite. Sai da troca quando ela acaba e quando o apagas.
            </li>
          </ul>
        </Bloco>

        <Bloco titulo="Quem vê">
          <p className="text-tx2">
            A app é fechada: só entram os convidados. Os teus números só aparecem aos outros se
            ligares as trocas. Não há publicidade, nem análise de utilização, nem partilha com
            terceiros. Os dados ficam no Firebase (Google), na Europa (Bélgica). Não guardamos a tua
            localização. Para qualquer pedido sobre os teus dados, escreve para{' '}
            <a
              href={contactHrefFor('Os meus dados', 'Diz-nos o que precisas sobre os teus dados.', {
                name: user?.displayName,
                email: user?.email,
                uid: user?.uid,
              })}
              className="font-semibold text-tx underline"
            >
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </Bloco>

        <Bloco titulo="Neste aparelho">
          <p className="text-tx2">
            Para funcionar sem rede, a app guarda uma cópia dos teus dados neste browser. Terminar
            sessão não a apaga; eliminar a conta apaga os dados na nuvem. Também guarda aqui a tua
            escolha de tema.
          </p>
        </Bloco>

        <Bloco titulo="Os teus dados">
          <div className="flex flex-col gap-3">
            <Button onClick={download} disabled={exporting || !online}>
              <Download size={18} aria-hidden />{' '}
              {exporting ? 'A preparar…' : 'Exportar os meus dados'}
            </Button>
            {exportError && (
              <Banner tone="error">
                Não foi possível exportar. Confirma a rede e tenta outra vez.
              </Banner>
            )}
            <Button variant="danger" onClick={() => setDeleting(true)} disabled={!online}>
              <Trash2 size={18} aria-hidden /> Eliminar a minha conta
            </Button>
            {!online && <p className="text-[12px] text-tx2">Precisas de rede para isto.</p>}
          </div>
        </Bloco>
      </main>

      {deleting && <EliminarConta onClose={() => setDeleting(false)} />}
    </div>
  )
}

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-[11px] font-bold tracking-wider text-tx3 uppercase">{titulo}</h2>
      {children}
    </section>
  )
}

/** Confirmação destrutiva: escrever ELIMINAR e, se o login não for recente, entrar outra vez. */
function EliminarConta({ onClose }: { onClose: () => void }) {
  const { user } = useAuth()
  const { tradingEnabled } = useUserData()
  const { setTradingEnabled } = useTrades()
  const [confirm, setConfirm] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pw = usesPassword(user!)
  const [mustReauth, setMustReauth] = useState(() => needsReauth(user!))

  async function run() {
    setBusy(true)
    setError(null)
    try {
      if (mustReauth) {
        await reauth(user!, pw ? password : undefined)
        setMustReauth(false)
      }
      if (tradingEnabled) await setTradingEnabled(false)
      await deleteAccount(user!)
      // O login muda para "sem sessão" e a app volta ao ecrã de entrada.
    } catch (err) {
      reportError('Eliminar conta', err)
      const code = err instanceof FirebaseError ? err.code : ''
      if (code === 'auth/requires-recent-login') {
        setMustReauth(true)
        setError('Por segurança, confirma outra vez que és tu.')
      } else if (code === 'auth/wrong-password' || code === 'auth/invalid-credential')
        setError('Palavra-passe errada.')
      else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request')
        setError('Janela do Google fechada. Tenta outra vez.')
      else setError('Não foi possível eliminar. Confirma a rede e tenta outra vez.')
      setBusy(false)
    }
  }

  const ready = confirm.trim().toUpperCase() === 'ELIMINAR' && (!mustReauth || !pw || password)

  return (
    <Sheet open onClose={busy ? () => undefined : onClose} title="Eliminar a conta?">
      <div className="flex flex-col gap-4">
        <p className="text-tx2">
          Apaga para sempre as tuas cadernetas, as saquetas registadas e a tua lista de trocas. Não
          dá para desfazer. As propostas de troca já feitas ficam no histórico do outro convidado.
          Se quiseres guardar uma cópia, exporta os dados primeiro.
        </p>
        <Field
          label="Escreve ELIMINAR para confirmar"
          value={confirm}
          autoCapitalize="characters"
          autoComplete="off"
          onChange={(e) => setConfirm(e.target.value)}
        />
        {mustReauth && pw && (
          <Field
            label="A tua palavra-passe"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        )}
        {mustReauth && !pw && (
          <p className="text-[13px] text-tx2">
            Por segurança, o Google vai pedir-te para entrar outra vez antes de eliminar.
          </p>
        )}
        {error && <Banner tone="error">{error}</Banner>}
        <div className="flex gap-2">
          <Button onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={run} disabled={!ready || busy}>
            {busy ? 'A eliminar…' : 'Eliminar'}
          </Button>
        </div>
      </div>
    </Sheet>
  )
}
