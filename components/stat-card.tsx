'use client'

import { cn, formatPercent } from '@/lib/utils'
import { ReactNode } from 'react'
import { Card } from '@/components/ui/card'

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  trend?: number
  icon: ReactNode
  color?: 'indigo' | 'emerald' | 'red' | 'amber'
}

const colorMap = {
  indigo: { bg: 'bg-indigo-900/30', icon: 'text-indigo-400', border: 'border-indigo-800/40' },
  emerald: { bg: 'bg-emerald-900/30', icon: 'text-emerald-400', border: 'border-emerald-800/40' },
  red: { bg: 'bg-red-900/30', icon: 'text-red-400', border: 'border-red-800/40' },
  amber: { bg: 'bg-amber-900/30', icon: 'text-amber-400', border: 'border-amber-800/40' },
}

export function StatCard({ title, value, subtitle, trend, icon, color = 'indigo' }: StatCardProps) {
  const c = colorMap[color]
  return (
    <Card className={cn('border', c.border)}>
      <div className="flex items-start justify-between">
        <div className="space-y-1.5">
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">{title}</p>
          <p className="text-2xl font-bold text-gray-100 tabular-nums">{value}</p>
          {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
        </div>
        <div className={cn('p-2.5 rounded-xl', c.bg)}>
          <div className={cn('w-5 h-5', c.icon)}>{icon}</div>
        </div>
      </div>
      {trend != null && (
        <div className={cn('mt-3 flex items-center gap-1 text-xs font-medium', trend >= 0 ? 'text-red-400' : 'text-emerald-400')}>
          <span>{trend >= 0 ? '▲' : '▼'}</span>
          <span>{Math.abs(trend).toFixed(1)}% dari kemarin</span>
        </div>
      )}
    </Card>
  )
}
