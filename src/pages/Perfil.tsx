import { LogOut } from 'lucide-react'
import { useAuth } from '../auth/context'
import { Button } from '../components/Button'

export function Perfil() {
  const { user, signOut } = useAuth()
  const initials = (user?.displayName ?? user?.email ?? '?')
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <section className="flex flex-col gap-6">
      <h1 className="font-d text-[32px] leading-none font-bold uppercase">Perfil</h1>
      <div className="flex items-center gap-4 rounded-lg border border-line bg-s1 p-4">
        {user?.photoURL ? (
          <img
            src={user.photoURL}
            alt=""
            referrerPolicy="no-referrer"
            className="size-14 rounded-full object-cover"
          />
        ) : (
          <span className="grid size-14 place-items-center rounded-full bg-s3 font-d text-[22px] font-bold">
            {initials}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-[16px] font-bold">{user?.displayName ?? 'Colecionador'}</p>
          <p className="truncate text-[12px] text-tx2">{user?.email}</p>
        </div>
      </div>
      <p className="text-[12px] text-tx3">
        Cadernetas, privacidade das trocas e administração chegam nas próximas fases.
      </p>
      <Button onClick={signOut}>
        <LogOut size={18} /> Sair
      </Button>
    </section>
  )
}
