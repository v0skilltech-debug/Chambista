"use client"

import { cn } from '@/lib/utils'

export function ChambistaLogo({
  className,
  showText = true,
}: {
  className?: string
  showText?: boolean
}) {
  return (
    <div className={cn('inline-flex items-center select-none', className)}>
      <div className="inline-flex items-center dark:rounded-xl dark:bg-white/95 dark:px-2.5 dark:py-1 transition-colors">
        <img
          src={showText ? '/logo-chambista-oficial.png' : '/icon-192.png'}
          alt="Chambista"
          className={cn(
            'w-auto object-contain drop-shadow-xs',
            showText ? 'h-7 sm:h-8 md:h-9' : 'h-8 w-8 rounded-lg'
          )}
        />
      </div>
    </div>
  )
}
