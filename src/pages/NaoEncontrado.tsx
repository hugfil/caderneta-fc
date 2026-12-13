import { Link } from 'react-router'

export function NaoEncontrado() {
  return (
    <section className="flex flex-col items-start gap-3 pt-10">
      <h1 className="font-d text-[32px] leading-none font-bold uppercase">Página não encontrada</h1>
      <Link to="/" className="font-bold text-pri">
        Voltar ao início
      </Link>
    </section>
  )
}
