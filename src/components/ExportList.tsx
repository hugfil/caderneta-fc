import { Copy, Share2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Album, Counts } from '../lib/album'
import { canShare, copyText, shareText } from '../lib/share'
import { exportText, type ExportMode } from '../lib/stats'
import { Button } from './Button'
import { Segmented } from './Segmented'
import { Toast } from './Toast'

const KEY = 'cfc:exportMode'

/** "A minha lista": pré-visualização do texto de repetidos e faltas, para copiar ou partilhar. */
export function ExportList({ album, counts }: { album: Album; counts: Counts }) {
  const [mode, setModeState] = useState<ExportMode>(
    () => (localStorage.getItem(KEY) as ExportMode | null) ?? 'both',
  )
  const [toast, setToast] = useState<{ key: number; title: string } | null>(null)
  const text = useMemo(() => exportText(album, counts, mode), [album, counts, mode])

  const setMode = (m: ExportMode) => {
    setModeState(m)
    localStorage.setItem(KEY, m)
  }
  const say = (title: string) => setToast({ key: Date.now(), title })

  return (
    <div className="flex flex-col gap-3">
      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { value: 'both', label: 'Tudo' },
          { value: 'dups', label: 'Repetidos' },
          { value: 'missing', label: 'Faltas' },
        ]}
      />
      <pre className="max-h-[42dvh] overflow-y-auto rounded-lg border border-line bg-bg p-3 font-mono text-[13px] leading-[1.55] whitespace-pre-wrap text-[#cbd5e1]">
        {text}
      </pre>
      <div className="flex gap-2">
        <Button
          onClick={async () =>
            say((await copyText(text)) ? 'Lista copiada' : 'Não deu para copiar')
          }
        >
          <Copy size={18} /> Copiar
        </Button>
        <Button
          variant="pri"
          onClick={async () => {
            const r = await shareText(text)
            if (r === 'whatsapp') say('A abrir o WhatsApp…')
          }}
        >
          <Share2 size={18} /> {canShare() ? 'Partilhar' : 'WhatsApp'}
        </Button>
      </div>
      <p className="text-center text-[12px] text-tx3">
        {canShare()
          ? '"Partilhar" abre o menu do telemóvel (WhatsApp, Telegram…).'
          : 'Neste browser abre o WhatsApp. Para Telegram ou email, usa Copiar.'}
      </p>
      {toast && (
        <Toast key={toast.key} title={toast.title} duration={2500} onClose={() => setToast(null)} />
      )}
    </div>
  )
}
