import Link from 'next/link'
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react'
import { ChambistaLogo } from '@/components/chambista-logo'
import { ThemeToggle } from '@/components/theme-toggle'
import { TERMINOS_CHAPTERS, TERMINOS_META } from '@/lib/terminos-data'

export const metadata = {
  title: 'Términos y Condiciones — Chambista',
  description: 'Términos y Condiciones de Uso de la plataforma Chambista.',
}

export default function TerminosPage() {
  return (
    <main className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-3">
            <Link href="/" aria-label="Volver al inicio">
              <ChambistaLogo />
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-secondary px-3.5 py-1.5 text-xs font-bold text-foreground transition hover:bg-secondary/80"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Volver al inicio
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        <section className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
            <FileText className="size-3.5" aria-hidden="true" />
            <span>Documento legal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            {TERMINOS_META.titulo}
          </h1>
          <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs font-semibold text-muted-foreground">
            <span>{TERMINOS_META.version}</span>
            <span>{TERMINOS_META.vigencia}</span>
          </div>
        </section>

        <div className="space-y-8">
          {TERMINOS_CHAPTERS.map((chapter) => (
            <section
              key={chapter.titulo}
              className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm space-y-6"
            >
              <h2 className="border-b border-border pb-3 text-lg sm:text-xl font-extrabold text-primary">
                {chapter.titulo}
              </h2>

              <div className="space-y-6">
                {chapter.articulos.map((art) => (
                  <article key={art.numero} className="space-y-2.5">
                    <h3 className="text-base font-bold text-foreground">
                      {art.numero}. {art.titulo}
                    </h3>
                    {art.contenido.map((p, idx) => (
                      <p key={idx} className="text-sm leading-relaxed text-muted-foreground">
                        {p}
                      </p>
                    ))}
                    {art.lista && (
                      <ul className="space-y-1.5 pl-4 sm:pl-5 text-sm leading-relaxed text-muted-foreground list-disc">
                        {art.lista.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    )}
                    {art.cierre?.map((p, idx) => (
                      <p key={idx} className="text-sm leading-relaxed text-muted-foreground">
                        {p}
                      </p>
                    ))}
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>

        <footer className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-primary shrink-0" aria-hidden="true" />
            <span>Legislación aplicable: República del Perú.</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/cliente" className="font-bold text-primary hover:underline">
              Explorar como Cliente
            </Link>
            <span>·</span>
            <Link href="/" className="font-bold text-foreground hover:underline">
              Ir al inicio
            </Link>
          </div>
        </footer>
      </div>
    </main>
  )
}
