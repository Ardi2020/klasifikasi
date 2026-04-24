'use client'

import { cn } from '@/lib/utils'

interface BadgeProps {
  label: string
  variant?: 'ok' | 'defect' | 'pending' | 'neutral'
  size?: 'sm' | 'md'
  dot?: boolean
}

const variantStyles = {
  ok: 'bg-emerald-900/60 text-emerald-300 border-emerald-700',
  defect: 'bg-red-900/60 text-red-300 border-red-700',
  pending: 'bg-amber-900/60 text-amber-300 border-amber-700',
  neutral: 'bg-gray-800 text-gray-400 border-gray-700',
}

const dotStyles = {
  ok: 'bg-emerald-400',
  defect: 'bg-red-400',
  pending: 'bg-amber-400',
  neutral: 'bg-gray-500',
}

export function Badge({ label, variant = 'neutral', size = 'md', dot = false }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium',
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs',
        variantStyles[variant]
      )}
    >
      {dot && (
        <span className={cn('w-1.5 h-1.5 rounded-full pulse-dot', dotStyles[variant])} />
      )}
      {label}
    </span>
  )
}
