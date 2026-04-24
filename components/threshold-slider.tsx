'use client'

import { cn } from '@/lib/utils'
import { useEffect, useRef, useState } from 'react'

interface ThresholdSliderProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  step?: number
}

export function ThresholdSlider({
  value,
  onChange,
  min = 0.01,
  max = 0.99,
  step = 0.01,
}: ThresholdSliderProps) {
  const [isDragging, setIsDragging] = useState(false)
  const fillPct = ((value - min) / (max - min)) * 100

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(Number(e.target.value))
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <span className="text-sm text-gray-400 font-medium">Threshold Defect</span>
        <span
          className={cn(
            'text-lg font-bold tabular-nums transition-colors duration-150',
            value >= 0.7 ? 'text-red-400' : value >= 0.5 ? 'text-amber-400' : 'text-emerald-400'
          )}
        >
          {value.toFixed(2)}
        </span>
      </div>

      {/* Track labels */}
      <div className="relative pt-1 pb-4">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={handleChange}
          onMouseDown={() => setIsDragging(true)}
          onMouseUp={() => setIsDragging(false)}
          onTouchStart={() => setIsDragging(true)}
          onTouchEnd={() => setIsDragging(false)}
          style={{ '--track-fill': `${fillPct}%` } as React.CSSProperties}
          className={cn(
            'w-full h-1.5 appearance-none rounded-full cursor-pointer',
            'bg-gray-700 outline-none',
            isDragging && 'shadow-lg shadow-indigo-900/30'
          )}
          aria-label="Threshold slider untuk klasifikasi defect"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
        />
        {/* Tick marks */}
        <div className="flex justify-between mt-1 px-0.5">
          {[0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map((tick) => (
            <span
              key={tick}
              className={cn(
                'text-[10px] tabular-nums',
                Math.abs(tick - value) < 0.05
                  ? 'text-indigo-400 font-semibold'
                  : 'text-gray-600'
              )}
            >
              {tick.toFixed(1)}
            </span>
          ))}
        </div>
      </div>

      {/* Zone indicator */}
      <div className="flex rounded-lg overflow-hidden h-2 gap-0.5">
        <div className="bg-emerald-600/70 flex-1 rounded-l-full" title="OK zone" />
        <div
          className="bg-indigo-500 w-0.5 rounded-full ring-2 ring-indigo-400 transition-all duration-150"
          style={{ marginLeft: `calc(${fillPct}% - 2px)` }}
        />
        <div className="bg-red-600/70 flex-1 rounded-r-full" title="Defect zone" />
      </div>
      <div className="flex justify-between text-xs text-gray-500">
        <span className="text-emerald-500">◀ OK</span>
        <span className="text-red-500">DEFECT ▶</span>
      </div>
    </div>
  )
}
