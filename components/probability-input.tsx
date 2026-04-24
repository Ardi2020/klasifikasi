'use client'

import { useCallback, useState } from 'react'
import { cn } from '@/lib/utils'

interface ProbabilityInputProps {
  value: number
  onChange: (value: number) => void
  onPredict: () => void
  loading?: boolean
}

const QUICK_VALUES = [0.1, 0.25, 0.42, 0.5, 0.65, 0.78, 0.9]

export function ProbabilityInput({ value, onChange, onPredict, loading = false }: ProbabilityInputProps) {
  const [raw, setRaw] = useState(value.toString())

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    setRaw(v)
    const n = parseFloat(v)
    if (!isNaN(n) && n >= 0 && n <= 1) {
      onChange(n)
    }
  }, [onChange])

  return (
    <div className="space-y-4">
      <label className="text-sm text-gray-400 font-medium block">
        Probabilitas Defect (P)
      </label>

      {/* Number input */}
      <div className="relative">
        <input
          type="number"
          min="0"
          max="1"
          step="0.01"
          value={raw}
          onChange={handleInputChange}
          onBlur={() => setRaw(value.toFixed(2))}
          className={cn(
            'w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3',
            'text-2xl font-bold text-center tabular-nums text-gray-100',
            'focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500',
            'transition-all duration-150',
            'placeholder:text-gray-600'
          )}
          placeholder="0.00"
          aria-label="Input probabilitas defect"
        />
        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 text-sm">
          P ∈ [0,1]
        </span>
      </div>

      {/* Quick select */}
      <div className="space-y-1.5">
        <p className="text-xs text-gray-500">Quick select:</p>
        <div className="flex flex-wrap gap-2">
          {QUICK_VALUES.map((v) => (
            <button
              key={v}
              onClick={() => { onChange(v); setRaw(v.toString()) }}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-medium border transition-all duration-100',
                'cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-400',
                Math.abs(v - value) < 0.005
                  ? 'bg-indigo-600 border-indigo-500 text-white'
                  : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-600 hover:text-gray-300'
              )}
              aria-pressed={Math.abs(v - value) < 0.005}
            >
              {v.toFixed(2)}
            </button>
          ))}
        </div>
      </div>

      {/* Predict button */}
      <button
        onClick={onPredict}
        disabled={loading}
        className={cn(
          'w-full py-3 rounded-xl font-semibold text-sm',
          'bg-indigo-600 hover:bg-indigo-500 text-white',
          'transition-all duration-150 cursor-pointer',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          'focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:ring-offset-2 focus:ring-offset-gray-950',
          'active:scale-[0.99]'
        )}
        aria-busy={loading}
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Memprediksi...
          </span>
        ) : (
          'Prediksi Sekarang →'
        )}
      </button>
    </div>
  )
}
