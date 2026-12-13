export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`font-d text-[26px] font-bold tracking-wide uppercase ${className}`}>
      Caderneta <span className="text-pri">FC</span>
    </span>
  )
}
