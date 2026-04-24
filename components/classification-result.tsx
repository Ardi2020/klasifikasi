'use client'

import { cn, formatPercent } from '@/lib/utils'
import { useEffect, useState } from 'react'

interface ClassificationResultCardProps {
  probability: number
  threshold: number
  label: 'OK' | 'DEFECT' | null
  confidence: number
}

export function ClassificationResultCard({
  probability,
  threshold,
  label,
  confidence,
}: ClassificationResultCardProps) {
  const [animate, setAnimate] = useState(false)

  useEffect(() => {
    if (label) {
      setAnimate(false)
      const t = setTimeout(() => setAnimate(true), 50)
      return () => clearTimeout(t)
    }
  }, [label, probability])

  if (!label) {
    return (
      <div className="flex flex-col items-center justify-center h-40 text-gray-600">
        <svg className="w-12 h-12 mb-2 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 11h.01M12 11h.01M15 11h.01M4.026 19.667A11.957 11.957 0 013 12c0-6.627 5.373-12 12-12s12 5.373 12 12c0 3.059-1.14 5.843-3.026 7.667" />
        </svg>
        <p className="text-sm">Masukkan probabilitas dan klik Prediksi</p>
      </div>
    )
  }

  const isDefect = label === 'DEFECT'

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-4 py-6 rounded-xl border-2 transition-all duration-300',
        animate ? 'opacity-100 scale-100' : 'opacity-0 scale-95',
        isDefect
          ? 'border-red-600/60 bg-red-950/20'
          : 'border-emerald-600/60 bg-emerald-950/20'
      )}
    >
      {/* Label */}
      <div
        className={cn(
          'text-5xl font-black tracking-wider transition-all duration-300',
          isDefect ? 'text-red-400' : 'text-emerald-400'
        )}
      >
        {label}
      </div>

      {/* Confidence gauge */}
      <div className="w-full max-w-xs space-y-1">
        <div className="flex justify-between text-xs text-gray-500">
          <span>Confidence</span>
          <span className="tabular-nums font-semibold text-gray-300">
            {formatPercent(confidence)}
          </span>
        </div>
        <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-500',
              isDefect ? 'bg-red-500' : 'bg-emerald-500'
            )}
            style={{ width: `${confidence * 100}%` }}
          />
        </div>
      </div>

      {/* Metrics */}
      <div className="flex gap-6 text-sm">
        <div className="text-center">
          <p className="text-gray-500 text-xs mb-0.5">Probability</p>
          <p className="font-bold tabular-nums text-gray-200">{probability.toFixed(4)}</p>
        </div>
        <div className="w-px bg-gray-700" />
        <div className="text-center">
          <p className="text-gray-500 text-xs mb-0.5">Threshold</p>
          <p className="font-bold tabular-nums text-indigo-300">{threshold.toFixed(2)}</p>
        </div>
        <div className="w-px bg-gray-700" />
        <div className="text-center">
          <p className="text-gray-500 text-xs mb-0.5">Margin</p>
          <p className={cn('font-bold tabular-nums', isDefect ? 'text-red-300' : 'text-emerald-300')}>
            {isDefect ? '+' : '-'}{Math.abs(probability - threshold).toFixed(4)}
          </p>
        </div>
      </div>
    </div>
  )
}
