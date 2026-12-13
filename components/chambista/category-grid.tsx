"use client"

import { memo } from "react"
import { categories, type Category } from "@/lib/chambista-data"

const CATEGORY_HINTS: Record<string, string> = {
  gasfiteria: "Fugas, caños y termas",
  electricidad: "Tableros y cortocircuitos",
  carpinteria: "Melamina y puertas",
  pintura: "Interiores y fachadas",
  limpieza: "Hogar y oficinas",
  jardineria: "Podas y áreas verdes",
  refrigeracion: "Clima y línea blanca",
  cerrajeria: "Chapas y emergencias",
  fumigacion: "Control de plagas",
  mudanzas: "Traslados y fletes",
  albanileria: "Enchapes y muros",
  ventilacion: "Ductos y extractores",
}

export const CategoryGrid = memo(function CategoryGrid({ onSelect }: { onSelect: (category: Category) => void }) {
  return (
    <section aria-label="Especialidades" className="w-full min-w-0 px-3.5 sm:px-4 lg:px-8">
      <div className="mb-3.5 flex items-baseline justify-between gap-2">
        <h2 className="font-sans text-lg font-extrabold tracking-tight text-foreground">
          Explorar por especialidad
        </h2>
        <span className="shrink-0 text-xs font-medium text-muted-foreground">
          {categories.length} rubros
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5 lg:grid-cols-4 [&>*]:min-w-0">
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            onClick={() => onSelect(category)}
            className="group flex w-full min-w-0 items-center gap-2.5 sm:gap-3 rounded-xl border border-border bg-card p-2.5 sm:p-3 text-left transition-all duration-150 hover:border-foreground/30 hover:shadow-sm active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span
              className="flex size-10 shrink-0 items-center justify-center rounded-lg transition-transform duration-150 group-hover:scale-105"
              style={{
                backgroundColor: category.color + "18",
                color: category.color,
              }}
            >
              <category.icon className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs sm:text-[13px] font-bold text-foreground leading-tight">
                {category.label}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground leading-tight">
                {CATEGORY_HINTS[category.id] || "Servicio técnico"}
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  )
})
