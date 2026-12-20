import Link from 'next/link'
import { Home, Search, ArrowLeft } from 'lucide-react'
import { ChambistaLogo } from '@/components/chambista-logo'

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="flex items-center justify-between border-b border-border bg-card/95 px-4 sm:px-6 py-3.5">
        <Link href="/" aria-label="Volver al inicio">
          <ChambistaLogo />
        </Link>
      </header>

      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-sm space-y-5">
          <div className="mx-auto inline-flex items-center justify-center rounded-2xl bg-primary/10 px-4 py-2 text-2xl font-extrabold text-primary">
            404
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              Página no encontrada
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              La ruta que intentaste abrir no existe o fue movida dentro de Chambista.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <Link
              href="/cliente"
              className="inline-flex flex-1 min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition hover:bg-primary/90"
            >
              <Search className="size-4" aria-hidden="true" />
              Explorar servicios
            </Link>
            <Link
              href="/"
              className="inline-flex flex-1 min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-sm font-bold text-foreground transition hover:bg-secondary"
            >
              <Home className="size-4" aria-hidden="true" />
              Ir al inicio
            </Link>
          </div>
          <div>
            <Link
              href="/terminos"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary hover:underline"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Ver Términos y Condiciones
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
