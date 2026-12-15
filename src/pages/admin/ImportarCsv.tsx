import { Download, FileText, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '../../components/Button'
import { Banner } from '../../components/ui'
import type { AlbumData } from '../../lib/album'
import { applyCsv, CSV_TEMPLATE, parseCsv } from '../../lib/csv'
import type { Update } from './EditorCaderneta'

/** Importar cromos: ficheiro ou texto colado → rever (só linhas com problemas) → importar as válidas. */
export function ImportarCsv({
  album,
  update,
  onClose,
}: {
  album: AlbumData
  update: Update
  onClose: () => void
}) {
  const [text, setText] = useState('')
  const [fileName, setFileName] = useState<string | null>(null)
  const [step, setStep] = useState<'input' | 'review'>('input')

  const result = useMemo(
    () => (step === 'review' ? parseCsv(text, album) : null),
    [step, text, album],
  )

  async function onFile(file: File | undefined) {
    if (!file) return
    setText(await file.text())
    setFileName(file.name)
    setStep('review')
  }

  function downloadTemplate() {
    const url = URL.createObjectURL(new Blob([CSV_TEMPLATE], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'modelo-cromos.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  function doImport() {
    if (!result) return
    update((a) => applyCsv(a, result))
    onClose()
  }

  const errors = result?.problems.filter((p) => p.level === 'error') ?? []
  const warnings = result?.problems.filter((p) => p.level === 'warning') ?? []

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="font-d text-[22px] font-bold uppercase">Importar cromos</h2>
        <button
          type="button"
          aria-label="Fechar importação"
          onClick={onClose}
          className="grid size-10 place-items-center rounded-full bg-s1 text-tx2"
        >
          <X size={20} />
        </button>
      </div>

      {step === 'input' && (
        <>
          <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-[1.5px] border-dashed border-s3 bg-s1 p-4 text-center">
            <FileText size={26} className="text-tx2" />
            <span className="font-semibold">Escolher ficheiro CSV</span>
            <span className="text-[12px] text-tx3">
              Exporta do Excel ou do Google Sheets como CSV
            </span>
            <input
              type="file"
              accept=".csv,.txt,text/csv,text/plain"
              className="sr-only"
              onChange={(e) => onFile(e.target.files?.[0])}
            />
          </label>
          <div className="text-center text-[12px] text-tx3">ou cola as linhas aqui</div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            placeholder={'100;Nome do Jogador;GR;SCB;;0\n101;Outro Jogador;DC;SCB;;0'}
            aria-label="Linhas CSV"
            className="rounded border border-line bg-bg p-3 font-mono text-[12px] text-tx outline-none focus:border-pri"
          />
          <Button
            variant="pri"
            disabled={!text.trim()}
            onClick={() => {
              setFileName(null)
              setStep('review')
            }}
          >
            Validar
          </Button>
          <Format onDownload={downloadTemplate} />
        </>
      )}

      {step === 'review' && result && (
        <>
          <div className="flex items-center gap-3 rounded-lg border border-line bg-s1 p-3">
            <FileText size={20} className="text-tx2" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{fileName ?? 'Texto colado'}</p>
              <p className="text-[12px] text-tx2">
                {result.lines} linhas · separador “
                {result.separator === '\t' ? 'tab' : result.separator}”
              </p>
            </div>
            <button type="button" className="font-bold text-pri" onClick={() => setStep('input')}>
              Trocar
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Stat value={result.valid.length} label="Válidas" className="text-pri" />
            <Stat value={warnings.length} label="Avisos" className="text-amber" />
            <Stat value={errors.length} label="Erros" className="text-red" />
          </div>

          {result.replaced > 0 && (
            <Banner tone="info">
              {result.replaced} número{result.replaced > 1 ? 's já existem' : ' já existe'} na
              caderneta e {result.replaced > 1 ? 'vão ser substituídos' : 'vai ser substituído'}.
            </Banner>
          )}

          {result.problems.length > 0 && (
            <div>
              <p className="mb-1.5 text-[11px] font-bold tracking-wider text-tx3 uppercase">
                Linhas com problemas
              </p>
              <div className="overflow-x-auto rounded-lg border border-line bg-s1 px-3 py-1">
                <table className="w-full text-left text-[13px]">
                  <thead>
                    <tr className="text-[11px] text-tx3 uppercase">
                      <th className="py-1.5 pr-2">Linha</th>
                      <th className="pr-2">Nº</th>
                      <th className="pr-2">Nome</th>
                      <th>Secção</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.problems.slice(0, 100).map((p, i) => (
                      <ProblemRow key={i} p={p} />
                    ))}
                  </tbody>
                </table>
                {result.problems.length > 100 && (
                  <p className="py-2 text-[12px] text-tx3">
                    … e mais {result.problems.length - 100}.
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <Button className="flex-1" onClick={() => setStep('input')}>
              Voltar
            </Button>
            <Button
              variant="pri"
              className="flex-[2]"
              disabled={result.valid.length === 0}
              onClick={doImport}
            >
              Importar {result.valid.length} válida{result.valid.length === 1 ? '' : 's'}
            </Button>
          </div>
          <p className="text-center text-[12px] text-tx3">
            A importação muda só o rascunho do editor. Grava no fim para ficar guardada.
          </p>
        </>
      )}
    </div>
  )
}

function ProblemRow({ p }: { p: ReturnType<typeof parseCsv>['problems'][number] }) {
  const tone = p.level === 'error' ? 'text-red' : 'text-amber'
  return (
    <>
      <tr className="border-t border-line">
        <td className="pt-1.5 pr-2 text-tx3">{p.line}</td>
        <td className="pt-1.5 pr-2 font-semibold">{p.cells[0] || '—'}</td>
        <td className="max-w-[140px] truncate pt-1.5 pr-2">{p.cells[1] || '—'}</td>
        <td className="pt-1.5">{p.cells[3] || '—'}</td>
      </tr>
      <tr>
        <td colSpan={4} className={`pb-1.5 text-[11px] ${tone}`}>
          {p.message}
        </td>
      </tr>
    </>
  )
}

function Stat({ value, label, className }: { value: number; label: string; className: string }) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-line bg-s1 py-3">
      <span className={`font-d text-[26px] leading-none font-bold ${className}`}>{value}</span>
      <small className="mt-1 text-[11px] font-bold tracking-wider text-tx3 uppercase">
        {label}
      </small>
    </div>
  )
}

function Format({ onDownload }: { onDownload: () => void }) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] font-bold tracking-wider text-tx3 uppercase">
        Formato esperado
      </p>
      <pre className="overflow-x-auto rounded border border-line bg-bg p-3 font-mono text-[12px] leading-relaxed text-code">
        {CSV_TEMPLATE.trim()}
      </pre>
      <ul className="mt-2 flex flex-col gap-1 text-[12px] text-tx3">
        <li>• Só o número e a secção são obrigatórios. A primeira linha (cabeçalho) é opcional.</li>
        <li>• Secções e tipos que não existam são criados.</li>
        <li>
          • Tipo: o nome ou o id de um tipo da caderneta (ex.: “emblema”, “megacraques”). Vazio =
          Jogador. Um tipo novo é criado como especial.
        </li>
        <li>• Nos tipos com secção própria, a secção (clube) pode ficar vazia.</li>
        <li>• Raridade: 0 normal, 1 raro, 2 muito raro.</li>
      </ul>
      <button
        type="button"
        onClick={onDownload}
        className="mt-3 flex items-center gap-1.5 font-bold text-pri"
      >
        <Download size={16} /> Descarregar modelo CSV
      </button>
    </div>
  )
}
